# Todo App — Kubernetes / Minikube

Application web Todo App déployée sur Kubernetes avec Minikube.  
Stack : **Frontend Nginx** · **Backend Flask** · **PostgreSQL**

---

## Architecture

```
Navigateur (localhost:8080)
        │
        ▼
   [frontend-service]
   Nginx — reverse proxy
        │ /api/ → backend-service:5000
        ▼
   [backend-service]
   Flask API (port 5000)
        │
        ▼
   [postgres-service]
   PostgreSQL (port 5432)
        │
        ▼
   [postgres-pvc]
   Stockage persistant (1Gi)
```

---

## Structure du projet

```
todo-k8s-app/
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   └── app.js
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── main.py
└── k8s/
    ├── namespace.yaml
    ├── configmap.yaml
    ├── secret.yaml
    ├── postgres-pvc.yaml
    ├── postgres-deployment.yaml
    ├── postgres-service.yaml
    ├── backend-deployment.yaml
    ├── backend-service.yaml
    ├── frontend-deployment.yaml
    └── frontend-service.yaml
```

---

## Ressources Kubernetes

| Ressource | Fichier | Rôle |
|---|---|---|
| **Namespace** `todo-app` | `namespace.yaml` | Isole toutes les ressources du projet dans un espace dédié. Permet de tout supprimer en une commande. |
| **ConfigMap** `todo-config` | `configmap.yaml` | Stocke les variables non sensibles : `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PORT`. Modifiable sans rebuild d'image. |
| **Secret** `todo-secret` | `secret.yaml` | Stocke `DB_PASSWORD` encodé en base64. Le mot de passe n'apparaît jamais en clair dans les Deployments. |
| **Deployment** `postgres` | `postgres-deployment.yaml` | Gère le pod PostgreSQL. Monte le PVC pour la persistance. Injecte les credentials via ConfigMap et Secret. |
| **Deployment** `backend` | `backend-deployment.yaml` | Gère le pod Flask (API REST port 5000). Reçoit les variables DB et communique avec PostgreSQL via son Service interne. |
| **Deployment** `frontend` | `frontend-deployment.yaml` | Gère le pod Nginx. Sert l'UI et redirige `/api/` vers le backend-service (reverse proxy, pas de CORS). |
| **Service** `postgres-service` | `postgres-service.yaml` | Expose PostgreSQL en ClusterIP (port 5432). Inaccessible depuis l'extérieur. DNS interne utilisé par le backend. |
| **Service** `backend-service` | `backend-service.yaml` | Expose l'API Flask en ClusterIP (port 5000). Accessible uniquement par le frontend via son nom DNS. |
| **Service** `frontend-service` | `frontend-service.yaml` | Expose Nginx en ClusterIP (port 80). Accessible localement via `kubectl port-forward` sur `localhost:8080`. |
| **PersistentVolumeClaim** `postgres-pvc` | `postgres-pvc.yaml` | Réserve 1 Go de stockage persistant. Les données survivent aux redémarrages de pod. |

---

## Déploiement

### Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) avec WSL 2
- [Minikube](https://minikube.sigs.k8s.io/docs/start/)
- [kubectl](https://kubernetes.io/docs/tasks/tools/)

### Installation

```bash
# 1. Démarrer Minikube
minikube start --driver=docker --memory=4096 --cpus=2

# 2. Builder les images dans le contexte Minikube
minikube docker-env --shell powershell | Invoke-Expression
docker build -t todo-frontend:1.0 ./frontend
docker build -t todo-backend:1.0 ./backend

# 3. Appliquer les manifestes
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/postgres-pvc.yaml
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/postgres-service.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/backend-service.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/frontend-service.yaml

# 4. Vérifier que tous les pods sont Running
kubectl get all -n todo-app

# 5. Exposer le frontend
kubectl port-forward -n todo-app service/frontend-service 8080:80
```

Ouvrir [http://localhost:8080](http://localhost:8080)

---

## Tests

```bash
# Vérification des ressources
kubectl get all -n todo-app
kubectl get pvc -n todo-app
kubectl get configmap -n todo-app
kubectl get secret -n todo-app

# Test du backend
kubectl port-forward -n todo-app service/backend-service 5000:5000

curl http://localhost:5000/tasks

curl -X POST http://localhost:5000/tasks \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Apprendre Kubernetes\"}"
```

---

## Nettoyage

```bash
kubectl delete namespace todo-app
minikube stop
```
