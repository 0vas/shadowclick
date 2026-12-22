package main

import (
	"bufio"
	"context"
	"crypto/sha256"
	"crypto/tls"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"time"

	"github.com/coder/websocket"
)

type config struct{ IP, Room, Key, Host, Pin, Provider string }

func waitForTunnel(ctx context.Context, interval time.Duration, check func() bool) bool {
	for ctx.Err() == nil {
		select {
		case <-ctx.Done():
			return false
		case <-time.After(interval):
		}
		if check() {
			return ctx.Err() == nil
		}
	}
	return false
}

// Check through the same public route as a guest before displaying the invitation.
// A DNS record can take time to appear after the connector registers.
func reachable(ctx context.Context, host, path, pin string) bool {
	check, stop := context.WithTimeout(ctx, 11*time.Second)
	defer stop()
	ws, _, err := websocket.Dial(check, "wss://"+host+path, dialOptions())
	if err != nil {
		return false
	}
	defer ws.CloseNow()
	c := pinnedClient(websocket.NetConn(check, ws, websocket.MessageBinary), pin)
	return c.HandshakeContext(check) == nil
}

func dialOptions() *websocket.DialOptions {
	return &websocket.DialOptions{HTTPClient: &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
}

// Desktop clients send no Origin. Only the separate file route accepts an
// opaque origin. Both routes require the same pinned TLS and room proofs.
func allowedRoomRequest(r *http.Request, path string) bool {
	origins := r.Header.Values("Origin")
	return (r.URL.Path == path && len(origins) == 0) ||
		(r.URL.Path == path+"/file" && len(origins) == 1 && origins[0] == "null")
}

// A rotated domain may accept a WebSocket before the tunnel can carry TLS.
// Retry one interrupted handshake, never a certificate error or an admitted session.
func retryHandshake(ctx context.Context, delay time.Duration, connect func() error) error {
	err := connect()
	if !errors.Is(err, io.EOF) && !errors.Is(err, io.ErrUnexpectedEOF) && !os.IsTimeout(err) {
		return err
	}
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-time.After(delay):
		return connect()
	}
}

func online(in *bufio.Reader, cfg config) error {
	if !regexp.MustCompile("^[a-zA-Z0-9_-]{22}$").MatchString(cfg.Key) {
		return errors.New("bad key")
	}
	t := &tunnel{key: cfg.Key, peers: make(map[string]chan packet), output: json.NewEncoder(os.Stdout)}
	ctx, cancel := context.WithTimeout(context.Background(), 125*time.Minute)
	defer cancel()
	go func() { t.read(in); cancel() }()
	path := fmt.Sprintf("/room/%x", sha256.Sum256([]byte("path/"+cfg.Key)))
	if cfg.Host != "" {
		if !domain.MatchString(cfg.Host) {
			return errors.New("bad host")
		}
		dial, stop := context.WithTimeout(ctx, 20*time.Second)
		defer stop()
		return retryHandshake(dial, time.Second, func() error {
			for {
				ws, _, err := websocket.Dial(dial, "wss://"+cfg.Host+path, dialOptions())
				if err == nil {
					defer ws.CloseNow()
					c := pinnedClient(websocket.NetConn(ctx, ws, websocket.MessageBinary), cfg.Pin)
					handshake, finish := context.WithTimeout(dial, 8*time.Second)
					err = c.HandshakeContext(handshake)
					finish()
					if err != nil {
						return err
					}
					t.serve(c, false)
					return nil
				}
				select {
				case <-dial.Done():
					return err
				case <-time.After(time.Second):
				}
			}
		})
	}
	cert, pin, err := certificate(net.IPv4(127, 0, 0, 1))
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	defer listener.Close()
	slots := make(chan struct{}, 24)
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !allowedRoomRequest(r, path) {
			http.NotFound(w, r)
			return
		}
		select {
		case slots <- struct{}{}:
			defer func() { <-slots }()
		default:
			http.Error(w, "busy", 429)
			return
		}
		if r.URL.Path == path+"/file" {
			// coder/websocket expects a URL origin, whereas file URLs send literal null.
			r = r.Clone(r.Context())
			r.Header.Del("Origin")
		}
		ws, err := websocket.Accept(w, r, nil)
		if err != nil {
			return
		}
		defer ws.CloseNow()
		stream := websocket.NetConn(ctx, ws, websocket.MessageBinary)
		t.serve(tls.Server(stream, &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS13}), true)
	})
	srv := http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second, MaxHeaderBytes: 8192}
	go func() { srv.Serve(listener); cancel() }()
	defer srv.Close()
	if cfg.Provider == "localhost.run" {
		return t.publishBackup(ctx, listener.Addr().String(), pin, path)
	}
	return t.publish(ctx, "http://"+listener.Addr().String(), pin, path)
}

func (t *tunnel) publish(ctx context.Context, local, pin, path string) error {
	self, err := os.Executable()
	if err != nil {
		return err
	}
	bin := "cloudflared"
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	work, err := os.MkdirTemp("", "shadowclick-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(work)
	cmd := exec.CommandContext(ctx, filepath.Join(filepath.Dir(self), bin), "tunnel", "--no-autoupdate", "--protocol", "http2", "--grace-period", "1s", "--url", local)
	cmd.Dir = work
	cmd.Env = []string{"HOME=" + work, "USERPROFILE=" + work, "TMPDIR=" + work, "TEMP=" + work, "TMP=" + work}
	for _, k := range []string{"SystemRoot", "SYSTEMROOT", "PATH", "SSL_CERT_FILE", "SSL_CERT_DIR"} {
		if v := os.Getenv(k); v != "" {
			cmd.Env = append(cmd.Env, k+"="+v)
		}
	}
	hideWindow(cmd)
	logs, err := cmd.StderrPipe()
	if err != nil {
		return err
	}
	cmd.Stdout = cmd.Stderr
	if err = cmd.Start(); err != nil {
		return err
	}
	scan := bufio.NewScanner(logs)
	var host string
	ready, sent := false, false
	for scan.Scan() {
		line := scan.Text()
		if sent {
			continue
		}
		if match := tunnelURL.FindStringSubmatch(line); match != nil {
			host = match[1]
		}
		if strings.Contains(line, "Registered tunnel connection") {
			ready = true
		}
		if ready && host != "" {
			go func(host string) {
				if waitForTunnel(ctx, 750*time.Millisecond, func() bool { return reachable(ctx, host, path, pin) }) {
					t.emit(packet{"ready", host, pin})
				}
			}(host)
			sent = true
		}
	}
	return cmd.Wait()
}
