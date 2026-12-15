package main

import (
	"github.com/pion/turn/v5"
	"net"
	"testing"
	"time"
)

func TestRelay(t *testing.T) {
	server, info, err := startTURN(net.ParseIP("127.0.0.1"))
	if err != nil {
		t.Fatal(err)
	}
	defer server.Close()
	sock, err := net.ListenPacket("udp4", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer sock.Close()
	client, err := turn.NewClient(&turn.ClientConfig{TURNServerAddr: info.Addr, Username: info.User, Password: info.Password, Conn: sock})
	if err != nil {
		t.Fatal(err)
	}
	defer client.Close()
	if err = client.Listen(); err != nil {
		t.Fatal(err)
	}
	alloc, err := client.Allocate()
	if err != nil {
		t.Fatal(err)
	}
	defer alloc.Close()
	sink, err := net.ListenPacket("udp4", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer sink.Close()
	sink.SetReadDeadline(time.Now().Add(3 * time.Second))
	if _, err = alloc.WriteTo([]byte("test"), sink.LocalAddr()); err != nil {
		t.Fatal(err)
	}
	buf := make([]byte, 16)
	n, addr, err := sink.ReadFrom(buf)
	if err != nil || string(buf[:n]) != "test" || addr.String() != alloc.LocalAddr().String() {
		t.Fatalf("invalid relay %v", err)
	}
}

func TestObservedEndpoint(t *testing.T) {
	input := []byte(`{"connectionId":"test","candidate":{"candidate":"candidate:1 1 udp 1 hidden.local 30001 typ host","sdpMid":"0"}}`)
	actual, ok := peerCandidate(input, "192.168.2.8")
	if !ok || string(actual) != `{"candidate":{"candidate":"candidate:1 1 udp 1 192.168.2.8 30001 typ host","sdpMid":"0"},"connectionId":"test"}` {
		t.Fatalf("bad address %s", actual)
	}
	if _, ok = peerCandidate([]byte(`{"candidate":{"candidate":"candidate:1 1 udp 1 1.1.1.1 53 typ host"}}`), "192.168.2.8"); ok {
		t.Fatal("foreign peer accepted")
	}
}

func TestOnlyDataOffersWithoutEmbeddedCandidates(t *testing.T) {
	for _, data := range []string{
		`{"type":"media","sdp":{"type":"offer","sdp":"v=0"}}`,
		`{"type":"data","sdp":{"type":"offer","sdp":"v=0\r\na=candidate:1 1 udp 1 192.168.2.9 53 typ host"}}`,
	} {
		if validOffer([]byte(data)) {
			t.Fatal("unexpected offer allowed")
		}
	}
	if !validOffer([]byte(`{"type":"data","sdp":{"type":"offer","sdp":"v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n"}}`)) {
		t.Fatal("invalid data offer")
	}
}
