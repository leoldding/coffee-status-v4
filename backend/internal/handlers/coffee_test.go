package handlers

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/leoldding/coffee/internal/awsclients"
)

func TestDecodeStatus(t *testing.T) {
	tests := []struct {
		name string
		body string
		want string
		err  bool
	}{
		{name: "accepts yes", body: `{"value":"yes"}`, want: "yes"},
		{name: "accepts otw", body: `{"value":"otw"}`, want: "otw"},
		{name: "accepts no", body: `{"value":"no"}`, want: "no"},
		{name: "rejects unknown field", body: `{"value":"yes","extra":true}`, err: true},
		{name: "rejects trailing JSON", body: `{"value":"yes"} {}`, err: true},
		{name: "rejects invalid status", body: `{"value":"maybe"}`, err: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			r := httptest.NewRequest("POST", "/", strings.NewReader(tt.body))
			got, err := decodeStatus(r)
			if (err != nil) != tt.err {
				t.Fatalf("decodeStatus() error = %v, want error %t", err, tt.err)
			}
			if got.Value != tt.want {
				t.Errorf("decodeStatus() value = %q, want %q", got.Value, tt.want)
			}
		})
	}
}

func TestDecodeStatusRejectsLargeBody(t *testing.T) {
	body := `{"value":"yes"}` + strings.Repeat(" ", maxRequestBodyBytes)
	r := httptest.NewRequest("POST", "/", strings.NewReader(body))

	if _, err := decodeStatus(r); err == nil {
		t.Fatal("decodeStatus() accepted a body larger than 16 KiB")
	}
}

// fakeDynamo points a real DynamoDB client at a local server that answers every call with status and body.
func fakeDynamo(t *testing.T, code int, body string) *CoffeeHandler {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/x-amz-json-1.0")
		w.WriteHeader(code)
		io.WriteString(w, body)
	}))
	t.Cleanup(srv.Close)

	client := dynamodb.New(dynamodb.Options{
		Region:       "us-east-1",
		BaseEndpoint: aws.String(srv.URL),
		Credentials:  credentials.NewStaticCredentialsProvider("k", "s", ""),
		Retryer:      aws.NopRetryer{},
	})
	return NewCoffeeHandler(&awsclients.Clients{DynamoDB: client}, "coffee")
}

func TestPutStatusRejectsOversizedBodyWith413(t *testing.T) {
	body := `{"value":"yes"}` + strings.Repeat(" ", maxRequestBodyBytes)
	w := httptest.NewRecorder()
	NewCoffeeHandler(nil, "coffee").PutStatus(w, httptest.NewRequest("POST", "/", strings.NewReader(body)))

	if w.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("status = %d, want 413", w.Code)
	}
}

func TestPutStatusRejectsBadJSONWith400(t *testing.T) {
	w := httptest.NewRecorder()
	NewCoffeeHandler(nil, "coffee").PutStatus(w, httptest.NewRequest("POST", "/", strings.NewReader(`{"value":"maybe"}`)))

	if w.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", w.Code)
	}
}

func TestPutStatusMissingRowReturns409(t *testing.T) {
	h := fakeDynamo(t, http.StatusBadRequest,
		`{"__type":"com.amazonaws.dynamodb.v20120810#ConditionalCheckFailedException","message":"The conditional request failed"}`)
	w := httptest.NewRecorder()
	h.PutStatus(w, httptest.NewRequest("POST", "/", strings.NewReader(`{"value":"yes"}`)))

	if w.Code != http.StatusConflict {
		t.Fatalf("status = %d, want 409", w.Code)
	}
}

func TestPutStatusOtherDynamoErrorReturns500(t *testing.T) {
	h := fakeDynamo(t, http.StatusBadRequest,
		`{"__type":"com.amazonaws.dynamodb.v20120810#ResourceNotFoundException","message":"no table"}`)
	w := httptest.NewRecorder()
	h.PutStatus(w, httptest.NewRequest("POST", "/", strings.NewReader(`{"value":"yes"}`)))

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", w.Code)
	}
}

func TestGetStatusIsNotCached(t *testing.T) {
	h := fakeDynamo(t, http.StatusOK, `{"Item":{"key":{"S":"status"},"value":{"S":"otw"}}}`)
	w := httptest.NewRecorder()
	h.GetStatus(w, httptest.NewRequest("GET", "/", nil))

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", w.Code)
	}
	if got := w.Header().Get("Cache-Control"); got != "no-store" {
		t.Errorf("Cache-Control = %q, want no-store", got)
	}
	if got := strings.TrimSpace(w.Body.String()); got != `{"value":"otw"}` {
		t.Errorf("body = %s", got)
	}
}
