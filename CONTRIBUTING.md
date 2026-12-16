# Contributing to ShadowClick

We welcome English and Spanish contributions. Read the [code of conduct](CODE_OF_CONDUCT.md) before participating. For security issues, use [private reporting](SECURITY.md).

## Pick the right branch

Open code and documentation pull requests against [codex/desktop](https://github.com/0vas/shadowclick/tree/codex/desktop). The default branch, `codex/mando-web`, serves GitHub Pages, the invitation page and the legacy web remote. Edit the source guides in `docs/` on the desktop branch. Maintainers publish the generated guides separately.

## Reproduce a change

Use Node.js 22.12 or later, npm, Go 1.26 or later and a graphical session. From a fork, substitute your fork’s URL.

```sh
git clone -b codex/desktop https://github.com/0vas/shadowclick.git
cd shadowclick
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npx playwright install chromium
npm run test:e2e
```

Desktop tests use isolated profiles and a practice deck. Leave TCP port 7443 available. Packaging checks that need a signed Mac volume or ZIP can skip locally. For guide changes, also run `node scripts/docs-page.cjs` and inspect both exported HTML files.

## Submit a focused pull request

1. Describe the problem and add a regression test or list the visual acceptance criteria.
2. Keep the desktop remote usable at 328 × 464 and 292 × 54. Check both languages, both themes and keyboard navigation when the UI changes.
3. Include commands run and any skipped checks. Use synthetic examples and remove personal data, network addresses and invitations from images.
4. Keep installer files, signing material and local profiles out of Git. Maintainers handle version tags and publishing.

[Detailed setup and release checks in Spanish](https://github.com/0vas/shadowclick/blob/codex/desktop/DEVELOPMENT.md)
