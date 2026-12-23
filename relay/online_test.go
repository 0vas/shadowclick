package main

import (
	"bufio"
	"bytes"
	"context"
	"crypto"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/coder/websocket"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestPrivateTunnel(t *testing.T) {
	cert, pin, err := certificate(net.IPv4(127, 0, 0, 1))
	if err != nil {
		t.Fatal(err)
	}
	for _, valid := range []bool{true, false} {
		a, b := net.Pipe()
		a.SetDeadline(time.Now().Add(time.Second))
		b.SetDeadline(time.Now().Add(time.Second))
		server := tls.Server(a, &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS13})
		done := make(chan error, 1)
		go func() { done <- server.Handshake() }()
		expected := pin
		if !valid {
			expected = "bad"
		}
		client := pinnedClient(b, expected)
		err = client.Handshake()
		if valid != (err == nil) {
			t.Fatalf("unexpected handshake %v", err)
		}
		if valid {
			if err := <-done; err != nil {
				t.Fatal(err)
			}
			if binding(client) == "" || binding(client) != binding(server) {
				t.Fatal("missing channel binding")
			}
		}
		a.Close()
		b.Close()
	}
}

func TestRoomProof(t *testing.T) {
	a := proof("key", "binding", "guest")
	for _, wrong := range [][]byte{proof("other", "binding", "guest"), proof("key", "binding", "host"), proof("key", "other", "guest")} {
		if string(a) == string(wrong) {
			t.Fatal("proof reuse")
		}
	}
}

func TestWaitBeforeInvitation(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()
	tries := 0
	if !waitForTunnel(ctx, time.Millisecond, func() bool { tries++; return tries == 3 }) || tries != 3 {
		t.Fatal("premature link")
	}
	cancel()
	if waitForTunnel(ctx, time.Millisecond, func() bool { return true }) {
		t.Fatal("closed room")
	}
}

func TestWebSocketRoundtrip(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 6*time.Second)
	defer cancel()
	cert, pin, err := certificate(net.IPv4(127, 0, 0, 1))
	if err != nil {
		t.Fatal(err)
	}
	endpoint := func() (*tunnel, *json.Decoder) {
		r, w := io.Pipe()
		t.Cleanup(func() { r.Close(); w.Close() })
		return &tunnel{key: "room", peers: make(map[string]chan packet), output: json.NewEncoder(w)}, json.NewDecoder(r)
	}
	host, h := endpoint()
	guest, g := endpoint()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ws, err := websocket.Accept(w, r, nil)
		if err != nil {
			return
		}
		defer ws.CloseNow()
		host.serve(tls.Server(websocket.NetConn(ctx, ws, websocket.MessageBinary), &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS13}), true)
	}))
	defer server.Close()
	ws, _, err := websocket.Dial(ctx, "ws"+server.URL[4:], nil)
	if err != nil {
		t.Fatal(err)
	}
	defer ws.CloseNow()
	go guest.serve(pinnedClient(websocket.NetConn(ctx, ws, websocket.MessageBinary), pin), false)
	var hp, gp packet
	if h.Decode(&hp) != nil || g.Decode(&gp) != nil || hp.Type != "open" || gp.Type != "open" || hp.Data != gp.Data {
		t.Fatal("peer setup failed")
	}
	for _, step := range []struct {
		peer  *tunnel
		id    string
		other *json.Decoder
		value string
	}{
		{guest, gp.ID, h, "name:Prueba"}, {host, hp.ID, g, "approved"}, {guest, gp.ID, h, "click:synthetic"},
	} {
		message, _ := json.Marshal(packet{"data", step.id, step.value})
		step.peer.read(bufio.NewReader(bytes.NewReader(message)))
		var received packet
		if step.other.Decode(&received) != nil || received.Type != "data" || received.Data != step.value {
			t.Fatal("message missing")
		}
	}
}

func TestProviderAddress(t *testing.T) {
	valid := "sample.app.lhr.life"
	if !domain.MatchString(valid) || runAddress([]byte(`{"data":{"address":"sample.app.lhr.life"}}`)) != valid {
		t.Fatal("missing alternative")
	}
	for _, other := range []string{"https://bad.example", "sub.sub.app.lhr.life", "evil.app.lhr.life.example.org", "abc.trycloudflare.com", "invalid"} {
		if runAddress([]byte(`{"data":{"address":"`+other+`"}}`)) != "" {
			t.Fatal("unexpected route")
		}
	}
}

func TestGuestOrigins(t *testing.T) {
	for _, c := range []struct {
		origin, suffix string
		valid          bool
	}{
		{"", "", true}, {"null", "/file", true}, {"null", "", false}, {"", "/file", false},
		{"https://unknown.example", "/file", false}, {"https://unknown.example", "", false},
		{"null", "/bad", false},
	} {
		r := httptest.NewRequest("GET", "https://example.test/room/abc"+c.suffix, nil)
		if c.origin != "" {
			r.Header.Set("Origin", c.origin)
		}
		if allowedRoomRequest(r, "/room/abc") != c.valid {
			t.Errorf("origin %q suffix %q", c.origin, c.suffix)
		}
	}
}

func TestAddressRotation(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	r, w := io.Pipe()
	defer w.Close()
	defer r.Close()
	started := make(chan string, 5)
	published := make(chan string, 5)
	done := make(chan error, 1)
	go func() {
		done <- watchAddresses(ctx, r, func(check context.Context, host string) bool {
			started <- host
			if host == "slow.app.lhr.life" {
				<-check.Done()
			}
			return true
		}, func(host string) { published <- host })
	}()
	write := func(host string) {
		t.Helper()
		_, err := io.WriteString(w, `{"data":{"address":"`+host+`"}}`+"\n")
		if err != nil {
			t.Fatal(err)
		}
	}
	expect := func(ch chan string, want string) {
		t.Helper()
		select {
		case got := <-ch:
			if got != want {
				t.Fatal(got)
			}
		case <-ctx.Done():
			t.Fatal(want)
		}
	}
	write("first.app.lhr.life")
	expect(started, "first.app.lhr.life")
	expect(published, "first.app.lhr.life")
	write("first.app.lhr.life")
	write("other.example")
	write("slow.app.lhr.life")
	expect(started, "slow.app.lhr.life")
	write("last.app.lhr.life")
	expect(started, "last.app.lhr.life")
	expect(published, "last.app.lhr.life")
	w.Close()
	if <-done == nil || len(published) != 0 {
		t.Fatal("stale address or missing EOF")
	}
}

func TestGuestRetriesOnlyBeforeTLSVerification(t *testing.T) {
	for _, tc := range []struct {
		name  string
		first error
		want  int
	}{
		{"connection interrupted", io.ErrUnexpectedEOF, 2},
		{"timeout", context.DeadlineExceeded, 2},
		{"certificate mismatch", errors.New("room certificate mismatch"), 1},
		{"connected", nil, 1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			calls := 0
			err := retryHandshake(context.Background(), 0, func() error {
				calls++
				if calls == 1 {
					return tc.first
				}
				return nil
			})
			if calls != tc.want || (err != nil) != (tc.want == 1 && tc.first != nil) {
				t.Fatalf("calls=%d error=%v", calls, err)
			}
		})
	}
}

func TestPinnedCertificatePolicy(t *testing.T) {
	cert, _, err := certificate(net.IPv4(127, 0, 0, 1))
	if err != nil {
		t.Fatal(err)
	}
	key := cert.PrivateKey.(crypto.Signer)
	for _, tc := range []struct {
		name   string
		change func(*x509.Certificate)
	}{
		{"expired", func(c *x509.Certificate) { c.NotAfter = time.Now().Add(-time.Second) }},
		{"future", func(c *x509.Certificate) { c.NotBefore = time.Now().Add(time.Hour) }},
		{"wrong identity", func(c *x509.Certificate) { c.IPAddresses = []net.IP{net.IPv4(192, 0, 2, 1)} }},
		{"client only", func(c *x509.Certificate) { c.ExtKeyUsage = []x509.ExtKeyUsage{x509.ExtKeyUsageClientAuth} }},
	} {
		t.Run(tc.name, func(t *testing.T) {
			tpl, err := x509.ParseCertificate(cert.Certificate[0])
			if err != nil {
				t.Fatal(err)
			}
			tc.change(tpl)
			der, err := x509.CreateCertificate(rand.Reader, tpl, tpl, key.Public(), key)
			if err != nil {
				t.Fatal(err)
			}
			a, b := net.Pipe()
			defer a.Close()
			defer b.Close()
			a.SetDeadline(time.Now().Add(3 * time.Second))
			b.SetDeadline(time.Now().Add(3 * time.Second))
			server := tls.Server(a, &tls.Config{Certificates: []tls.Certificate{{Certificate: [][]byte{der}, PrivateKey: key}}})
			go server.Handshake()
			client := pinnedClient(b, fmt.Sprintf("%x", sha256.Sum256(der)))
			var invalid x509.CertificateInvalidError
			var hostname x509.HostnameError
			if err := client.Handshake(); !errors.As(err, &invalid) && !errors.As(err, &hostname) {
				t.Fatalf("expected X.509 rejection despite matching pin, got %v", err)
			}
		})
	}
}
