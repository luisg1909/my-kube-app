## 1. Introduction
The **My-Kube-App** is a modern, containerized full-stack application designed to demonstrate the power of Kubernetes orchestration. It consists of a React-based user interface, a Node.js Express API, and a MySQL database backend. This manual provides a deep dive into how the system operates, how components interact, and how Kubernetes ensures high availability and resilience.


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


# My-Kube-App: Kubernetes Architecture & Operational Manual



## 2. System Architecture

### 2.1 The Application Layers
The application is structured into three primary layers, orchestrated within a Kubernetes cluster:

1.  **The Frontend & API (react-api):** 
    - This layer is a "Single Page Application" (SPA) built with React.
    - It is served by a Node.js/Express server that also provides the RESTful API endpoints (e.g., `/api/products`).
    - The server and the UI are bundled into a single Docker image for deployment efficiency.
2.  **The Database (mysql):**
    - A relational database using MySQL 8.0.
    - It stores application data, such as product lists and prices.
3.  **The Orchestration Layer (Kubernetes):**
    - Manages the lifecycle, scaling, and networking of the containers.

### 2.2 How Components Communicate
Inside the Kubernetes cluster, components communicate using **Services**:
- **Internal Communication:** The `react-api` pods connect to the database via the `mysql-service`. Instead of hardcoded IP addresses, the API uses the DNS name `mysql-service`, which Kubernetes resolves to the current IP of the database pod.
- **External Communication:** The `react-api-service` is configured as a `NodePort`. This exposes the application on a specific port (30080) of the cluster's nodes, allowing users to access the website from their browsers via `http://localhost:30080`.

---

## 3. Kubernetes Operational Logic

### 3.1 Self-Healing: What happens if a website goes down?
In a traditional hosting environment, if your web server crashes, the site remains down until a human intervenes. Kubernetes changes this through **Self-Healing**.

#### Scenario: A Pod Crashes
If a `react-api` pod encounters a fatal error and stops:
1.  **Detection:** The **ReplicaSet Controller** constantly monitors the cluster. It knows you requested **2 replicas** for the `react-api`.
2.  **Action:** The moment it detects only 1 pod is running, it immediately schedules a new pod to be created on an available node.
3.  **Result:** The "Desired State" is restored automatically within seconds.

#### Scenario: The App Becomes Unresponsive
Sometimes a pod is "running" but not actually working (e.g., a memory leak or a hung process).
- **Liveness Probes:** Kubernetes is configured to "ping" the `/api/health` endpoint every 10 seconds. If the app fails to respond several times, Kubernetes kills the "sick" pod and replaces it with a fresh one.
- **Readiness Probes:** Before sending traffic to a new pod, Kubernetes waits for it to pass a readiness check. This ensures users never see a "502 Bad Gateway" while the app is still booting up.

### 3.2 Load Balancing and Zero Downtime
The `react-api-service` acts as a smart traffic director. 
- It tracks all healthy pods labeled `app: react-api`.
- If one pod is down or failing its readiness probe, the service **automatically stops sending traffic** to it.
- Because we run 2 replicas, the second pod continues to handle all user requests while the first one is being recovered. This results in **Zero Downtime** for the end-user.

---

## 4. Scaling the Application
Kubernetes makes it trivial to handle traffic spikes. If your website becomes popular, you don't need to manually install new servers.

### Manual Scaling
You can increase the number of web servers with a single command:
```bash
kubectl scale deployment/react-api --replicas=10
```
Kubernetes will immediately spin up 8 more pods. The Load Balancer (Service) will automatically detect these new pods and start distributing traffic across all 10 instances.

### Future: Auto-scaling
The system can be further enhanced with a **Horizontal Pod Autoscaler (HPA)**, which monitors CPU and Memory usage. If the load exceeds a certain threshold (e.g., 70% CPU), Kubernetes will automatically add more replicas, and remove them when the traffic subsides.

---

## 5. Data Persistence & State
In this demo configuration, the MySQL database uses `emptyDir` storage. 

**Important Note:** 
- `emptyDir` is ephemeral. If the MySQL pod is deleted or moved to another node, the data is wiped.
- For production environments, Kubernetes uses **PersistentVolumes (PV)** and **PersistentVolumeClaims (PVC)**. These connect the database to external storage (like an SSD or Cloud Storage) that survives even if the pod is destroyed.

---

## 6. Maintenance and Updates
When you want to update the website to a new version:
1.  Build a new Docker image (e.g., `react-api:v2`).
2.  Update the deployment: `kubectl set image deployment/react-api react-api=react-api:v2`.
3.  Kubernetes performs a **Rolling Update**: It replaces pods one by one. It starts a new pod, waits for it to be "Ready," and then kills an old one. This ensures the website is never offline during an update.

---

## 7. Summary
The `my-kube-app` leverages the core strengths of Kubernetes:
- **Declarative Management:** You tell K8s what you want, and it makes it happen.
- **Resilience:** Automatic recovery from failures.
- **Elasticity:** Easy scaling to meet demand.
- **Abstraction:** The API doesn't need to know where the DB is; it just asks the Service.

By following this architecture, the application remains robust, scalable, and easy to maintain.
