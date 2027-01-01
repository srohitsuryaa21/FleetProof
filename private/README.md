# Trusted job boundary

Copy only probe.yml to .github/workflows/ in a dedicated private repository you administer. The file here is inert. Never register the scale set with the public showcase. Keep repository access restricted, require reviewed changes on main and disable untrusted workflow triggers. Every writer can potentially execute code on these runners. Only run this fixed shell probe, which needs neither checkout nor Docker nor cloud credentials.

The runner image tracks the upstream latest tag for compatibility. Pin a reviewed digest and maintain updates before accepting any real workload. Pod boundaries on shared nodes are inadequate for hostile tenants. Use a separate cluster or VM boundary for different trust levels.
