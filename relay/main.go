// ShadowClick runs one disposable signaling and TURN process per host room.
package main

import (
	"bufio"
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"math/big"
	"net"
	"net/http"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/coder/websocket"
	"github.com/pion/turn/v5"
)

type details struct{ Addr, User, Password, Pin string }

func startTURN(ip net.IP) (*turn.Server, details, error) {
	// Only the host allocates candidates. Guests never receive TURN credentials.
	listener, err := net.ListenPacket("udp4", "127.0.0.1:0")
	if err != nil {
		return nil, details{}, err
	}
	result := details{Addr: listener.LocalAddr().String(), User: randomID(), Password: randomID()}
	const realm = "shadowclick"
	key := turn.GenerateAuthKey(result.User, realm, result.Password)
	server, err := turn.NewServer(turn.ServerConfig{
		Realm: realm,
		AuthHandler: func(r *turn.RequestAttributes) (string, []byte, bool) {
			if r.Username != result.User {
				return "", nil, false
			}
			return result.User, key, true
		},
		PacketConnConfigs: []turn.PacketConnConfig{{
			PacketConn: listener,
			PermissionHandler: func(_ net.Addr, dest net.IP) bool {
				if ip.IsLoopback() {
					return dest.IsLoopback()
				}
				return dest.IsGlobalUnicast() && (ip.IsPrivate() || !dest.IsPrivate())
			},
			RelayAddressGenerator: &turn.RelayAddressGeneratorPortRange{RelayAddress: ip, Address: "0.0.0.0", MinPort: 49160, MaxPort: 49191},
		}},
	})
	if err != nil {
		listener.Close()
	}
	return server, result, err
}

func certificate(ip net.IP) (tls.Certificate, string, error) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return tls.Certificate{}, "", err
	}
	tpl := &x509.Certificate{SerialNumber: big.NewInt(time.Now().UnixNano()), IPAddresses: []net.IP{ip, net.IPv4(127, 0, 0, 1)}, NotBefore: time.Now().Add(-time.Minute), NotAfter: time.Now().Add(3 * time.Hour), KeyUsage: x509.KeyUsageDigitalSignature, ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth}}
	der, err := x509.CreateCertificate(rand.Reader, tpl, tpl, &key.PublicKey, key)
	hash := sha256.Sum256(der)
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: key}, hex.EncodeToString(hash[:]), err
}

type hub struct {
	sync.Mutex
	room  string
	conns map[string]*websocket.Conn
}

var guestID = regexp.MustCompile("^g[0-9a-f]{32}$")

type signal struct {
	Type    string          `json:"type"`
	Src     string          `json:"src"`
	Dst     string          `json:"dst"`
	Payload json.RawMessage `json:"payload,omitempty"`
}

// Chromium masks local addresses with mDNS. A TURN allocation needs a
// numeric peer address for CreatePermission. Bind it to the signaling peer,
// never to a third-party address supplied by a guest.
func peerCandidate(data []byte, address string) (json.RawMessage, bool) {
	var payload map[string]any
	if json.Unmarshal(data, &payload) != nil {
		return nil, false
	}
	candidate, _ := payload["candidate"].(map[string]any)
	line, _ := candidate["candidate"].(string)
	fields := strings.Fields(line)
	if len(fields) < 8 || !strings.EqualFold(fields[2], "udp") || (fields[4] != address && !strings.HasSuffix(fields[4], ".local")) {
		return nil, false
	}
	fields[4] = address
	candidate["candidate"] = strings.Join(fields, " ")
	out, err := json.Marshal(payload)
	return out, err == nil
}

// ICE candidates are accepted only via peerCandidate, never inline in SDP.
func validOffer(data []byte) bool {
	var p struct {
		Type string
		SDP  struct {
			Type string
			SDP  string
		}
	}
	if json.Unmarshal(data, &p) != nil || p.Type != "data" || p.SDP.Type != "offer" {
		return false
	}
	sdp := strings.ToLower(p.SDP.SDP)
	return strings.Contains(sdp, "m=application ") && !strings.Contains(sdp, "candidate:") && !strings.Contains(sdp, "m=audio ") && !strings.Contains(sdp, "m=video ")
}

func (h *hub) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	id := q.Get("id")
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	host := id == h.room
	if r.URL.Path != "/peerjs" || q.Get("key") != h.room || (host && !net.ParseIP(ip).IsLoopback()) || (!host && !guestID.MatchString(id)) || r.Header.Get("Origin") != "file://" && r.Header.Get("Origin") != "null" {
		http.NotFound(w, r)
		return
	}
	// Only Electron file origins are accepted above.
	c, err := websocket.Accept(w, r, &websocket.AcceptOptions{InsecureSkipVerify: true})
	if err != nil {
		return
	}
	defer c.CloseNow()
	c.SetReadLimit(32 << 10)
	h.Lock()
	if len(h.conns) >= 32 || h.conns[id] != nil {
		h.Unlock()
		return
	}
	h.conns[id] = c
	h.Unlock()
	defer func() { h.Lock(); delete(h.conns, id); h.Unlock() }()
	if err = c.Write(r.Context(), websocket.MessageText, []byte(`{"type":"OPEN"}`)); err != nil {
		return
	}
	for {
		ctx, cancel := context.WithTimeout(r.Context(), 25*time.Second)
		_, data, err := c.Read(ctx)
		cancel()
		if err != nil {
			return
		}
		var msg signal
		if json.Unmarshal(data, &msg) != nil {
			return
		}
		if msg.Type == "HEARTBEAT" {
			continue
		}
		if (host && !guestID.MatchString(msg.Dst)) || (!host && msg.Dst != h.room) {
			return
		}
		switch msg.Type {
		case "OFFER", "ANSWER", "CANDIDATE", "LEAVE":
		default:
			return
		}
		if (msg.Type == "OFFER" && (host || !validOffer(msg.Payload))) || (msg.Type == "ANSWER" && !host) {
			return
		}
		h.Lock()
		other := h.conns[msg.Dst]
		h.Unlock()
		if other == nil {
			if !host {
				return
			}
			continue
		}
		if msg.Type == "CANDIDATE" && !host {
			var ok bool
			msg.Payload, ok = peerCandidate(msg.Payload, ip)
			if !ok {
				continue
			}
		}
		msg.Src = id
		encoded, _ := json.Marshal(msg)
		ctx, cancel = context.WithTimeout(r.Context(), 3*time.Second)
		err = other.Write(ctx, websocket.MessageText, encoded)
		cancel()
		if err != nil && !host {
			return
		}
	}
}

func run() error {
	in := bufio.NewReader(os.Stdin)
	line, err := in.ReadBytes('\n')
	if err != nil {
		return err
	}
	var config config
	if json.Unmarshal(line, &config) != nil {
		return errors.New("bad config")
	}
	if config.Key != "" {
		return online(in, config)
	}
	if !regexp.MustCompile("^sc[0-9a-f]{64}$").MatchString(config.Room) {
		return errors.New("bad room")
	}
	ip := net.ParseIP(config.IP)
	if ip.To4() == nil || !(ip.IsLoopback() || ip.IsGlobalUnicast()) {
		return errors.New("bad address")
	}
	server, info, err := startTURN(ip)
	if err != nil {
		return err
	}
	defer server.Close()
	cert, pin, err := certificate(ip)
	if err != nil {
		return err
	}
	addr := "0.0.0.0:7443"
	if ip.IsLoopback() {
		addr = "127.0.0.1:7443"
	}
	listener, err := net.Listen("tcp4", addr)
	if err != nil {
		return err
	}
	defer listener.Close()
	srv := http.Server{Handler: &hub{room: config.Room, conns: make(map[string]*websocket.Conn)}, ReadHeaderTimeout: 5 * time.Second, MaxHeaderBytes: 8192, ErrorLog: log.New(io.Discard, "", 0)}
	done := make(chan error, 2)
	go func() {
		done <- srv.Serve(tls.NewListener(listener, &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS13}))
	}()
	info.Pin = pin
	if err = json.NewEncoder(os.Stdout).Encode(info); err != nil {
		return err
	}
	// EOF also covers an abrupt exit of the parent desktop application.
	go func() { io.Copy(io.Discard, in); done <- nil }()
	select {
	case err := <-done:
		return err
	case <-time.After(125 * time.Minute):
		return nil
	}
}
func main() {
	if run() != nil {
		os.Exit(1)
	}
}
