package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"sort"
	"strings"
	"testing"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	authclient "github.com/leoldding/auth-middleware/client"

	"github.com/leoldding/coffee/internal/awsclients"
	"github.com/leoldding/coffee/internal/handlers"
)

const devOrigin = "http://localhost:5173"

// stubServer answers every request with code and body, like the fake DynamoDB in handlers/coffee_test.go.
func stubServer(t *testing.T, code int, contentType, body string) string {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		if contentType != "" {
			w.Header().Set("Content-Type", contentType)
		}
		w.WriteHeader(code)
		io.WriteString(w, body)
	}))
	t.Cleanup(srv.Close)
	return srv.URL
}

func testRouter(t *testing.T, dynamoCode int, dynamoBody string, authCode int) http.Handler {
	t.Helper()
	client := dynamodb.New(dynamodb.Options{
		Region:       "us-east-1",
		BaseEndpoint: aws.String(stubServer(t, dynamoCode, "application/x-amz-json-1.0", dynamoBody)),
		Credentials:  credentials.NewStaticCredentialsProvider("k", "s", ""),
		Retryer:      aws.NopRetryer{},
	})
	if authCode == 0 {
		authCode = http.StatusNoContent
	}
	auth := authclient.NewAuthClient(stubServer(t, authCode, "", ""))
	return newRouter(handlers.NewCoffeeHandler(&awsclients.Clients{DynamoDB: client}, "coffee"), auth, devOrigin)
}

// TestRouterContract pins the public API (status, headers, body) so dependency upgrades can't change it silently.
func TestRouterContract(t *testing.T) {
	const ccf = `{"__type":"com.amazonaws.dynamodb.v20120810#ConditionalCheckFailedException","message":"The conditional request failed"}`
	const textCT = "text/plain; charset=utf-8"
	tests := []struct {
		name, method, path, origin, body string
		dynamoCode, authCode             int
		dynamoBody                       string
		wantCode                         int
		wantCT, wantCC, wantBody         string
		wantCORS                         bool
	}{
		{name: "get present", method: "GET", path: "/api/v1/coffee/status", dynamoCode: 200,
			dynamoBody: `{"Item":{"key":{"S":"status"},"value":{"S":"otw"}}}`,
			wantCode:   200, wantCT: "application/json", wantCC: "no-store", wantBody: `{"value":"otw"}` + "\n"},
		{name: "get missing", method: "GET", path: "/api/v1/coffee/status", dynamoCode: 200, dynamoBody: `{}`,
			wantCode: 404, wantCT: textCT, wantBody: "not found\n"},
		{name: "get bad item", method: "GET", path: "/api/v1/coffee/status", dynamoCode: 200,
			dynamoBody: `{"Item":{"key":{"S":"status"}}}`,
			wantCode:   500, wantCT: textCT, wantBody: "invalid item\n"},
		{name: "post valid", method: "POST", path: "/api/v1/coffee/status", body: `{"value":"yes"}`,
			dynamoCode: 200, dynamoBody: `{}`,
			wantCode: 200, wantCT: "application/json", wantBody: `{"success":true}` + "\n"},
		{name: "post invalid", method: "POST", path: "/api/v1/coffee/status", body: `{"value":"maybe"}`,
			wantCode: 400, wantCT: textCT, wantBody: "invalid json body\n"},
		{name: "post too large", method: "POST", path: "/api/v1/coffee/status",
			body:     `{"value":"yes"}` + strings.Repeat(" ", 16<<10),
			wantCode: 413, wantCT: textCT, wantBody: "request body too large\n"},
		{name: "post missing row", method: "POST", path: "/api/v1/coffee/status", body: `{"value":"yes"}`,
			dynamoCode: 400, dynamoBody: ccf,
			wantCode: 409, wantCT: textCT, wantBody: "status not initialized\n"},
		{name: "post unauthorized", method: "POST", path: "/api/v1/coffee/status", body: `{"value":"yes"}`, authCode: 401,
			wantCode: 401, wantCT: textCT, wantBody: "unauthorized\n"},
		{name: "options dev origin", method: "OPTIONS", path: "/api/v1/coffee/status", origin: devOrigin,
			wantCode: 204, wantCORS: true},
		{name: "options other origin", method: "OPTIONS", path: "/api/v1/coffee/status", origin: "https://evil.example",
			wantCode: 204},
		// No explicit Content-Type: net/http sniffs it on a real connection, the recorder doesn't.
		{name: "health", method: "GET", path: "/api/v1/coffee/health",
			wantCode: 200, wantBody: "coffee service is healthy"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(tt.method, tt.path, strings.NewReader(tt.body))
			req.Header.Set("X-Request-ID", "test-id")
			req.AddCookie(&http.Cookie{Name: "access_token_leoding", Value: "tok"})
			if tt.origin != "" {
				req.Header.Set("Origin", tt.origin)
			}
			w := httptest.NewRecorder()
			testRouter(t, tt.dynamoCode, tt.dynamoBody, tt.authCode).ServeHTTP(w, req)
			defer func() {
				if t.Failed() {
					t.Logf("got: %d %s body=%q", w.Code, dumpHeaders(w.Header()), w.Body.String())
				}
			}()

			if w.Code != tt.wantCode {
				t.Errorf("status = %d, want %d", w.Code, tt.wantCode)
			}
			if got := w.Header().Get("Content-Type"); got != tt.wantCT {
				t.Errorf("Content-Type = %q, want %q", got, tt.wantCT)
			}
			if got := w.Header().Get("Cache-Control"); got != tt.wantCC {
				t.Errorf("Cache-Control = %q, want %q", got, tt.wantCC)
			}
			if got := w.Body.String(); got != tt.wantBody {
				t.Errorf("body = %q, want %q", got, tt.wantBody)
			}
			wantACAO := ""
			if tt.wantCORS {
				wantACAO = devOrigin
			}
			if got := w.Header().Get("Access-Control-Allow-Origin"); got != wantACAO {
				t.Errorf("Access-Control-Allow-Origin = %q, want %q", got, wantACAO)
			}
		})
	}
}

func dumpHeaders(h http.Header) string {
	keys := make([]string, 0, len(h))
	for k := range h {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var b strings.Builder
	for _, k := range keys {
		b.WriteString(k + "=" + strings.Join(h[k], ",") + ";")
	}
	return b.String()
}
