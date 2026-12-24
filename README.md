# Portfolio

Personal portfolio and blog built with React, ASP.NET Core 8, EF Core and PostgreSQL. The frontend is in `client/`; the API is in `server/`.

## Run locally

Requirements: Node.js 22, .NET SDK 8, PostgreSQL, and an existing database with the application migrations applied. Do not commit connection strings or credentials.

In PowerShell, start the API from the repository root (substitute your own connection string):

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:DBSettings__ConnectionString = '<local PostgreSQL connection string>'
$env:AdminUserId = '<existing ASP.NET Identity user ID>'
dotnet run --project server --no-launch-profile
```

Development configuration listens on `http://localhost:4000` and permits frontend origin `http://localhost:3000`. `AdminUserId` must match an existing Identity user for that user to create, update, or delete content; writes are denied if it is unset. Public registration is disabled. The `http` and `https` launch profiles in `server/Properties/launchSettings.json` specify different ports; `--no-launch-profile` uses the development configuration above.

In a separate PowerShell window, run the frontend:

```powershell
cd client
npm ci
$env:REACT_APP_API_URL = 'http://localhost:4000'
npm start
```

The committed `client/.env` points at the public API, so set `REACT_APP_API_URL` explicitly when using a local API. Create React App embeds this value at build time.

To apply existing migrations with the EF Core CLI, configure the same environment variables and run `dotnet ef database update --project server`. This requires a compatible `dotnet-ef` tool and a database account with appropriate permissions; review migration changes and back up an existing database before applying them.

## Production configuration

The API accepts `DBSettings__ConnectionString`, `Jwt__SigningKey`, `AdminUserId`, `AllowedOrigins__0`, and `ASPNETCORE_URLS` as environment variables. Production requires `Jwt__SigningKey`. Keep secrets outside the repository and persist ASP.NET Core Data Protection keys across container replacements. The administrator policy compares the authenticated user's Identity ID with `AdminUserId`.

Build the frontend with its API URL, for example:

```bash
docker build --build-arg REACT_APP_API_URL=https://api.hndsinh.cv -t portfolio-ui ./client
docker build -t portfolio-server ./server
```

The current deployment and operational notes are in [docs/SESSION_CONTEXT.md](docs/SESSION_CONTEXT.md). Pushes to `enhance-feature` build ARM64 images tagged with the commit SHA. The self-hosted polling job deploys only after both GitHub Actions workflows pass, verifies and preflights both images, and retains previous containers for rollback. The Docker Hub credentials must be configured as GitHub Actions secrets `DOCKER_USERNAME` and `DOCKER_PASSWORD`. The branch `main` does not currently trigger this deployment.

## License

[MIT](LICENSE)
