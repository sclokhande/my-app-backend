# Local Istio Testing Guide

To test Istio locally, you need a Kubernetes environment. Istio works as a sidecar proxy (`istio-proxy`) that sits alongside your application containers.

## 🛠 Prerequisites

1. **Docker Desktop**: Enable Kubernetes in Settings > Kubernetes.
2. **Minikube** (Alternative): If not using Docker Desktop, install Minikube:
   ```bash
   brew install minikube
   minikube start --memory=8192 --cpus=4
   ```
3. **Istioctl**: Download the Istio CLI:
   ```bash
   curl -L https://istio.io/downloadIstio | sh -
   cd istio-*
   export PATH=$PWD/bin:$PATH
   ```

## 🚀 Step 1: Install Istio to your Cluster

Run the pre-check and install the `demo` profile (good for local testing):
```bash
istioctl x precheck
istioctl install --set profile=demo -y
```

## 🛰 Step 2: Enable Sidecar Injection

Istio automatically "injects" proxies into your pods if the namespace is labeled:
```bash
kubectl create namespace istio-test
kubectl label namespace istio-test istio-injection=enabled
```

## 📦 Step 3: Deploy your Application

You can deploy the backend services we built. You'll need to create K8s deployment manifests for the Gateway and User Service.

**Example Deployment Snippet (User Service):**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: user-service
  namespace: istio-test
spec:
  replicas: 1
  template:
    metadata:
      labels:
        app: user-service
    spec:
      containers:
      - name: user-service
        image: your-user-service-image:latest
        ports:
        - containerPort: 5001
```

## 🔍 Step 4: Verify the "Mesh"

Check if your pods have **2 containers** (1 application + 1 istio-proxy):
```bash
kubectl get pods -n istio-test
```
You should see `READY 2/2`.

## 🚥 Step 5: Test Traffic Management

You can now use Istio features like **VirtualServices** and **Gateways** to control traffic:

1. **Istio Ingress Gateway**: Access your app from outside the cluster.
   ```bash
   kubectl get svc istio-ingressgateway -n istio-system
   ```
2. **Kiali Dashboard**: Visualize your mesh traffic:
   ```bash
   istioctl dashboard kiali
   ```

## 🛡 Why use Istio?
- **mTLS**: Every service-to-service call is automatically encrypted.
- **Traffic Shifting**: Route 10% of traffic to a new "v2" service for A/B testing.
- **Observability**: Deep visibility into latencies, error rates, and service maps.
