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
  echo "Found stuck Helm release (status: $HELM_STATUS). Uninstalling..."
  helm uninstall kube-prom-stack -n monitoring || true
  sleep 5
fi

# Substitute GRAFANA_ADMIN_PASSWORD in values file
VALUES_TMP=$(mktemp /tmp/kube-prom-values-XXXX.yaml)
envsubst < "$(dirname "$0")/kube-prom-stack-values.yaml" > "$VALUES_TMP"

# Apply manifests without --wait to stay within SSH 10m command_timeout.
# AlertManager is explicitly restarted and verified below.
helm upgrade --install kube-prom-stack \
  prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --values "$VALUES_TMP" \
  --timeout 8m

rm -f "$VALUES_TMP"

echo "==> Restarting AlertManager to pick up updated config and secret"
kubectl rollout restart statefulset \
  -l app.kubernetes.io/name=alertmanager \
  -n monitoring 2>/dev/null || true

echo "==> Waiting for AlertManager to be ready (max 5m)"
kubectl wait pod \
  -l app.kubernetes.io/name=alertmanager \
  -n monitoring \
  --for=condition=Ready \
  --timeout=300s

echo "==> Verifying webhook secret token is present"
TOKEN_LEN=$(kubectl get secret paperclip-webhook -n monitoring \
  -o jsonpath='{.data.token}' | base64 -d | wc -c)
if [[ "$TOKEN_LEN" -gt 10 ]]; then
  echo "OK Webhook token is set ($TOKEN_LEN chars)"
else
  echo "ERROR Webhook token is missing or too short"
  exit 1
fi

echo "==> Installing/upgrading Loki stack"
# promtail.enabled=false: grafana/loki-stack promtail sub-chart template broke
# in chart 2.10.x with the config.file tpl call on structured config values.
# Disable promtail via --set until the values file is migrated to config.file format.
helm upgrade --install loki \
  grafana/loki-stack \
  --namespace monitoring \
  --values "$(dirname "$0")/loki-stack-values.yaml" \
  --set promtail.enabled=false \
  --timeout 8m || echo "WARNING: Loki upgrade failed (non-blocking for AlertManager)"

echo "==> Applying AlertManager rules"
kubectl apply -f "$(dirname "$0")/alertmanager-rules.yaml"

echo "==> Applying Grafana dashboards"
kubectl apply -f "$(dirname "$0")/grafana-dashboards.yaml"

echo ""
echo "Monitoring stack deployed successfully"
