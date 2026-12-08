# CT Coffee UAT preparation

**Status (2026-12-08): initial manual UAT is running.** Related: #24, #28 and ADR-0002. This is an interim deployment of locally available image IDs, not an independently verified CI release or GHCR digest deployment.

The intended topology uses `ct-coffee.prismatix.news` → `127.0.0.1:5613` for UAT and `dev-ct-coffee.prismatix.news` → `127.0.0.1:5607` for password-protected Vite development with WSS HMR. The UAT compose file has no build directives and requires image references and UAT-only credentials. Run it with an explicit unique project name such as `pact-uat` and a private env file outside the repository. Its database volume is distinct from dev. Verify that every image is a trusted immutable digest before starting; Compose variable substitution alone does not enforce this.

`compose.dev.yaml` switches the dev frontend to Vite. Its dependency volume and installation require disk space and registry access. Enable `VITE_DEV_EXTERNAL=true` only behind the protected dev proxy. The image and node_modules volume used for development are not a release artifact.

## Delivery decision still needed

TOG packages an image in a GitHub Actions artifact and uses a server-side reconciler; ADR-0002 specifies independent CI and versioned GHCR images pinned by digest, followed by separately controlled deployment. These approaches are not identical. PACT needs an agreed decision for UAT delivery and evidence of the selected commit and images. Do not copy TOG's privileged deployer or credentials to this project without a reviewed decision and project-specific verification. CI, release and deploy workflows in #6–#8 are not yet implemented.

Before switching the existing public upstream: establish free disk capacity; prepare UAT-only secrets without printing them; verify DNS and certificate coverage; start the isolated UAT from verified images and check frontend, backend health/version and local port 5613. Configure dev Basic Auth and WSS without exposing credentials. Test `nginx -t`, preserve the old configuration, switch only after local verification, then check HTTPS, both backends and existing sites. Record image identities, version, tests and rollback evidence. Do not remove the dev or UAT database volume as part of normal rollback.

## Initial manual deployment evidence (2026-12-08)

`ct-coffee.prismatix.news` was switched to isolated `ct-coffee-uat` on 5613 and `dev-ct-coffee.prismatix.news` to protected Vite on 5607. UAT uses a separate database volume and credentials; only frontend ports are published, both on loopback. The public UAT returned HTTPS 200 and `/api/system/info` 200 (backend `0.1.0-SNAPSHOT`). A Chromium smoke covered normal, machine fault, task, employee message, recovery observation, POS loss and reset. Dev returned 401 without and with invalid credentials; successful login and WSS/HMR require confirmation by the credential holder. TOG UAT returned 200 and TOG dev returned 401 after the facade reload.

The frontend image ID is `sha256:c7e59097bceb983949a9eff2897d68f76fb78bc5fe96f44d2d2eb696007a7340`; its asset names match a local build of frontend commit `41112dd63de12cd76f7595dfb3d16e58318b4fbe`, but the image has no embedded commit metadata. Backend image ID is `sha256:330492c540970b9b4bbcc22e1a7daec53479e24395c612c16ab8f9cc3d4bea21`; its source commit has not been independently established. These are local image IDs, not published registry digests. The manual deployment precedes the independent CI/release gate in ADR-0002 and is not a substitute for it; the durable pipeline decision remains #28.

This first UAT deployment has no previous UAT image. The previous facade upstream configuration is saved locally, but restoring its old upstream alone does not provide an independently verified rollback. Database migrations are not automatically reversed. Runtime Compose files and private UAT credentials are outside Git under `~/.config/ct-coffee-uat`; local evidence excludes secrets. Dev currently uses a local override under `~/.config/ct-coffee-dev` and existing host dependencies; it is not yet the reviewed Compose workflow in this PR. No automatic redeploy has been enabled.
