#!/usr/bin/env python3
"""Deploy the validated enhance-feature commit on the ARM64 host.

Run with an external lock (the installed cron entry uses flock). This file is
installed locally by the operator; workflows never get access to this host.
"""
import datetime
import json
import os
import pathlib
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

REPO = "dongsinhho/Portfolio"
BRANCH = "enhance-feature"
API = f"https://api.github.com/repos/{REPO}"
CONFIG = pathlib.Path.home() / ".config/portfolio"
STATE = CONFIG / "auto-deploy-sha"
ENV_FILE = CONFIG / "production.env"
IMAGES = {"server": "dongsinhho/portfolio-server", "ui": "dongsinhho/portfolio-ui"}


def command(*args, check=True):
    return subprocess.run(args, check=check, text=True, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE).stdout.strip()


def api(path):
    req = urllib.request.Request(API + path, headers={"Accept": "application/vnd.github+json", "User-Agent": "portfolio-auto-deploy"})
    with urllib.request.urlopen(req, timeout=25) as response:
        return json.load(response)


def branch_sha():
    sha = api("/commits/" + BRANCH)["sha"]
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("Invalid branch commit")
    return sha


def workflow_succeeded(workflow, sha):
    result = api(f"/actions/workflows/{workflow}/runs?branch={BRANCH}&event=push&per_page=20")
    run = next((item for item in result["workflow_runs"] if item["head_sha"] == sha), None)
    return bool(run and run["status"] == "completed" and run["conclusion"] == "success")


def image_ref(component, sha):
    return f"{IMAGES[component]}:sha-{sha}"


def verify_image(component, sha):
    image = image_ref(component, sha)
    command("docker", "pull", image)
    info = json.loads(command("docker", "image", "inspect", image))[0]
    labels = info.get("Config", {}).get("Labels") or {}
    if labels.get("org.opencontainers.image.revision") != sha or info.get("Architecture") != "arm64":
        raise RuntimeError(f"{component} image revision or architecture mismatch")
    return info["Id"]  # Pin deployment to the image that was inspected.


def local_url(container, port):
    mapping = command("docker", "port", container, f"{port}/tcp").splitlines()[0]
    return "http://" + mapping


def wait_url(url):
    error = None
    for _ in range(30):
        try:
            with urllib.request.urlopen(url, timeout=4) as response:
                if response.status == 200:
                    return response.read().decode("utf-8")
        except (OSError, urllib.error.URLError) as exc:
            error = exc
        time.sleep(1)
    raise RuntimeError(f"Health check failed for {url}: {error}")


def preflight(images):
    names = []
    try:
        for component, port in (("server", 3000), ("ui", 80)):
            name = f"portfolio-ci-check-{component}-{os.getpid()}"
            args = ["docker", "run", "-d", "--rm", "--name", name, "-p", f"127.0.0.1::{port}"]
            if component == "server":
                args += ["--env-file", str(ENV_FILE), "-v", "portfolio-dataprotection:/root/.aspnet/DataProtection-Keys"]
            command(*args, images[component])
            names.append(name)
            url = local_url(name, port)
            if component == "server":
                wait_url(url + "/api/blog")
            else:
                html = wait_url(url + "/")
                match = re.search(r'src="(/static/js/main\.[^"]+\.js)"', html)
                if not match or "https://api.hndsinh.cv" not in wait_url(url + match.group(1)):
                    raise RuntimeError("UI build does not contain the production API URL")
    finally:
        for name in names:
            command("docker", "stop", name, check=False)


def deploy(images, sha):
    previous = {}
    started = []
    suffix = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M%S") + "-" + sha[:8]
    try:
        for component in ("server", "ui"):
            name = "portfolio-" + component
            if command("docker", "inspect", "--format", "{{.State.Running}}", name) != "true":
                raise RuntimeError(f"{name} is not running; refusing replacement")
        for component in ("server", "ui"):
            name = "portfolio-" + component
            old = name + "-rollback-" + suffix
            command("docker", "stop", name)
            # Track a stopped container even if rename fails.
            previous[name] = name
            command("docker", "rename", name, old)
            previous[name] = old
        for component, port in (("server", "3000:3000"), ("ui", "3100:80")):
            name = "portfolio-" + component
            args = ["docker", "run", "-d", "--name", name, "--restart", "unless-stopped", "-p", port]
            if component == "server":
                args += ["--env-file", str(ENV_FILE), "-v", "portfolio-dataprotection:/root/.aspnet/DataProtection-Keys"]
            started.append(name)
            command(*args, images[component])
        wait_url("http://127.0.0.1:3000/api/blog")
        wait_url("http://127.0.0.1:3100/")
        STATE.write_text(sha + "\n", encoding="utf-8")
        print(f"Deployed {sha}; previous containers retained with suffix {suffix}", flush=True)
    except Exception:
        for name in reversed(started):
            command("docker", "rm", "-f", name, check=False)
        for name, old in previous.items():
            if old != name:
                command("docker", "rename", old, name, check=False)
            command("docker", "start", name, check=False)
        raise


def main():
    sha = branch_sha()
    if STATE.exists() and STATE.read_text(encoding="utf-8").strip() == sha:
        return
    if not (workflow_succeeded("deploy.yml", sha) and workflow_succeeded("deploy_ui.yml", sha)):
        print(f"Waiting for both successful image builds for {sha}", flush=True)
        return
    if not ENV_FILE.is_file():
        raise RuntimeError("Production environment file is missing")
    images = {component: verify_image(component, sha) for component in ("server", "ui")}
    preflight(images)
    if branch_sha() != sha:
        print("Branch advanced during preflight; skipping stale deployment", flush=True)
        return
    deploy(images, sha)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Automatic deployment failed: {exc}", file=sys.stderr, flush=True)
        sys.exit(1)
