package main

import (
	"bufio"
	"crypto/sha256"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"github.com/coder/websocket"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
)

// Loopback-only browser fixture. Match the real opaque-origin route, including
// the inner TLS pin and both proofs. No public tunnel or desktop access.
func TestBrowserGuestFixture(t *testing.T) {
	if os.Getenv("SC_BROWSER_FIXTURE") != "1" {
		t.Skip("started by browser.spec.ts")
	}
	cert, pin, err := certificate(net.IPv4(127, 0, 0, 1))
	if err != nil {
		t.Fatal(err)
	}
	key := "abcdefghijklmnopqrstuv"
	room := fmt.Sprintf("/room/%x", sha256.Sum256([]byte("path/"+key)))
	host := &tunnel{key: key, peers: make(map[string]chan packet), output: json.NewEncoder(os.Stdout)}
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !allowedRoomRequest(r, room) || r.URL.Path != room+"/file" {
			http.NotFound(w, r)
			return
		}
		r.Header.Del("Origin")
		ws, err := websocket.Accept(w, r, nil)
		if err != nil {
			return
		}
		defer ws.CloseNow()
		host.serve(tls.Server(websocket.NetConn(r.Context(), ws, websocket.MessageBinary), &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS13}), true)
	}))
	defer srv.Close()
	host.emit(packet{"ready", srv.Listener.Addr().String(), key + "." + pin})
	host.read(bufio.NewReader(os.Stdin))
}
