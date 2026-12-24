# Project and operations notes

Last reviewed against source and the self-hosted deployment on 24 December 2026. Operational details can change independently of this repository; inspect the running containers and configuration before deployment.

## Application

- `client/`: React and Create React App, with CKEditor for the blog editor. `client/src/hooks/useAxios.js` configures the API URL and authentication.
- `server/`: ASP.NET Core 8 API, EF Core, PostgreSQL and ASP.NET Identity. Services map request objects with C# directly; AutoMapper is not used.
- Public routes include `/`, `/blog`, `/blog/:slug`, `/about`, `/projects` and `/login`. Admin routes include `/admin`, `/write` and `/write/:blogId`.
- The frontend still contains a `/register` route, but the API blocks POST requests to `/register`, including a trailing slash. The login page no longer links to registration.
- Blog and category reads are public. Create/update/delete actions require the `Administrator` policy, which compares the authenticated Identity user ID with `AdminUserId`. An unset ID denies these actions. Logout requires authentication.
- `GET /api/blog/{id}` and other data endpoints use a `{ message, data }` response. Blog creation returns an ID in `data`; updating returns a success message. A new blog requires at least one category.

## Configuration

- The frontend reads `REACT_APP_API_URL` at build time and falls back to `http://127.0.0.1:4000`. The committed `client/.env` points to `https://api.hndsinh.cv`; override it when building for another environment.
- The API reads `DBSettings__ConnectionString`, `AllowedOrigins__0`, `AdminUserId`, `Jwt__SigningKey` and `ASPNETCORE_URLS` from configuration/environment. Keep actual credentials and keys outside Git. `Jwt__SigningKey` is required outside Development.
- Local Development defaults include port 4000 and CORS origin `http://localhost:3000`. Use `dotnet run --project server --no-launch-profile` to avoid launch-profile port overrides.
- Identity token and Data Protection settings matter across container replacements. The live backend mounts a persistent `portfolio-dataprotection` volume. Test login and authorization after changing authentication or keys.

## Self-hosted deployment

- Public frontend: `https://blog.hndsinh.cv`; public API: `https://api.hndsinh.cv`. Cloudflare Tunnel routes traffic to the host.
- Docker containers `portfolio-ui` and `portfolio-server` have used host ports 3100 and 3000 respectively. PostgreSQL runs in `my-postgres`. The backend has used a private environment file under `~/.config/portfolio/`; protect it and do not commit or print its contents.
- The last application deployment was built manually. Old containers were kept for rollback. Confirm image tags, mounts, restart policy, ports and database connection on the actual host before replacing anything.
- `.github/workflows/deploy.yml` and `deploy_ui.yml` build and push images for `main`; their server deployment step is commented out. The UI workflow passes `API_URL`, but the Dockerfile expects the build argument `REACT_APP_API_URL`. Do not assume a push deploys the site or that the current workflow produces the intended API URL.

## PostgreSQL backup and collation

On 24 December 2026, `hndsinhdb`, `datedi`, `postgres` and `template1` were backed up, reindexed and had their database collation versions refreshed from 2.36 to 2.41. `social_event_hub` already matched. The site and API responded after maintenance.

The backup archives are under `~/db-backups/collation-20261224/` on the server. A separate `globals-current.sql` contains cluster-level roles and password hashes; it was created after the database archives and must be protected as a secret. Archive restores were tested in temporary databases, including data, schema, owners and ACLs; the role backup was tested in an isolated temporary PostgreSQL container. The tested database ACL commands were applied to renamed test databases. Keep independent, current backups; these dated files are not an ongoing backup policy.

## Known limitations

- Several public pages use mock blog or project data as fallback; the admin list does not. An empty API database can therefore still result in sample content on public pages.
- `BlogServices.UpdateAsync` does not currently update the slug and clears/repopulates categories. Review this behavior before changing the editing contract.
- The frontend stores a refresh token in a browser cookie and calls `/refresh` via the Identity API. Review token lifetime, refresh failure handling and security before changing authentication.
- `GlobalExceptionHandler` is registered but `UseExceptionHandler()` is not enabled. Blog detail renders stored HTML with `dangerouslySetInnerHTML`; treat content and authorization changes carefully.
- PostgreSQL client tools inside the running database container have included multiple major versions. Use `/usr/lib/postgresql/16/bin/` tools for the PostgreSQL 16 server, and check the actual server version before backup or restore.
