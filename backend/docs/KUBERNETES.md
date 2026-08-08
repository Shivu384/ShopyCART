# Kubernetes Deployment Guide — ShopyCart

This guide explains how to run the ShopyCart manifests on **minikube** for local demo purposes, and explains every design decision for interview discussions.

---

## Prerequisites

```bash
# Install minikube (Windows — PowerShell as admin)
choco install minikube

# Start minikube with enough resources for all pods
minikube start --cpus=4 --memory=6144 --driver=docker

# Enable the nginx ingress controller add-on
minikube addons enable ingress

# Enable the metrics-server (required for HPA to read CPU metrics)
minikube addons enable metrics-server
```

---

## Applying All Manifests

```bash
# 1. Create namespace first
kubectl apply -f k8s/namespace.yaml

# 2. Fill in your real secrets and apply
#    (replace all <base64-placeholder> values first)
kubectl apply -f k8s/secret-template.yaml -n shopycart

# 3. Apply all workload manifests
kubectl apply -f k8s/backend.yaml      -n shopycart
kubectl apply -f k8s/celery-worker.yaml -n shopycart
kubectl apply -f k8s/frontend.yaml     -n shopycart
kubectl apply -f k8s/ingress.yaml      -n shopycart
kubectl apply -f k8s/hpa.yaml          -n shopycart

# 4. Watch pods come up
kubectl get pods -n shopycart -w

# 5. Get the minikube ingress IP and add to /etc/hosts
minikube ip
# e.g. 192.168.49.2
# Add to /etc/hosts: 192.168.49.2   shopycart.example.com

# 6. Open the app
open http://shopycart.example.com
```

---

## Manifest Reference

### `namespace.yaml`
Creates an isolated `shopycart` namespace. All resources live here, keeping them separate from other cluster workloads. Delete the namespace to clean everything up: `kubectl delete namespace shopycart`.

### `secret-template.yaml`
A placeholder Secret with all required env var keys. **Never commit with real values.** Encode values with:
```bash
echo -n "your-value" | base64
```

### `backend.yaml` — Deployment + Service
- **2 replicas** for high availability — if one pod crashes, traffic continues
- **resource limits**: `1 CPU / 1Gi RAM` prevents a single pod from starving the node
- **resource requests**: `250m CPU / 256Mi RAM` tells the scheduler where it can fit the pod
- **Liveness probe** → `/health/`: if this fails, kubelet restarts the container (fixes deadlocks/OOM)
- **Readiness probe** → `/health/ready/`: if this fails, the pod is removed from the Service endpoints (stops receiving traffic) but is NOT restarted — correct behaviour during a transient DB hiccup

### `celery-worker.yaml`
Reuses the exact same backend Docker image but overrides `CMD` to run `celery worker`. **No Service** is needed because Celery workers pull tasks from Redis — they don't expose HTTP ports.

### `frontend.yaml` — Deployment + Service
- **2 replicas** for frontend HA
- Lighter resource limits (`500m CPU / 512Mi`) since Next.js standalone output is stateless and CPU-efficient

### `ingress.yaml`
Routes traffic based on path prefix:
- `/api`, `/admin`, `/static`, `/media` → Django backend (port 8000)
- `/` → Next.js frontend (port 3000)
- TLS via cert-manager is commented out with setup instructions — uncomment after installing the cert-manager Helm chart

### `hpa.yaml` — HorizontalPodAutoscaler
Scales backend between **2 and 8 replicas** based on:
- CPU > 70% → scale up (2 pods added per minute max)
- CPU drops → scale down (1 pod removed per 2 minutes, with 5-minute stabilization window to prevent thrashing)

---

## Why Kubernetes? (Interview Script)

> "For this project, Kubernetes was a deliberate learning exercise rather than a production necessity — Render and Vercel handle our actual production deployments more cost-effectively at this scale. But writing K8s manifests forced me to think explicitly about resource sizing, health probe design, and the difference between liveness and readiness — concepts that apply regardless of the orchestration layer.
>
> The key trade-offs I'd discuss:
> - **Kubernetes** gives you fine-grained control over replica counts, resource limits, rolling deployments, and HPA autoscaling — but adds significant operational complexity (you now manage a control plane, etcd, ingress controllers, cert-manager, etc.)
> - **Render + Vercel** abstract all of that away — zero-downtime deploys, automatic TLS, and autoscaling are just checkboxes in a UI — but you lose control and pay more at high scale
> - My recommendation: start on managed PaaS, move to Kubernetes when you have dedicated DevOps bandwidth and are spending >$500/month on compute (the break-even for self-managed K8s on a cloud VM)"

---

## TLS with cert-manager

In a real cluster:
```bash
# Install cert-manager
helm repo add jetstack https://charts.jetstack.io
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager --create-namespace \
  --set installCRDs=true

# Then uncomment the cert-manager annotations in ingress.yaml
```
