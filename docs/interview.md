# Three interview walkthroughs

## 1. What pipeline did you build?

I separated public validation from private compute. A pull request runs on GitHub-hosted runners and checks the dashboard, lifecycle rules and Terraform configuration. The workflow then builds an unprivileged container, checks its HTTP response and requests an SPDX inventory. For the private AKS lab I used a manual three-job matrix. ARC created a runner for each job and removed them afterward. I verified the result with GitHub job outcomes and pod counts.

**Follow-up: Why separate the two?** A public contribution should have no route to run arbitrary jobs on the Azure cluster. The private workflow has no checkout and needs no repository token permissions. The historical lab ran on AKS. The new CI definition has local test evidence only.

## 2. Tell me about a failed build you fixed.

During local validation the Azure Pipelines entry point referenced pipelines/validate.yml, but the file was missing because its parent directory had not been created. The dashboard worked, so an HTTP smoke test alone would have missed the issue. I reproduced the failure with a test that resolves the local template path. I restored the directory and template, ran the checks again and included that test in both CI definitions. All five Node tests passed.

**Follow-up: What did the test prove?** It checks file existence for the simple local template syntax used here. It cannot validate Azure server-side expansion. This was a local build validation failure, not a hosted outage. The original Terraform provider initialization also hit a local network restriction. Switching to an authorized environment and reusing the locked provider let the mock plans run without changing infrastructure.

**Another reproducible failure:** actionlint exited 1 on private/probe.yml because it did not recognize the custom AKS runner name. I matched the label against runnerScaleSetName in the Helm values, declared it in .github/actionlint.yaml and reran the validator against all three workflows. Exit code 0 confirmed that the label passed. I kept label checking enabled so a typo still fails. This validates workflow syntax, not runner availability.

## 3. What Git repository did you move?

I rehearsed moving the services-monolith training repository. A deleted video still occupied 100 MiB in Git history. I filtered the path in a separate clone and measured the Git directory before and after. The local size fell from 104,920,171 to 31,413 bytes. I then mirrored the cleaned repository to a new local bare destination, checked all refs, verified main as the default branch, ran git fsck --full and cloned the destination independently. The final mirror held two commits on one branch. I retained the original as a fallback.

**Follow-up: What would change in a real cutover?** History rewriting changes commit IDs, so I would freeze writes, back up refs, coordinate re-cloning and migrate permissions, branch policies, CI variables, LFS objects and webhooks separately. I would test builds before switching the remote. No hosted provider migration or clone-speed measurement was performed.

## Questions worth practicing

- Why might the first pod sample at 24 seconds differ from queue latency? Compare workflow enqueue and job start timestamps with sampling cadence.
- Why can the bill stay high with zero runners? Nodes and related resources remain allocated.
- What would you measure before adding warm capacity? Arrival bursts, time pending, image pull duration, P95 queue delay and cost per successful build.
