# Coffee status: API contract and operations

This is the frozen contract between the frontend, the backend and the deploy setup. It is written from the code in this repo. Anything the repo cannot show is marked **unknown**.

Baseline before the 2026-12 revamp: git tag `pre-revamp-2026-12-24`.

## Public URLs

| URL | What it serves |
| --- | --- |
| `/coffee/` | Public status page (React route `/`) |
| `/coffee/admin` | Admin page for setting the status (React route `/admin`) |
| `/coffee/<anything else>` | The app's 404 page (React route `/*`) |
| `/api/v1/coffee/...` | This repo's backend (see below) |
| `/api/v1/auth/...` | The shared auth service (not in this repo) |

The UI is a single-page app built with Vite (`base: "/coffee/"`) and React Router (`basename="/coffee"`). It is served from an S3 bucket under the `/coffee` prefix. How `/coffee/admin` and other deep links are mapped to `index.html`, and what sits in front of S3 and the API (CDN, reverse proxy, domain routing), is **unknown** from this repo.

## Backend API

Go service (`backend/cmd/server/main.go`, chi router) listening on `:8081`. All routes below are relative to the site origin; production calls are same-origin.

### `GET /api/v1/coffee/health`

- `200`, body `coffee service is healthy` (plain text).
- Does not touch DynamoDB or the auth service. `GET` on this path skips the CORS middleware.
- Used by the backend deploy as its health check.

### `GET /api/v1/coffee/status`

No auth.

| Status | Body | When |
| --- | --- | --- |
| `200` | `{"value":"<stored value>"}` | Item found. `Content-Type: application/json`, `Cache-Control: no-store`. |
| `404` | `not found` (text) | No item with `key = "status"`. |
| `500` | `invalid item` (text) | Item exists but has no `value` attribute. |
| `500` | `internal server error` (text) | DynamoDB error, or `value` is not a string. |

The read is strongly consistent. The backend returns whatever string is stored; it does not re-validate it on read. The frontend treats anything other than `yes`, `otw`, `no` as unknown.

### `POST /api/v1/coffee/status`

Auth required (see [Auth](#auth)).

Request body: exactly one JSON object.

```json
{"value": "yes"}
```

- `value` must be one of `yes`, `otw`, `no`.
- Unknown fields are rejected.
- Trailing data after the object is rejected.
- Body is limited to 16 KiB.

| Status | Body | When |
| --- | --- | --- |
| `200` | `{"success":true}` | Stored. `Content-Type: application/json`. |
| `400` | `invalid json body` (text) | Malformed JSON, unknown field, extra data, or `value` not in the allowed set. |
| `401` | `unauthorized` (text) | From the auth middleware: missing cookie, or the auth service rejected it. |
| `409` | `status not initialized` (text) | No item with `key = "status"` exists. The update never creates the item. |
| `413` | `request body too large` (text) | Body over 16 KiB. |
| `500` | `internal server error` (text) | Any other DynamoDB error, or the auth request could not be built. |
| `503` | `auth service unavailable` (text) | The auth service could not be reached. |

### Other behaviour

- `OPTIONS` on any path under `/api/v1/coffee/`, `/health` included, returns `204` with no body (CORS preflight).
- Unknown paths: chi's default `404`. Wrong method on `/status` (for example `PUT`): chi's default `405`.
- Every response passes through chi's `Logger` and `Recoverer` and the auth-middleware `RequestID` middleware (header `X-Request-ID`).

### CORS

Production is same-origin and gets **no** CORS headers. If the environment variable `COFFEE_DEV_ORIGIN` is set and a request's `Origin` equals it exactly, the response gets:

```
Access-Control-Allow-Origin: <that origin>
Access-Control-Allow-Credentials: true
Access-Control-Allow-Headers: Content-Type
Access-Control-Allow-Methods: POST, OPTIONS
Vary: Origin
```

Whether `COFFEE_DEV_ORIGIN` is set on the production host is **unknown** (it is not set by the deploy workflow).

## Auth

- `POST /api/v1/coffee/status` uses `AuthCheck` from `github.com/leoldding/auth-middleware`.
- It reads the `access_token_leoding` cookie, forwards it to `<auth service URL>/api/v1/auth/check` (with `X-Request-ID`), and lets the request through only if the auth service answers `204`.
- The auth service URL comes from SSM (`/leoding/auth/service_url`).
- `GET` routes and `/health` need no auth.

Frontend side (`frontend/src/api/client.ts`, `frontend/src/pages/Admin.tsx`):

- All requests use `credentials: "include"`.
- The admin page calls `GET /api/v1/auth/check` on load.
- On a `401`, the client calls `POST /api/v1/auth/refresh` once and retries. If refresh fails or the retry is still `401`, it redirects to `/auth?redirect=<current path>`.

## Stored data

- One DynamoDB table. Its name is read from SSM `/leoding/dynamodb/coffee`.
- One item: partition key attribute `key` (string) = `"status"`, attribute `value` (string) = `yes` | `otw` | `no`.
- The item must be seeded by hand. `POST` returns `409` until it exists, and `GET` returns `404`.
- Key schema beyond `key`, capacity mode, and backups are **unknown**.

## Configuration

Read at startup. The service exits if either SSM parameter cannot be read within 10 seconds.

| Source | Name | Purpose |
| --- | --- | --- |
| SSM parameter | `/leoding/auth/service_url` | Base URL of the shared auth service |
| SSM parameter | `/leoding/dynamodb/coffee` | DynamoDB table name |
| Env var (optional) | `COFFEE_DEV_ORIGIN` | Only origin allowed CORS |

AWS credentials and region come from the default AWS SDK chain (env, shared config, instance role).

## Deploy

Both sides deploy with GitHub Actions on push to `main`, filtered by path. Both can also be run by hand (`workflow_dispatch`). Both assume an AWS role over OIDC (`id-token: write`). Each workflow has its own concurrency group, and a running deploy is never cancelled.

Repository secrets used (names only): `AWS_ROLE_TO_ASSUME`, `AWS_REGION`, `AWS_S3_BUCKET_NAME_API`, `AWS_EC2_INSTANCE_ID`, `AUTH_MIDDLEWARE_TOKEN`, `AWS_S3_BUCKET_NAME_UI`.

### Backend: `.github/workflows/deploy_backend.yaml` ("Deploy API")

Triggers on changes to `backend/**` or the workflow file.

1. `go vet ./...` and `go test ./...`. The private `auth-middleware` module is fetched with `AUTH_MIDDLEWARE_TOKEN`.
2. Build a `linux/arm64` binary, `coffee_service`.
3. Upload it to the `AWS_S3_BUCKET_NAME_API` bucket.
4. Run an `AWS-RunShellScript` SSM command on the `AWS_EC2_INSTANCE_ID` instance:
   - Create `/opt/leoding-deploy-backups/coffee_service/<run id>-<attempt>/`.
   - Copy the current `/usr/local/bin/coffee_service` there as `previous`.
   - Download the new binary there as `candidate`.
   - Install `candidate` atomically to `/usr/local/bin/coffee_service`.
   - Run `systemctl restart coffee_service`, then check `http://127.0.0.1:8081/api/v1/coffee/health` with up to 8 retries.
   - If the restart or the health check fails, put `previous` back and restart. If there was no `previous`, stop the service and remove the binary. Then fail the deploy.
   - Keep the 3 newest backup directories and delete the rest.
5. Poll the SSM command for up to about 5 minutes, then report success or failure.

The systemd unit file for `coffee_service` is not in this repo (**unknown** contents).

### Frontend: `.github/workflows/deploy_frontend.yaml` ("Deploy UI")

Triggers on changes to `frontend/**` or the workflow file.

1. Node 24: `npm ci`, `npm run lint`, `npm run build`.
2. Guard: `AWS_S3_BUCKET_NAME_UI` must end in `/coffee`. Otherwise the job fails, so `--delete` can never wipe the bucket root.
3. Sync `frontend/dist` to `s3://<bucket>/coffee/` in three passes:
   1. `assets/` (hashed file names) with `Cache-Control: public, max-age=31536000, immutable`, no delete. The new JS and CSS are live before anything references them.
   2. Everything else (`index.html`, `coffee_cup.png`) with `Cache-Control: no-cache` and `--delete`, excluding `assets/*`. Excluded keys are also exempt from deletion, so this pass cannot remove the assets just uploaded. This is the switch-over point.
   3. `assets/` again with `--delete`. This prunes hashed files that the live `index.html` no longer references.

Any CDN invalidation is not done by this workflow (**unknown** whether a CDN is in front).

## Rollback

### Backend

- **Preferred:** re-run "Deploy API" on an older commit. Check out or revert to it on `main` and push, or use `workflow_dispatch` on a branch or tag that has the older code, such as `pre-revamp-2026-12-24`.
- **By hand on the instance:** each of the last 3 deploys left a `previous` binary in `/opt/leoding-deploy-backups/coffee_service/<run id>-<attempt>/`.

  ```sh
  sudo install -m 755 /opt/leoding-deploy-backups/coffee_service/<dir>/previous /usr/local/bin/coffee_service
  sudo systemctl restart coffee_service
  curl -fsS http://127.0.0.1:8081/api/v1/coffee/health
  ```

  A failed deploy already rolls back on its own.

### Frontend

This repo does not rely on S3 object versioning. Roll back by rebuilding: check out the tag or commit you want (for example `pre-revamp-2026-12-24`) and run "Deploy UI" from it with `workflow_dispatch`. The workflow file at that ref is the one that runs. Its `--delete` removes files from the newer build.
