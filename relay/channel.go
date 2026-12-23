package main

import (
	"bufio"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"regexp"
	"sync"
	"time"
)

func randomID() string {
	var b [24]byte
	rand.Read(b[:])
	return hex.EncodeToString(b[:])
}

type packet struct{ Type, ID, Data string }
type tunnel struct {
	sync.Mutex
	key    string
	peers  map[string]chan packet
	output *json.Encoder
}

var domain = regexp.MustCompile("^[a-z0-9][a-z0-9-]{0,62}([.]trycloudflare[.]com|[.]app[.]lhr[.]life)$")
var tunnelURL = regexp.MustCompile("https://([a-z0-9][a-z0-9-]{0,62}[.]trycloudflare[.]com)")

// The outer WebSocket authenticates the provider. The inner TLS session
// authenticates a per-room self-signed certificate for the loopback server.
// Only its SHA-256 fingerprint is available before the handshake.
func pinnedClient(c net.Conn, pin string) *tls.Conn {
	return tls.Client(c, roomVerificationConfig(pin))
}

func roomVerificationConfig(pin string) *tls.Config {
	return &tls.Config{
		MinVersion: tls.VersionTLS13,
		// Replace system PKI with mandatory verification against the invitation.
		// Never trust a peer-provided root until the exact DER fingerprint matches.
		InsecureSkipVerify: true,
		VerifyConnection: func(s tls.ConnectionState) error {
			if len(s.PeerCertificates) != 1 {
				return errors.New("expected one room certificate")
			}
			leaf := s.PeerCertificates[0]
			hash := sha256.Sum256(leaf.Raw)
			if hex.EncodeToString(hash[:]) != pin {
				return errors.New("room certificate mismatch")
			}
			if err := leaf.CheckSignature(leaf.SignatureAlgorithm, leaf.RawTBSCertificate, leaf.Signature); err != nil {
				return err
			}
			roots := x509.NewCertPool()
			roots.AddCert(leaf)
			_, err := leaf.Verify(x509.VerifyOptions{
				Roots:     roots,
				DNSName:   "127.0.0.1",
				KeyUsages: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
			})
			return err
		},
	}
}

func binding(c *tls.Conn) string {
	state := c.ConnectionState()
	value, err := state.ExportKeyingMaterial("EXPORTER-ShadowClick-v1", nil, 32)
	if err != nil {
		return ""
	}
	return hex.EncodeToString(value)
}

func proof(key, bound, role string) []byte {
	mac := hmac.New(sha256.New, []byte(key))
	mac.Write([]byte(role + "/" + bound))
	return mac.Sum(nil)
}

func (t *tunnel) emit(p packet) {
	t.Lock()
	defer t.Unlock()
	t.output.Encode(p)
}

func (t *tunnel) serve(c *tls.Conn, host bool) {
	c.SetDeadline(time.Now().Add(10 * time.Second))
	if c.Handshake() != nil {
		return
	}
	bound := binding(c)
	if bound == "" {
		return
	}
	role, other := "guest", "host"
	if host {
		role, other = other, role
	}
	if _, err := c.Write(proof(t.key, bound, role)); err != nil {
		return
	}
	remote := make([]byte, 32)
	if _, err := io.ReadFull(c, remote); err != nil || !hmac.Equal(remote, proof(t.key, bound, other)) {
		return
	}
	c.SetDeadline(time.Time{})
	id := randomID()
	out := make(chan packet, 32)
	t.Lock()
	t.peers[id] = out
	t.Unlock()
	defer func() {
		t.Lock()
		delete(t.peers, id)
		close(out)
		t.Unlock()
		t.emit(packet{"close", id, ""})
	}()
	digest := sha256.Sum256([]byte("digits/" + bound))
	number := (uint32(digest[0])<<16 | uint32(digest[1])<<8 | uint32(digest[2])) % 1000000
	t.emit(packet{"open", id, fmt.Sprintf("%06d", number)})
	go func() {
		defer c.Close()
		for p := range out {
			if p.Type == "close" {
				return
			}
			c.SetWriteDeadline(time.Now().Add(4 * time.Second))
			if err := json.NewEncoder(c).Encode(p.Data); err != nil {
				return
			}
		}
	}()
	read := bufio.NewScanner(c)
	read.Buffer(make([]byte, 1024), 1024)
	for {
		c.SetReadDeadline(time.Now().Add(15 * time.Second))
		if !read.Scan() {
			return
		}
		var data string
		if json.Unmarshal(read.Bytes(), &data) != nil || len(data) > 256 {
			return
		}
		t.emit(packet{"data", id, data})
	}
}
func (t *tunnel) read(in *bufio.Reader) {
	scan := bufio.NewScanner(in)
	for scan.Scan() {
		var p packet
		if json.Unmarshal(scan.Bytes(), &p) != nil || len(p.Data) > 256 || (p.Type != "data" && p.Type != "close") {
			return
		}
		t.Lock()
		if ch := t.peers[p.ID]; ch != nil {
			select {
			case ch <- p:
			default:
			}
		}
		t.Unlock()
	}
}
