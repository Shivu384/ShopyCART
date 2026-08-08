# CI/CD Pipeline — ShopyCart

## Pipeline Overview

```
Push / PR                         Push to main
    │                                  │
    ▼                                  ▼
┌──────────────────────────┐   ┌──────────────────────────┐
│         CI               │   │         CD               │
│  (runs on every push)    │   │  (runs on main only)     │
│                          │   │                          │
│  ┌─────────┐ ┌────────┐  │   │  ┌──────────────────┐   │
│  │backend- │ │frontend│  │   │  │Build backend img  │   │
│  │ci       │ │-ci     │  │   │  │→ push ghcr.io    │   │
│  │         │ │        │  │   │  └──────────────────┘   │
│  │ruff     │ │eslint  │  │   │  ┌──────────────────┐   │
│  │pytest   │ │tsc     │  │   │  │Build frontend img │   │
│  │         │ │build   │  │   │  │→ push ghcr.io    │   │
│  └─────────┘ └────────┘  │   │  └──────────────────┘   │
│  (parallel)               │   │           │              │
└──────────────────────────┘   │           ▼              │
                                │  ┌──────────────────┐   │
                                │  │  Trivy Scan      │   │
                                │  │  (CRITICAL=fail) │   │
                                │  └──────────────────┘   │
                                │           │              │
                                │           ▼              │
                                │  ┌──────────────────┐   │
                                │  │Deploy to Render  │   │
                                │  │(backend)         │   │
                                │  │Vercel auto-deploys│  │
                                │  │(frontend)        │   │
                                │  └──────────────────┘   │
                                └──────────────────────────┘
```

---

## Workflow Files

| File | Trigger | Purpose |
|------|---------|---------|
| `.github/workflows/ci.yml` | Every push / PR | Lint, type-check, test |
| `.github/workflows/cd.yml` | Push to `main` | Build, scan, deploy |

---

## Required GitHub Secrets

Go to **Repository → Settings → Secrets and variables → Actions** and add:

| Secret | Value |
|--------|-------|
| `RENDER_DEPLOY_HOOK` | Your Render service deploy hook URL (from Render dashboard → Settings → Deploy hook) |
| `NEXT_PUBLIC_API_URL` | Your production backend URL (e.g. `https://shopycart-api.onrender.com`) |

The `GITHUB_TOKEN` secret is provided automatically by GitHub Actions — no setup needed.

---

## Container Registry

Images are pushed to **GitHub Container Registry** (`ghcr.io`):

```
ghcr.io/<your-username>/shopycart-backend:latest
ghcr.io/<your-username>/shopycart-backend:<git-sha>
ghcr.io/<your-username>/shopycart-frontend:latest
ghcr.io/<your-username>/shopycart-frontend:<git-sha>
```

Images are public by default. To make them private: Package Settings → Change visibility.

---

## Security Scanning

The CD pipeline runs [**Trivy**](https://github.com/aquasecurity/trivy) (by Aqua Security) on both built images. Any `CRITICAL` severity CVE causes the pipeline to fail and the deploy step is skipped. Results are uploaded to the **Security** tab in GitHub (SARIF format) for easy browsing.

> **Interview talking point**: "I integrated Trivy image scanning as a pipeline gate — if a CRITICAL CVE is introduced by a base image update, the deployment is automatically blocked until the dependency is patched."

---

## Dependency Caching

- **pip**: `setup-python@v5` with `cache: pip` — restores `~/.cache/pip` between runs
- **npm**: `setup-node@v4` with `cache: npm` — restores `~/.npm` between runs
- **Docker layers**: `docker/build-push-action` with `cache-from/to: type=gha` — reuses unchanged layers from the GitHub Actions cache

---

## README Badge

Add this to your `README.md` to show the live CI status:

```markdown
[![CI](https://github.com/<your-username>/<your-repo>/actions/workflows/ci.yml/badge.svg)](https://github.com/<your-username>/<your-repo>/actions/workflows/ci.yml)
[![CD](https://github.com/<your-username>/<your-repo>/actions/workflows/cd.yml/badge.svg)](https://github.com/<your-username>/<your-repo>/actions/workflows/cd.yml)
```
