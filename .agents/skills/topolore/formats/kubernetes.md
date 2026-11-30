# Kubernetes

Manifests in YAML (several documents per file) or JSON, e.g. `kubectl get deploy,sts,ds,svc,ing,cm,secret,pvc -o yaml`.

- Nodes: Deployment, StatefulSet, DaemonSet, Service, Ingress, ConfigMap, Secret, PersistentVolumeClaim. Other kinds
  are skipped. Node ids are `<namespace>/<kind>/<name>`.
- Each namespace becomes a `k8s.namespace` plate.
- Links: a Service to the workloads its selector matches, an Ingress to its backend Services (labelled with host and
  path), a workload to the ConfigMaps, Secrets and claims it uses through env, envFrom and volumes.
- ConfigMap and Secret contents are never read, only their key names.
