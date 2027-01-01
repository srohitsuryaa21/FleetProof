# Security boundaries

The public repository runs CI on GitHub-hosted workers with read-only contents permission. Never attach an ARC runner group to this repository. Keep the private probe separate, disable forks where possible, protect main and restrict workflow editing. Avoid pull_request_target for untrusted code.

The demo is an offline replay. It needs no cloud identity. Only site/ belongs on GitHub Pages. Do not publish raw logs, GitHub App keys, run artifacts from private jobs, kubeconfig, state or saved plans. Inspect Terraform state locally and use an access-controlled remote backend before collaboration. No cloud credential belongs in a build argument.

The lab uses a dedicated Kubernetes namespace, PSA Baseline and an unprivileged runner with no mounted API token. Namespaces alone do not isolate hostile jobs. No Docker socket, privileged sidecar, public Grafana endpoint or customer payload is needed. Treat the cluster as disposable. Keep Azure admin credentials on the operator machine. For a long-lived fleet, require Entra RBAC, isolated node pools, constrained egress and rotated app keys. Secrets stored in the cluster still need access controls.

Report vulnerabilities privately to the repository owner. Revoke any exposed key before investigating logs.
