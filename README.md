
# React + Express + MySQL on Kubernetes (Docker Desktop / Windows)

This project runs a simple React frontend + Node.js/Express API + MySQL database on a local Kubernetes cluster (Docker Desktop).

## Prereqs
- Windows 10/11, Docker Desktop (with Kubernetes enabled)
- WSL2 updated
- kubectl
- Node.js 18+ (only if you want to build images locally)

## Build images locally

1) Build the react-api image (Docker Desktop local):
```bash
docker build -t react-api:latest ./react-api
```

(For MySQL we use the public `mysql:8` image.)

## Deploy to Kubernetes
```bash
kubectl apply -f k8s/mysql-deployment.yaml
kubectl apply -f k8s/mysql-service.yaml
kubectl apply -f k8s/react-api-deployment.yaml
kubectl apply -f k8s/react-api-service.yaml
# Optional (requires nginx ingress controller): kubectl apply -f k8s/ingress.yaml
```

Wait for pods:
```bash
kubectl get pods
```

## Open the app
- NodePort: http://localhost:30080
- API health: http://localhost:30080/api/health
- API products: http://localhost:30080/api/products

## Scale up/down
```bash
kubectl scale deployment/react-api --replicas=3
```

## Clean up
```bash
kubectl delete -f k8s/
```

## Notes
- Storage for MySQL is `emptyDir` (ephemeral) for simplicity. Data is lost when the pod restarts. For persistence, replace with a PersistentVolumeClaim.
- Ingress requires installing nginx ingress controller:
  https://kubernetes.github.io/ingress-nginx/deploy/
