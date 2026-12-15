// Browser-only guest, built together with channel.go for the offline HTML file.
package main

import (
	"bufio"
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"github.com/coder/websocket"
	"regexp"
	"strings"
	"syscall/js"
	"time"
)

type callback struct{ fn js.Value }

func (c callback) Write(p []byte) (int, error) {
	js.Global().Call("queueMicrotask", c.fn.Call("bind", js.Null(), string(p)))
	return len(p), nil
}

func connect(_ js.Value, args []js.Value) any {
	host, key, pin := args[0].String(), args[1].String(), args[2].String()
	if !domain.MatchString(host) || !regexp.MustCompile("^[a-zA-Z0-9_-]{22}$").MatchString(key) || !regexp.MustCompile("^[0-9a-f]{64}$").MatchString(pin) {
		return nil
	}
	events := callback{args[3]}
	t := &tunnel{key: key, peers: make(map[string]chan packet), output: json.NewEncoder(events)}
	ctx, cancel := context.WithTimeout(context.Background(), 125*time.Minute)
	send := js.FuncOf(func(_ js.Value, a []js.Value) any {
		if len(a) == 0 {
			cancel()
			return nil
		}
		t.read(bufio.NewReader(strings.NewReader(a[0].String())))
		return nil
	})
	go func() {
		defer cancel()
		defer send.Release()
		defer events.Write(nil)
		dial, stop := context.WithTimeout(ctx, 18*time.Second)
		defer stop()
		path := fmt.Sprintf("wss://%s/room/%x/file", host, sha256.Sum256([]byte("path/"+key)))
		ws, _, err := websocket.Dial(dial, path, nil)
		if err != nil {
			return
		}
		defer ws.CloseNow()
		t.serve(pinnedClient(websocket.NetConn(ctx, ws, websocket.MessageBinary), pin), false)
	}()
	return send
}
func main() {
	js.Global().Set("shadowConnect", js.FuncOf(connect))
	select {}
}
