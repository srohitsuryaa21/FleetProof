#!/usr/bin/env bash
set -euo pipefail
[[ "$(kubectl config current-context)" == "$(terraform -chdir=infra output -raw cluster)" ]] || exit 1
helm upgrade --install monitor kube-prometheus-stack \
  --repo https://prometheus-community.github.io/helm-charts --version 97.3.1 \
  -n monitoring --create-namespace -f monitoring/values.yaml --wait --timeout 10m
kubectl create configmap fleetproof -n monitoring --from-file=monitoring/dashboard.json \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl label configmap fleetproof -n monitoring grafana_dashboard=1 --overwrite
kubectl apply -f monitoring/alerts.yaml
