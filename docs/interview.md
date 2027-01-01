# Three interview walkthroughs

## 1. What pipeline did you build?

I separated public validation from private compute. A pull request runs on GitHub-hosted runners and checks the dashboard, lifecycle rules and Terraform configuration. The workflow then builds an unprivileged container, checks its HTTP response and requests an SPDX inventory. For the private AKS lab I used a manual three-job matrix. ARC created a runner for each job and removed them afterward. I verified the result with GitHub job outcomes and pod counts.

**Follow-up: Why separate the two?** A public contribution should have no route to run arbitrary jobs on the Azure cluster. The private workflow has no checkout and needs no repository token permissions. The historical lab ran on AKS. The new CI definition has local test evidence only.

## 2. Tell me about a failed build you fixed.

The [first GitHub Actions build](https://github.com/srohitsuryaa21/FleetProof/actions/runs/53105053661) passed the application tests on Ubuntu but failed at Terraform validation. The provider installed successfully, yet the Linux package did not match a usable checksum in the read-only lock file prepared on Windows. The same mock plan had passed locally.

I ran the following from the project root and checked that Terraform verified both signed packages and kept AzureRM at version 4.81.0.

```sh
terraform -chdir=infra providers lock -platform=linux_amd64 -platform=windows_amd64
```

The diff added the Linux package hash and synchronized the version constraint. I kept read-only initialization in CI so future provider updates still require reviewed checksums. The [workflow history](https://github.com/srohitsuryaa21/FleetProof/actions/workflows/checks.yml) shows how the fix was tested.

## 3. What Git repository did you move?

I rehearsed moving the services-monolith training repository. A deleted video still occupied 100 MiB in Git history. I filtered the path in a separate clone and measured the Git directory before and after. The local size fell from 104,920,171 to 31,413 bytes. I then mirrored the cleaned repository to a new local bare destination, checked all refs, verified main as the default branch, ran git fsck --full and cloned the destination independently. The final mirror held two commits on one branch. I retained the original as a fallback.

**Follow-up: What would change in a real cutover?** History rewriting changes commit IDs, so I would freeze writes, back up refs, coordinate re-cloning and migrate permissions, branch policies, CI variables, LFS objects and webhooks separately. I would test builds before switching the remote. No hosted provider migration or clone-speed measurement was performed.

## Questions worth practicing

- Why might the first pod sample at 24 seconds differ from queue latency? Compare workflow enqueue and job start timestamps with sampling cadence.
- Why can the bill stay high with zero runners? Nodes and related resources remain allocated.
- What would you measure before adding warm capacity? Arrival bursts, time pending, image pull duration, P95 queue delay and cost per successful build.
