# Cloudflare configuration

The `hndsinh.cv` zone uses the `hndsinh-tunnel` Cloudflare Tunnel. The blog and API hostnames route to the UI and API services respectively. A zone redirect rule sends HTTP requests for `blog.hndsinh.cv` and `api.hndsinh.cv` to HTTPS, preserving the path and query string. This rule does not affect the other hostnames in the zone.

Cloudflare Access protects `ssh.hndsinh.cv`, `remote.hndsinh.cv`, and `portainer.hndsinh.cv`. Each application uses the existing reusable allow policy and the account's email one-time PIN identity provider. The policy is shared with the existing `.site` applications: changes to it affect all applications using it. Access is an additional layer; retain authentication on the underlying services and restrict direct network access separately.

To verify the redirect, request an HTTP URL on each hostname and check for a 301 response with the equivalent HTTPS URL. To verify Access, open each protected hostname in a private browser session and confirm it redirects to the Cloudflare Access login. Complete the email PIN flow to verify authorized access; a redirect alone does not verify the full login or the underlying service.

These settings are managed in Cloudflare, not deployed from this repository. Before modifying the shared policy, the tunnel, or zone-wide HTTPS/HSTS settings, review the other services and keep a working local recovery path.
