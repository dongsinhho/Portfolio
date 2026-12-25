# Project and operations notes

Last reviewed against source and the self-hosted deployment on 24 December 2026. Operational details can change independently of this repository; inspect the running containers and configuration before deployment.

## Application

- `client/`: React and Create React App, with CKEditor for the blog editor. `client/src/hooks/useAxios.js` configures the API URL and authentication.
- `server/`: ASP.NET Core 8 API, EF Core, PostgreSQL and ASP.NET Identity. Services map request objects with C# directly; AutoMapper is not used.
- Public routes include `/`, `/blog`, `/blog/:slug`, `/about`, `/projects` and `/login`. Admin routes include `/admin`, `/write` and `/write/:blogId`.
- The frontend redirects `/register` to `/login`; the API blocks POST requests to `/register`, including a trailing slash.
- Blog and category reads are public. Create/update/delete actions require the `Administrator` policy, which compares the authenticated Identity user ID with `AdminUserId`. An unset ID denies these actions. Logout requires authentication.
- `GET /api/blog/summary` returns list metadata and categories without article content; the frontend uses it for the home page, blog list and admin list. `GET /api/blog` retains full article content for existing clients, without category-to-blog back references. Detail endpoints return full content in a `{ message, data }` response. Blog creation returns an ID in `data`; updating returns a success message. A new blog requires at least one category.

## Configuration

- The frontend reads `REACT_APP_API_URL` at build time and falls back to `http://127.0.0.1:4000`. The committed `client/.env` points to `https://api.hndsinh.cv`; override it when building for another environment.
- The API reads `DBSettings__ConnectionString`, `AllowedOrigins__0`, `AdminUserId`, `Jwt__SigningKey` and `ASPNETCORE_URLS` from configuration/environment. Keep actual credentials and keys outside Git. `Jwt__SigningKey` is required outside Development.
- Local Development defaults include port 4000 and CORS origin `http://localhost:3000`. Use `dotnet run --project server --no-launch-profile` to avoid launch-profile port overrides.
- Identity token and Data Protection settings matter across container replacements. The live backend mounts a persistent `portfolio-dataprotection` volume. Test login and authorization after changing authentication or keys.

## Self-hosted deployment

- Public frontend: `https://blog.hndsinh.cv`; public API: `https://api.hndsinh.cv`. Cloudflare Tunnel routes traffic to the host.
- Docker containers `portfolio-ui` and `portfolio-server` have used host ports 3100 and 3000 respectively. PostgreSQL runs in `my-postgres`. The backend has used a private environment file under `~/.config/portfolio/`; protect it and do not commit or print its contents.
- GitHub Actions workflows `deploy.yml` and `deploy_ui.yml` build and push ARM64 Docker Hub images tagged `sha-<commit>` on pushes to `main`. The UI workflow runs its test suite first and passes `REACT_APP_API_URL=https://api.hndsinh.cv` to the image build. They require the `DOCKER_USERNAME` and `DOCKER_PASSWORD` repository secrets.
- The host cron job runs the installed copy of `deploy/auto_deploy.py` every five minutes under a file lock. It reads the public GitHub API and waits for the latest push on `main` to have successful runs of both workflows for the exact same commit. It checks image architecture and revision labels, pins inspected image IDs, tests temporary containers, checks that the UI embeds the production API URL, then swaps the running containers. Previous containers are retained for rollback; a failed replacement attempts to restart them. The existing backend environment file and Data Protection volume are reused.
- The installed host script is `~/.local/share/portfolio-deploy/auto_deploy.py`, with state `~/.config/portfolio/auto-deploy-sha` and log `~/.local/state/portfolio-deploy/auto-deploy.log`. Updating the repository copy does not automatically update the installed host script: review and copy it explicitly. A public GitHub API outage/rate limit, failed workflow, inaccessible image, or failed preflight prevents deployment; inspect the log and workflow runs. Retained images and rollback containers consume disk space; review them before manual cleanup.
- Confirm image tags, mounts, restart policy, ports and database connection on the host before any manual replacement. The public repository does not run a self-hosted GitHub runner on the production machine.

## PostgreSQL backup and collation

On 24 December 2026, `hndsinhdb`, `datedi`, `postgres` and `template1` were backed up, reindexed and had their database collation versions refreshed from 2.36 to 2.41. `social_event_hub` already matched. The site and API responded after maintenance.

The backup archives are under `~/db-backups/collation-20261224/` on the server. A separate `globals-current.sql` contains cluster-level roles and password hashes; it was created after the database archives and must be protected as a secret. Archive restores were tested in temporary databases, including data, schema, owners and ACLs; the role backup was tested in an isolated temporary PostgreSQL container. The tested database ACL commands were applied to renamed test databases. Keep independent, current backups; these dated files are not an ongoing backup policy.

## Known limitations

- The seven original source-file posts were imported into PostgreSQL on 25 December 2026 and are editable in the admin dashboard. Their original publication dates were not recorded, so the UI shows `Archived` instead of treating their database import timestamps as publication dates. `Back-end Knowledge` was imported with an explicit no-content placeholder at the owner's request. The pre-import database backup is under `~/db-backups/blog-import-20261225/` on the server. The source copy remains for historical reference; it is not used as a public fallback, so deleting an imported post does not resurrect it.
- Blog detail adds a generated table of contents and conceptual overview for selected topics without changing saved HTML. The projects page uses `client/src/mock-data/projects-data.js`.
- `BlogServices.UpdateAsync` does not currently update the slug and clears/repopulates categories. Review this behavior before changing the editing contract.
- The frontend stores a refresh token in a browser cookie and calls `/refresh` via the Identity API. Review token lifetime, refresh failure handling and security before changing authentication.
- `GlobalExceptionHandler` is registered but `UseExceptionHandler()` is not enabled. Blog detail sanitizes stored HTML with DOMPurify before rendering; keep that dependency updated and treat content and authorization changes carefully.
- PostgreSQL client tools inside the running database container have included multiple major versions. Use `/usr/lib/postgresql/16/bin/` tools for the PostgreSQL 16 server, and check the actual server version before backup or restore.
