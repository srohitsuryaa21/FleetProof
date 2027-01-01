# Reproduce FleetProof

Choose the local replay in the [README](../README.md) for a free demo. The following Azure lab provisions billable infrastructure. Run commands from the repository root in Bash using one consistent Azure and Kubernetes context.

## 1. Prepare Azure

Install Azure CLI, Terraform, kubectl, Helm, gh and Python 3.11+. Sign in with az login and gh auth login. Use a disposable subscription or sandbox, register Microsoft.Compute, Microsoft.Network and Microsoft.ContainerService, check East US SKU availability and allow four vCPUs plus upgrade headroom. Verify your default subscription. Choose an unused prefix. The lab uses a public API restricted to one operator IPv4 address, Azure CNI Overlay, two fixed nodes and local state. No inbound application load balancer is needed.

```bash
az account show --query name
export ARM_SUBSCRIPTION_ID="$(az account show --query id -o tsv)"
export TF_VAR_cost_center=devex
export TF_VAR_operator_cidr='YOUR_PUBLIC_IPV4/32'
terraform -chdir=infra init
terraform -chdir=infra plan -out=lab.tfplan
# Review the group and AKS resources, costs, subscription and names first.
terraform -chdir=infra apply lab.tfplan
export KUBECONFIG="$PWD/local/fleet.kubeconfig"
mkdir -p local
az aks get-credentials -g "$(terraform -chdir=infra output -raw group)" -n "$(terraform -chdir=infra output -raw cluster)" --file "$KUBECONFIG"
kubectl get nodes
```

Preserve state until teardown. Use the same environment variables in each terminal. Keep kubeconfig outside the published files. If the IP changes, review and update the allowlist through Terraform.

## 2. Establish the trust boundary

Create a dedicated private GitHub repository. Copy private/probe.yml into its .github/workflows/ directory on main. Restrict write access and protect the branch. Create a GitHub App following [GitHub ARC authentication guidance](https://docs.github.com/en/actions/how-tos/manage-runners/use-actions-runner-controller/authenticate-to-the-api). Install it only on the private repository. Keep the key outside this project. Set APP_ID, INSTALLATION_ID and KEY_PATH in the operator shell.

```bash
export REPO='OWNER/PRIVATE_REPO'
kubectl create namespace arc-runners
kubectl -n arc-runners create secret generic arc-github \
  --from-literal=github_app_id="$APP_ID" \
  --from-literal=github_app_installation_id="$INSTALLATION_ID" \
  --from-file=github_app_private_key="$KEY_PATH"
bash scripts/install.sh "$REPO"
```

Check the controller and listener in arc-systems, then verify registration in the private repository under Settings > Actions > Runners. The original lab used a token. This setup expects a GitHub App. For invalid credentials check installation scope and listener logs privately. If the chart cannot discover the controller, check that only one ARC controller manages this namespace.

## 3. Monitor before dispatch

Optional, with extra CPU and memory overhead. Check node headroom first.

```bash
bash scripts/monitor.sh
kubectl -n monitoring port-forward svc/monitor-grafana 3000:80
```

At http://localhost:3000 sign in as admin using the generated password from the monitor-grafana Secret in namespace monitoring. Read it only in a private terminal. Find **FleetProof / Runner capacity**. Verify kube-state-metrics is up and the prometheus data source UID matches. Check RunnerPending and RunnerTelemetryMissing in Prometheus Rules. These rules are local indicators. Alertmanager is disabled in this lab. A zero value is meaningful only when the scrape target is healthy.

## 4. Run and verify

In the first terminal, start recording before dispatch. The namespace must be empty and dedicated to runners. The sampling command blocks for approximately four minutes.

```bash
python scripts/capture.py "$(kubectl config current-context)" --output local/capture.json
python scripts/gate.py local/capture.json
```

In a second terminal, immediately trigger the probe and select its run ID.

```bash
gh workflow run probe.yml -R "$REPO" --ref main
gh run list -R "$REPO" --workflow probe.yml --limit 3
gh run view RUN_ID -R "$REPO" --json conclusion,jobs
```

Require all three successful jobs and gate exit 0. Exit 1 means a failed lifecycle check. Exit 2 means inconclusive observations. Hold promotion in both cases. Open the dashboard and import local/capture.json. A stuck pod requires checking active GitHub jobs, pod events, scheduling, image pulls and ARC listener health before any manual deletion. Do not retry an entire workflow blindly.

### Optional trace experiment

For a separate observation, install azure-monitor-opentelemetry in an isolated Python environment. Set APPLICATIONINSIGHTS_CONNECTION_STRING through a local secret manager. After dispatch, run the following against the selected workflow run.

```bash
python scripts/observe.py "$(kubectl config current-context)" "$REPO" RUN_ID
```

Use [trace.kql](../monitoring/trace.kql) in the linked Log Analytics workspace. This observation can start after scaling has begun, so use the pre-dispatch capture for acceptance. The observer exports a run-level span with GitHub identifiers. The browser never receives this connection string.

## 5. Optional release and drift review

Firebase Hosting is independent of Azure. Use a dedicated test project, inspect site/ first and sign in with the Firebase CLI. Preview locally with the emulator. Only publish when you intend to change the selected Hosting site.

```bash
firebase emulators:start --only hosting --project YOUR_PROJECT_ID
# Separate manual release
firebase deploy --only hosting --project YOUR_PROJECT_ID
```

If a release breaks the replay, restore the last working Hosting version in the Firebase console, then test replay and import. The Docker image is a local alternative. It does not publish to Firebase.

The manual drift workflow is for a separate, remote-state environment only. Do not run it against the local lab unless state has been deliberately migrated. Use Azure Blob backend container tfstate and key fleet.tfstate, a protected drift environment with required reviewers, main-only OIDC federation and a reader identity for Azure resources and state. Define all variables listed in drift.yml and keep OPERATOR_CIDR as an environment secret. No apply step runs. Investigate exit 2 against approved changes before deciding whether to update code or restore configuration. A failed plan is not evidence of drift.

## 6. Tear down

Stop dispatching jobs. Confirm no active jobs, then check the current cluster and Azure subscription again. Uninstall only the releases installed for this disposable lab. Wait for ARC finalizers before removing the controller.

```bash
kubectl config current-context
helm uninstall my-runners -n arc-runners --wait
helm uninstall arc -n arc-systems --wait
# Only if installed
helm uninstall monitor -n monitoring --wait
terraform -chdir=infra plan -destroy -out=remove.tfplan
# Verify that every listed resource belongs to this lab before confirming.
terraform -chdir=infra apply remove.tfplan
terraform -chdir=infra state list
```

Verify group removal in Azure, remove the lab GitHub App installation and revoke its private key when no longer needed. Firebase and any pre-existing monitoring workspace are separate resources. Review them separately.

References: [GitHub scale sets](https://docs.github.com/en/actions/how-tos/manage-runners/use-actions-runner-controller/deploy-runner-scale-sets), [Prometheus Helm charts](https://prometheus-community.github.io/helm-charts/), [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart).
