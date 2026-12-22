package main

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"regexp"
	"sync"
	"time"

	"golang.org/x/crypto/ssh"
)

var backupDomain = regexp.MustCompile("^[a-z0-9][a-z0-9-]{0,62}[.]app[.]lhr[.]life$")

func runAddress(line []byte) string {
	var p struct{ Data struct{ Address string } }
	if json.Unmarshal(line, &p) != nil || !backupDomain.MatchString(p.Data.Address) {
		return ""
	}
	return p.Data.Address
}

// Host keys published at https://localhost.run/docs/security.
// Use only the anonymous service. Never load the user's SSH keys or agent.
func verifyRunHost(_ string, _ net.Addr, key ssh.PublicKey) error {
	switch ssh.FingerprintSHA256(key) {
	case "SHA256:pG6qrBxubYfWa1Zadu/V0NUgjEDiBds/7e2xzte/QNM", "SHA256:FV8IMJ4IYjYUTnd6on7PqbRjaZf4c1EhhEBgeUdE94I":
		return nil
	}
	return errors.New("unknown tunnel host key")
}

// Only forward connections to the ephemeral loopback room listener.
// A real TCP socket provides the deadlines required for HTTP upgrades.
func forwardRoom(ctx context.Context, remote net.Conn, room string) {
	defer remote.Close()
	local, err := (&net.Dialer{Timeout: time.Second}).DialContext(ctx, "tcp4", room)
	if err != nil {
		return
	}
	defer local.Close()
	go func() { io.Copy(local, remote); local.Close() }()
	io.Copy(remote, local)
}

func (t *tunnel) publishBackup(ctx context.Context, room, pin, path string) error {
	const addr = "localhost.run:22"
	raw, err := (&net.Dialer{Timeout: 5 * time.Second}).DialContext(ctx, "tcp", addr)
	if err != nil {
		return err
	}
	defer raw.Close()
	defer context.AfterFunc(ctx, func() { raw.Close() })()
	raw.SetDeadline(time.Now().Add(8 * time.Second))
	conn, channels, reqs, err := ssh.NewClientConn(raw, addr, &ssh.ClientConfig{User: "nokey", HostKeyCallback: verifyRunHost})
	if err != nil {
		return err
	}
	client := ssh.NewClient(conn, channels, reqs)
	defer client.Close()
	listener, err := client.Listen("tcp", "localhost:80")
	if err != nil {
		return err
	}
	raw.SetDeadline(time.Time{})
	go func() {
		slots := make(chan struct{}, 32)
		for {
			remote, err := listener.Accept()
			if err != nil {
				return
			}
			select {
			case slots <- struct{}{}:
				go func() { defer func() { <-slots }(); forwardRoom(ctx, remote, room) }()
			default:
				remote.Close()
			}
		}
	}()
	session, err := client.NewSession()
	if err != nil {
		return err
	}
	output, err := session.StdoutPipe()
	if err != nil {
		return err
	}
	// The service may deliver the URL before acknowledging the SSH request.
	go func() {
		if session.Start("--output json") != nil {
			raw.Close()
		}
	}()
	return watchAddresses(ctx, output, func(check context.Context, address string) bool {
		return waitForTunnel(check, 200*time.Millisecond, func() bool { return reachable(check, address, path, pin) })
	}, func(host string) { t.emit(packet{"ready", host, pin}) })
}

// Free addresses rotate within the same SSH session. Keep the listener,
// certificate and existing streams alive while verifying the new public route.
func watchAddresses(ctx context.Context, output io.Reader, verify func(context.Context, string) bool, publish func(string)) error {
	var mu sync.Mutex
	var cancel context.CancelFunc
	stop := func() {
		if cancel != nil {
			cancel()
		}
	}
	defer func() { mu.Lock(); stop(); mu.Unlock() }()
	scan := bufio.NewScanner(output)
	var host string
	for scan.Scan() {
		next := runAddress(scan.Bytes())
		if next == "" || next == host {
			continue
		}
		mu.Lock()
		stop()
		host = next
		check, abort := context.WithCancel(ctx)
		cancel = abort
		mu.Unlock()
		go func() {
			if !verify(check, next) {
				return
			}
			mu.Lock()
			defer mu.Unlock()
			if check.Err() == nil {
				publish(next)
			}
		}()
	}
	return errors.New("backup closed")
}
