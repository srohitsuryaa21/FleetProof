#!/usr/bin/env bash
set -euo pipefail
# Requires a pre-created GitHub App secret. Do not pass credentials as Helm values.
repo=${1:?Supply owner/repo}
[[ "$repo" =~ ^[a-zA-Z0-9_-]+/[a-zA-Z0-9_.-]+$ ]]
cluster=$(terraform -chdir=infra output -raw cluster)
[[ "$(kubectl config current-context)" == "$cluster" ]] || { echo "Wrong kube context"; exit 1; }
[[ "$(gh repo view "$repo" --json visibility -q .visibility)" == PRIVATE ]] || { echo "Private repository required"; exit 1; }
kubectl get secret arc-github -n arc-runners -o name
kubectl label ns arc-runners pod-security.kubernetes.io/enforce=baseline --overwrite
base=oci://ghcr.io/actions/actions-runner-controller-charts
helm upgrade --install arc "$base/gha-runner-scale-set-controller" --version 0.15.1 \
  --namespace arc-systems --create-namespace --wait --timeout 5m
helm upgrade --install my-runners "$base/gha-runner-scale-set" --version 0.15.1 \
  --namespace arc-runners --values private/values.yaml \
  --set-string githubConfigUrl="https://github.com/$repo" --wait --timeout 5m
kubectl get pods -n arc-systems
