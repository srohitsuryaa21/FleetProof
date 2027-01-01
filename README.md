# FleetProof

**[Open the live demo →](https://srohitsuryaa21.github.io/FleetProof/)** · Explore the rolling dashboard or press **Restart cycle** to watch the recorded fleet grow from zero to three runners and return to zero.

[![Build and test](https://github.com/srohitsuryaa21/FleetProof/actions/workflows/checks.yml/badge.svg)](https://github.com/srohitsuryaa21/FleetProof/actions/workflows/checks.yml)

**Can three GitHub Actions jobs get a runner each, then give the capacity back?** FleetProof is an AKS runner lab with a browser replay, repeatable checks and a private workflow for testing a fresh cluster.

[Open the runbook](docs/runbook.md) · [Read the evidence](docs/evidence.md) · [Interview notes](docs/interview.md) · [Security boundaries](SECURITY.md)

![Recorded AKS pod lifecycle with three runners and a return to zero](docs/dashboard.png)

## Try the recorded run

Open [site/index.html](site/index.html) locally or run the following from the repository root and visit http://localhost:8080.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory site
```

The browser renders an interactive version of the Grafana panels. It loops two recorded cycles of Prometheus samples from the local replay exporter. These samples were collected every two seconds through the Grafana data source. The original AKS run was observed less frequently. The rolling panel is independent of the accelerated single-run view below. Pause, hover or tap to inspect values, switch between 1, 3 and 5 minutes, or toggle a series. A local JSON import replaces both views until you select **Lab sample**.

Under **Inspect one run**, choose **Replay**, drag the timeline, or import a JSON capture. Imported data stays in the browser. The chart holds the last observation between samples. Playback is accelerated.

| Time from first sample | Pending | Running | What we observed |
| --- | ---: | ---: | --- |
| 0 s | 0 | 0 | Empty runner namespace |
| 8.8 s | 3 | 0 | Pods waiting to start |
| 24 s | 0 | 3 | All three running |
| 92.4 s | 0 | 0 | No runner pods left |

All three jobs succeeded in the original private lab. The 24 seconds start at the first sample, not the GitHub enqueue timestamp. The two worker nodes stayed billable until teardown. This is a small workload experiment, not evidence of production throughput or cost savings.

## Run Grafana locally

![Grafana and Prometheus replay](docs/grafana.png)

With Docker Desktop or Docker Engine and Compose, run this in the project root.

```sh
docker compose up -d
```

Open [Grafana on localhost](http://127.0.0.1:3000/) and allow a few seconds for the first scrape. Prometheus samples a Python exporter every two seconds. The exporter replays the original 92.4-second capture on a 105-second loop. Graph timestamps are replay time. A complete scale cycle takes about two minutes to appear.

The local dashboard allows anonymous viewing on the loopback interface. Keep it local. Prometheus and the exporter have no published ports. Stop this demo with `docker compose down`. Use the [AKS monitoring runbook](docs/runbook.md) for a live cluster instead.

## Architecture

```mermaid
flowchart LR
  subgraph Trusted["Private execution"]
    GH["GitHub Actions<br/>3 parallel jobs"] --> L["ARC listener"]
    L --> C["ARC controller"]
    C --> R["AKS · arc-runners<br/>0 to 10 ephemeral pods"]
    R -->|job results| GH
  end
  T["Terraform + Helm"] --> C
  R --> K["kube-state-metrics"]
  K --> P["Prometheus"] --> G["Grafana"]
  R -->|kubectl| S["Python sampler"]
  S --> J["Relative time + counts"]
  J -->|local import| B["Browser replay"]
  F["GitHub Pages<br/>static demo"] --> B
  S -. optional observer .-> A["Application Insights / KQL"]
```

GitHub Pages serves the dashboard and one reviewed historical sample. It has no connection to Kubernetes. Grafana reads live telemetry inside the cluster. A new capture enters the browser only when the operator chooses it. The optional observer queries GitHub metadata and exports one run span.

## Delivery and controls

```mermaid
flowchart TD
  PR["Public changes"] --> V["GitHub-hosted CI<br/>Python + Node tests"]
  V --> I["Terraform mock plan<br/>API and tagging rules"]
  I --> D["Docker smoke test + SPDX SBOM"]
  D --> H["Reviewed release candidate"]
  H -->|on site changes| F["GitHub Pages"]
  H -->|copy approved probe only| W["Private workflow dispatch"]
  W --> E["Capture counts + verify jobs"]
  E --> Q{"Three running in time<br/>and zero at end?"}
  Q -->|yes| A["Record the result"]
  Q -->|no or missing data| X["Hold promotion and investigate"]
```

| Area | Implementation |
| --- | --- |
| Platform governance | [Ownership](.github/CODEOWNERS), separate runner repository, [least privilege](SECURITY.md) |
| CI/CD | [GitHub Actions](.github/workflows/checks.yml), [Azure Pipelines](azure-pipelines.yml), reusable validation, Docker, SPDX |
| Cloud infrastructure | [Terraform module](infra/cluster/main.tf), Azure CNI Overlay, AKS, Helm, pod security, resource budgets |
| Reliability | [Observations](scripts/capture.py), [release check](scripts/gate.py), [Prometheus alerts](monitoring/alerts.yaml), [Grafana](monitoring/dashboard.json) |
| Traceability | [OpenTelemetry observer](scripts/observe.py), [KQL](monitoring/trace.kql), build revision and run ID |
| Operations | [Optional OIDC drift review](.github/workflows/drift.yml), cost limits, cleanup and migration rehearsal |

## Local checks

Use Python 3.11+, Node 22+, Terraform 1.7+ and Docker. No cloud account is needed for these checks. Terraform downloads the locked AzureRM provider.

```sh
python -m unittest discover -s tests
node --test tests/*.test.js
terraform -chdir=infra init -backend=false
terraform -chdir=infra validate
terraform -chdir=infra test
docker build -t fleetproof:local .
docker run --rm -p 127.0.0.1:8080:8080 fleetproof:local
```

The GitHub workflow verifies the image and creates an SBOM. The optional Azure pipeline packages the static directory. Neither pipeline provisions Azure resources. Follow the [runbook](docs/runbook.md) for private reproduction, hosting, alerts, drift checks and teardown.

## Scope

The historical run predates this packaged project. The new deployment files have been validated locally. See the badge above for hosted CI. Live monitoring and a new cloud run require configured accounts. This version scales pods on a fixed pool. It does not claim node autoscaling, multi-region failover, signed image enforcement or automatic production rollback.
