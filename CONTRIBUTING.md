# Contribution Policy

EasyPIVA is a public repository under the MIT license, but the codebase is maintained with a maintainers-only workflow.

## Policy scope

- External pull requests are not part of the official maintenance process.
- Issues are welcome for reproducible bugs, accessibility or privacy problems, and fiscal assumptions backed by verifiable primary sources.
- Issues and discussions are not channels for tax advice, personalized assistance, or operational support.
- Forks and code reuse remain allowed within the limits of the MIT license.

## Reports

- For vulnerabilities or privacy issues, see [`SECURITY.md`](SECURITY.md).
- For operational contacts unrelated to security, write to `michael@mikesoft.it`.
- Public issues must use the templates in `.github/ISSUE_TEMPLATE/` and include reproducible steps or primary sources.
- Pull requests must use `.github/PULL_REQUEST_TEMPLATE.md` and report the verification commands run.

## Internal maintainer workflow

- Keep changes small, focused, and consistent with the actual behavior of the code.
- Run `npm run ci` before opening an internal review or creating a final commit.
- For changes to the quote builder, navigation, or mobile rendering, also verify the Playwright tests in `tests/e2e/`.
- For dependency or lockfile changes, check the `Dependency Review` workflow result on PRs.
- GitHub automation is part of the maintenance contract: when you change scripts or tests, also update `.github/workflows/ci.yml`, `README.md`, and `AGENTS.md`.
- When you change fiscal logic or regulatory thresholds, also update `docs/ADRs/0001-fiscal-assumptions.md` and related public copy.
- When you change client-side persistence or privacy behavior, update `docs/privacy-and-storage.md`, `docs/architecture.md`, and `src/pages/Sources.tsx` together.

## Package manager and environment

- Use `npm` as the repository package manager.
- For consistency with CI, work with Node.js 24 LTS and npm 11; `.nvmrc` and `package.json` are the sources of truth.
- Install dependencies with `npm ci` when reproducing CI.
- If Playwright reports missing browsers after an update, run `npx playwright install chromium` locally; CI installs Chromium automatically.
