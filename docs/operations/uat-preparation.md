# CT Coffee UAT preparation

**Status: prepared configuration only, not deployed.** Related: Issue #24 and ADR-0002. UAT publication and verification are pending.

The intended topology uses `ct-coffee.prismatix.news` → `127.0.0.1:5613` for UAT and `dev-ct-coffee.prismatix.news` → `127.0.0.1:5607` for password-protected Vite development with WSS HMR. The UAT compose file has no build directives and requires image references and UAT-only credentials. Run it with an explicit unique project name such as `pact-uat` and a private env file outside the repository. Its database volume is distinct from dev. Verify that every image is a trusted immutable digest before starting; Compose variable substitution alone does not enforce this.

`compose.dev.yaml` switches the dev frontend to Vite. Its dependency volume and installation require disk space and registry access. Enable `VITE_DEV_EXTERNAL=true` only behind the protected dev proxy. The image and node_modules volume used for development are not a release artifact.

## Delivery decision still needed

TOG packages an image in a GitHub Actions artifact and uses a server-side reconciler; ADR-0002 specifies independent CI and versioned GHCR images pinned by digest, followed by separately controlled deployment. These approaches are not identical. PACT needs an agreed decision for UAT delivery and evidence of the selected commit and images. Do not copy TOG's privileged deployer or credentials to this project without a reviewed decision and project-specific verification. CI, release and deploy workflows in #6–#8 are not yet implemented.

Before switching the existing public upstream: establish free disk capacity; prepare UAT-only secrets without printing them; verify DNS and certificate coverage; start the isolated UAT from verified images and check frontend, backend health/version and local port 5613. Configure dev Basic Auth and WSS without exposing credentials. Test `nginx -t`, preserve the old configuration, switch only after local verification, then check HTTPS, both backends and existing sites. Record image identities, version, tests and rollback evidence. Do not remove the dev or UAT database volume as part of normal rollback.
