package api

import (
	"context"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/twmb/franz-go/pkg/kadm"
	"github.com/twmb/franz-go/pkg/kgo"

	"kafkalens/internal/kafka"
	"kafkalens/internal/mcpserver"
	"kafkalens/internal/store"
)

// Route table and guards, without a broker: every cluster route must resolve
// (unknown cluster → 404 "cluster not found", not a router 404/405) and every
// mutating route must be refused on a read-only cluster before touching Kafka.
func TestRoutes(t *testing.T) {
	st, _ := store.OpenStore(filepath.Join(t.TempDir(), "clusters.json"))
	ro, err := st.Save(store.Cluster{Name: "prod", Brokers: []string{"127.0.0.1:1"}, ReadOnly: true})
	if err != nil {
		t.Fatal(err)
	}
	h := New(st, kafka.NewPool(), "1.2.3", &mcpserver.Gate{})
	call := func(method, path string) (int, string) {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(method, path, strings.NewReader("{}")))
		return rec.Code, rec.Body.String()
	}

	reads := []string{"GET /overview", "GET /brokers/1/configs", "GET /topics", "GET /topics/t", "POST /topics/t/browse",
		"GET /topics/t/tail", "GET /groups", "GET /groups/g"}
	writes := []string{"POST /topics", "DELETE /topics/t", "DELETE /topics/t/records", "POST /truncate", "PUT /topics/t/configs", "POST /topics/t/partitions",
		"POST /topics/t/produce", "POST /groups/g/reset", "DELETE /groups/g"}
	for _, rt := range append(reads, writes...) {
		m, p, _ := strings.Cut(rt, " ")
		if code, body := call(m, "/c/nope"+p); code != http.StatusNotFound || !strings.Contains(body, "cluster not found") {
			t.Errorf("%s on unknown cluster: %d %s", rt, code, body)
		}
	}
	for _, rt := range writes {
		m, p, _ := strings.Cut(rt, " ")
		if code, body := call(m, "/c/"+ro.ID+p); code != http.StatusForbidden || !strings.Contains(body, "read-only") {
			t.Errorf("%s on read-only cluster: %d %s", rt, code, body)
		}
	}

	if code, body := call("GET", "/clusters"); code != http.StatusOK || !strings.Contains(body, `"prod"`) {
		t.Errorf("list clusters: %d %s", code, body)
	}
	if code, body := call("GET", "/version"); code != http.StatusOK || !strings.Contains(body, `"version":"1.2.3"`) {
		t.Errorf("version: %d %s", code, body)
	}
	if code, body := call("GET", "/nope"); code != http.StatusNotFound || !strings.Contains(body, `"error"`) {
		t.Errorf("unknown route: %d %s", code, body)
	}
	if code, body := call("PATCH", "/clusters"); code != http.StatusMethodNotAllowed || !strings.Contains(body, `"error"`) {
		t.Errorf("wrong method: %d %s", code, body)
	}
}

// The sidebar's MCP switch: on at start, off and on again; locked off by the settings.
func TestMCPSwitch(t *testing.T) {
	st, _ := store.OpenStore(filepath.Join(t.TempDir(), "clusters.json"))
	call := func(gate *mcpserver.Gate, method, body string) (int, string) {
		rec := httptest.NewRecorder()
		New(st, kafka.NewPool(), "test", gate).ServeHTTP(rec, httptest.NewRequest(method, "/mcp", strings.NewReader(body)))
		return rec.Code, rec.Body.String()
	}
	g := &mcpserver.Gate{Token: "tok", URL: "http://127.0.0.1:8089/mcp"}
	if code, body := call(g, "GET", ""); code != http.StatusOK || !strings.Contains(body, `"enabled":true`) || !strings.Contains(body, `"token":"tok"`) {
		t.Fatalf("status at start: %d %s", code, body)
	}
	for _, on := range []bool{false, true} {
		if code, body := call(g, "PUT", fmt.Sprintf(`{"enabled":%v}`, on)); code != http.StatusOK || g.On() != on || !strings.Contains(body, fmt.Sprintf(`"enabled":%v`, on)) {
			t.Errorf("switch to %v: %d %s", on, code, body)
		}
	}
	locked := &mcpserver.Gate{Locked: true}
	if code, body := call(locked, "PUT", `{"enabled":true}`); code != http.StatusConflict || locked.On() || !strings.Contains(body, "mcp.enabled") {
		t.Errorf("switch on while locked: %d %s", code, body)
	}
}

// The UI encodes group names with encodeURIComponent; chi hands RawPath params over still encoded.
func TestPathParam(t *testing.T) {
	var got string
	r := chi.NewRouter()
	r.Get("/g/{group}", func(w http.ResponseWriter, r *http.Request) { got = pathParam(r, "group") })
	for path, want := range map[string]string{"/g/a%3Ab": "a:b", "/g/a%2Fb": "a/b", "/g/a%2541": "a%41", "/g/a%20b": "a b"} {
		got = ""
		r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", path, nil))
		if got != want {
			t.Errorf("%s: got %q, want %q", path, got, want)
		}
	}
}

// Needs a broker on localhost:9092 (`make kafka`); skipped otherwise. Also pins the UI's guess that
// brokers refuse DeleteRecords on a topic whose cleanup.policy lacks delete.
func TestTruncateTopic(t *testing.T) {
	if c, err := net.DialTimeout("tcp", "localhost:9092", time.Second); err != nil {
		t.Skip("no local kafka")
	} else {
		c.Close()
	}
	ctx := context.Background()
	st, _ := store.OpenStore(filepath.Join(t.TempDir(), "clusters.json"))
	cl, _ := st.Save(store.Cluster{Name: "local", Brokers: []string{"localhost:9092"}})
	pool := kafka.NewPool()
	adm, err := pool.Admin(cl)
	if err != nil {
		t.Fatal(err)
	}
	h := New(st, pool, "test", &mcpserver.Gate{})
	k, _ := kgo.NewClient(kgo.SeedBrokers(cl.Brokers...))
	defer k.Close()
	mk := func(policy string) string {
		topic := fmt.Sprintf("kafkalens-test-%d", time.Now().UnixNano())
		if _, err := adm.CreateTopic(ctx, 2, 1, map[string]*string{"cleanup.policy": &policy}, topic); err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { adm.DeleteTopic(context.Background(), topic) })
		for i := range 10 {
			if err := k.ProduceSync(ctx, &kgo.Record{Topic: topic, Key: fmt.Appendf(nil, "k%d", i), Value: []byte("v")}).FirstErr(); err != nil {
				t.Fatal(err)
			}
		}
		return topic
	}
	call := func(method, path, body string) (int, string) {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(method, "/c/"+cl.ID+path, strings.NewReader(body)))
		return rec.Code, rec.Body.String()
	}
	empty := func(topic string) {
		starts, _ := adm.ListStartOffsets(ctx, topic)
		ends, _ := adm.ListEndOffsets(ctx, topic)
		ends.Each(func(e kadm.ListedOffset) {
			if s, _ := starts.Lookup(topic, e.Partition); s.Offset != e.Offset {
				t.Errorf("%s partition %d: start %d, end %d", topic, e.Partition, s.Offset, e.Offset)
			}
		})
	}

	topic := mk("delete")
	if code, body := call("DELETE", "/topics/"+topic+"/records", ""); code != http.StatusOK {
		t.Fatalf("truncate: %d %s", code, body)
	}
	empty(topic)
	if code, _ := call("DELETE", "/topics/"+mk("compact")+"/records", ""); code == http.StatusOK {
		t.Error("truncate of a compacted topic succeeded: the UI wrongly disables it")
	}

	// bulk: the compacted topic fails alone, the others are still emptied
	a, b, cp := mk("delete"), mk("delete"), mk("compact")
	code, body := call("POST", "/truncate", fmt.Sprintf(`{"topics":[%q,%q,%q]}`, a, b, cp))
	if code != http.StatusOK || strings.Contains(body, a) || strings.Contains(body, b) || !strings.Contains(body, cp) {
		t.Fatalf("bulk truncate: %d %s", code, body)
	}
	empty(a)
	empty(b)
}

// Needs a broker on localhost:9092 (`make kafka`); skipped otherwise. The reset preview must return
// the offsets a real reset would commit, and commit nothing.
func TestResetDryRun(t *testing.T) {
	if c, err := net.DialTimeout("tcp", "localhost:9092", time.Second); err != nil {
		t.Skip("no local kafka")
	} else {
		c.Close()
	}
	ctx := context.Background()
	st, _ := store.OpenStore(filepath.Join(t.TempDir(), "clusters.json"))
	cl, _ := st.Save(store.Cluster{Name: "local", Brokers: []string{"localhost:9092"}})
	pool := kafka.NewPool()
	adm, err := pool.Admin(cl)
	if err != nil {
		t.Fatal(err)
	}
	h := New(st, pool, "test", &mcpserver.Gate{})
	topic := fmt.Sprintf("kafkalens-test-%d", time.Now().UnixNano())
	group := topic + "-g"
	if _, err := adm.CreateTopic(ctx, 2, 1, nil, topic); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { adm.DeleteGroup(context.Background(), group); adm.DeleteTopic(context.Background(), topic) })
	k, _ := kgo.NewClient(kgo.SeedBrokers(cl.Brokers...), kgo.DefaultProduceTopic(topic), kgo.RecordPartitioner(kgo.ManualPartitioner()))
	defer k.Close()
	for i := range 6 {
		if err := k.ProduceSync(ctx, &kgo.Record{Partition: int32(i % 2), Value: []byte("v")}).FirstErr(); err != nil {
			t.Fatal(err)
		}
	}
	offs := kadm.Offsets{}
	offs.Add(kadm.Offset{Topic: topic, Partition: 0, At: 3, LeaderEpoch: -1})
	offs.Add(kadm.Offset{Topic: topic, Partition: 1, At: 3, LeaderEpoch: -1})
	if err := adm.CommitAllOffsets(ctx, group, offs); err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/c/"+cl.ID+"/groups/"+group+"/reset",
		strings.NewReader(fmt.Sprintf(`{"topic":%q,"to":"earliest","dryRun":true}`, topic))))
	if want := `[{"partition":0,"offset":0},{"partition":1,"offset":0}]`; rec.Code != http.StatusOK || strings.TrimSpace(rec.Body.String()) != want {
		t.Fatalf("dry run: %d %s, want %s", rec.Code, rec.Body.String(), want)
	}
	got, err := adm.FetchOffsets(ctx, group)
	if err != nil {
		t.Fatal(err)
	}
	if o, _ := got.Lookup(topic, 0); o.At != 3 {
		t.Errorf("dry run committed: partition 0 at %d, want 3", o.At)
	}
}
