# coffee-status

A one-question status page: "Is Leo at Think Coffee?" Visitors see the current answer at `/coffee/`. The answer is set from `/coffee/admin`, which needs a sign-in through the shared auth service.

## Layout

```
backend/    Go API (chi), served on :8081, stores the status in DynamoDB
frontend/   React + Vite + Tailwind UI, served from S3 under /coffee/
docs/       API contract, deploy and rollback (docs/api.md)
.github/    Deploy workflows (backend: Deploy API, frontend: Deploy UI)
```

## Local development

Backend (Go version per `backend/go.mod`):

```sh
cd backend
go run ./cmd/server
```

- It needs AWS credentials that can read the SSM parameters `/leoding/auth/service_url` and `/leoding/dynamodb/coffee`, and can use that DynamoDB table.
- It also needs access to the private `github.com/leoldding/auth-middleware` module (`GOPRIVATE`).
- Set `COFFEE_DEV_ORIGIN` only if a dev UI calls the API from another origin.

Frontend:

```sh
cd frontend
npm ci
npm run dev
```

The Vite dev server proxies `/api/v1/coffee` to `localhost:8081` and `/api/v1/auth` to `localhost:8080`, where the auth service is expected to run.

## Tests and lint

```sh
cd backend && go vet ./... && go test ./...
cd frontend && npm run lint && npm run build
```

## Deploy and rollback

Pushes to `main` deploy through GitHub Actions. See [docs/api.md](docs/api.md) for the API contract, the deploy steps and how to roll back.
