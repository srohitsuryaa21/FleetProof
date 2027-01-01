# What the experiment established

The original experiment used two Standard_D2as_v4 nodes in East US, Helm charts 0.15.1 and a private GitHub Actions workflow. The requested DS2_v2 size was unavailable. The replacement fit the four-vCPU lab quota. No Docker-in-Docker was necessary.

| Worker | Start UTC | Finish UTC | Result |
| --- | --- | --- | --- |
| 1 | 11:32:37 | 11:33:41 | Success |
| 2 | 11:32:37 | 11:33:42 | Success |
| 3 | 11:32:37 | 11:33:42 | Success |

The [sample](../site/sample.js) retains 13 observations as arrays of elapsed seconds, pending, running and total pod counts. The first was taken at 11:32:13 UTC. The final sample at 11:33:45 showed no pods. The probe namespace contained no unrelated pods. The root artifacts from the private lab are excluded. Helm releases and Azure resources were removed after the original test.

## Interpretation

Pods that reach Running may still be registering. Verify job conclusions separately. A scale cycle in the UI is a visual summary. The stricter command-line check requires ordered data, no gaps over 15 seconds, an idle baseline, at least three running within 120 seconds of the first observation and zero remaining at the end. Its deadline is a lab acceptance rule. A single experiment cannot establish a percentile SLO.

## Local validation of the portfolio version

Python lifecycle tests, browser data tests, Terraform mock plans, Helm rendering and Docker HTTP checks were performed locally. New cloud installs and live integration results should be recorded separately. Do not mix the original observations with projections from the system design interview.
