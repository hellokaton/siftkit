# Releasing `siftkit`

## GitHub-only v0.3.0

The 0.3.0 tag runs a read-only Python verification job. The maintainer uploads the independently verified offline kit and checksums to GitHub after merging the tested PR. Keep the npm workspaces at their existing versions. The public 0.2.0 base is still available separately.

## Releases with npm packages

Other releases are automated via [`.github/workflows/release.yml`](../.github/workflows/release.yml). Pushing a semantic-version tag (`vX.Y.Z`) runs the full verification pipeline, creates a **GitHub Release** with attached tarballs and `SHA256SUMS.txt`, and publishes any unpublished version of `siftdom` / `sift-router` to npm with `--provenance`.

## Standard Release Flow

1. Bump the version across the root and published workspace manifests so all three match:
   - `package.json`
   - `packages/siftdom/package.json`
   - `packages/sift-router/package.json`
2. Update [`CHANGELOG.md`](../CHANGELOG.md) and merge the version bump PR to `main`.
3. Tag and push from `main`:
   ```sh
   git checkout main && git pull
   git tag -a v0.1.1 -m "siftkit v0.1.1"
   git push origin v0.1.1
   ```
4. GitHub Actions automatically:
   - Verifies that the tag matches all three `package.json` versions.
   - Runs `npm ci`, `npm run typecheck`, `npm run build`, `npm test`, `npm run check:python`, and the hygiene check.
   - Packs `siftdom-<version>.tgz`, `sift-router-<version>.tgz`, and `SHA256SUMS.txt`.
   - Creates a GitHub Release (`--generate-notes`; tags with `-` like `v0.2.0-rc.1` are marked prerelease and published under npm tag `next`).
   - Skips any package version already live on npm, and publishes new versions with `--provenance --access public`.

## One-Time npm Trusted Publishing Setup (Recommended)

Instead of storing a long-lived `NPM_TOKEN` secret in GitHub:

1. On `npmjs.com`, open package **Settings → Trusted Publisher** for both `siftdom` and `sift-router`.
2. Add GitHub Actions as the trusted publisher:
   - **Organization / user:** `hellokaton`
   - **Repository:** `siftkit`
   - **Workflow filename:** `release.yml`

*(Alternatively, add a granular `NPM_TOKEN` secret under GitHub repository **Settings → Secrets and variables → Actions**; the workflow supports both.)*
