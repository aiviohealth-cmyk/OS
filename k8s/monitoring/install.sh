#!/usr/bin/env bash
# Install kube-prometheus-stack + Loki on Hetzner K8s cluster
# Run once per cluster (idempotent — uses helm upgrade --install)
#
# Prerequisites:
#   - KUBECONFIG pointing to Hetzner cluster
#   - GRAFANA_ADMIN_PASSWORD env var set
#   - helm >= 3.12

set -euo pipefail

GRAFANA_ADMIN_PASSWORD="${GRAFANA_ADMIN_PASSWORD:?GRAFANA_ADMIN_PASSWORD must be set}"
# Paperclip AlertManager webhook secret — see Routine: Produktions-Monitoring: AlertManager Alert Handler
# Routine ID: 5c3696f0-cff4-4aec-a235-39e6017a4b03, Trigger public ID: cd5d6137ef80288951a253dc
PAPERCLIP_ALERTMANAGER_WEBHOOK_TOKEN="${PAPERCLIP_ALERTMANAGER_WEBHOOK_TOKEN:?PAPERCLIP_ALERTMANAGER_WEBHOOK_TOKEN must be set}"
KUBECONFIG="${KUBECONFIG:-/etc/rancher/k3s/k3s.yaml}"
export KUBECONFIG

echo "==> Adding Helm repos"
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update

echo "==> Creating monitoring namespace"
kubectl apply -f "$(dirname "$0")/namespace.yaml"

echo "==> Creating Paperclip webhook secret for AlertManager"
kubectl -n monitoring create secret generic paperclip-webhook \
  --from-literal=token="$PAPERCLIP_ALERTMANAGER_WEBHOOK_TOKEN" \
  --dry-run=client -o yaml | kubectl apply -f -

echo "==> Installing/upgrading kube-prometheus-stack"
# Handle stuck Helm release (caused by concurrent deploys or failed previous run)
HELM_STATUS=$(helm status kube-prom-stack -n monitoring 2>/dev/null | grep "STATUS:" | awk '{print $2}' || echo "notfound")
if [[ "$HELM_STATUS" == "pending-install" || "$HELM_STATUS" == "pending-upgrade" || "$HELM_STATUS" == "pending-rollback" ]]; then
  echo "Found stuck Helm release (status: $HELM_STATUS). Rolling back..."
  helm rollback kube-prom-stack -n monitoring --wait || helm uninstall kube-prom-stack -n monitoring || true
fi

# Substitute GRAFANA_ADMIN_PASSWORD in values file
VALUES_TMP=$(mktemp /tmp/kube-prom-values-XXXX.yaml)
envsubst < "$(dirname "$0")/kube-prom-stack-values.yaml" > "$VALUES_TMP"

helm upgrade --install kube-prom-stack \
  prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --values "$VALUES_TMP" \
  --wait --timeout 10m

rm -f "$VALUES_TMP"

echo "==> Installing/upgrading Loki stack"
helm upgrade --install loki \
  grafana/loki-stack \
  --namespace monitoring \
  --values "$(dirname "$0")/loki-stack-values.yaml" \
  --wait --timeout 10m

echo "==> Applying AlertManager rules"
kubectl apply -f "$(dirname "$0")/alertmanager-rules.yaml"

echo "==> Applying Grafana dashboards"
kubectl apply -f "$(dirname "$0")/grafana-dashboards.yaml"

echo "==> Verifying Prometheus is reachable"
kubectl wait --for=condition=ready pod \
  -l "app.kubernetes.io/name=prometheus" \
  -n monitoring --timeout=300s

PROMETHEUS_SVC="kube-prom-stack-prometheus.monitoring:9090"
echo "==> Prometheus API: http://${PROMETHEUS_SVC}"
echo "    Verify with: kubectl -n monitoring port-forward svc/kube-prom-stack-prometheus 9090:9090"
echo "    Then: curl http://localhost:9090/api/v1/query?query=up"
echo ""
echo "==> Grafana:"
echo "    kubectl -n monitoring port-forward svc/kube-prom-stack-grafana 3000:80"
echo "    URL: http://localhost:3000 | admin / \$GRAFANA_ADMIN_PASSWORD"

echo ""
echo "✅ Monitoring stack installed successfully"
