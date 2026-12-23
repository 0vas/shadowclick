# Contributing to ShadowClick

We welcome English and Spanish contributions. Read the [code of conduct](CODE_OF_CONDUCT.md) before participating. For security issues, use [private reporting](SECURITY.md).

## Where to make changes

Use [main](https://github.com/0vas/shadowclick/tree/main) for the desktop app, web invitations and both guides. Edit the sources in `docs/` and `web/`. A push to `main` builds and deploys `web-dist/` through GitHub Pages. Generated files stay out of Git.

## Reproduce a change

Use Node.js 22.12 or later, npm, Go 1.26.12 or later and a graphical session. From a fork, substitute your fork’s URL.

```sh
git clone https://github.com/0vas/shadowclick.git
cd shadowclick
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npx playwright install chromium
npm run test:e2e
```

Desktop tests use isolated profiles and a practice deck. Leave TCP port 7443 available. Packaging checks that need a signed Mac volume or ZIP can skip locally. For guide changes, also run `npm run build:pages` and check `web-dist/join/`, `web-dist/docs/` and `web-dist/docs/es/`.

## Submit a focused pull request

1. Describe the problem and add a regression test or list the visual acceptance criteria.
2. Keep the desktop remote usable at 328 × 464 and 292 × 54. Check both languages, both themes and keyboard navigation when the UI changes.
3. Include commands run and any skipped checks. Use synthetic examples and remove personal data, network addresses and invitations from images.
4. Keep installer files, signing material and local profiles out of Git. Maintainers handle version tags and publishing.

[Detailed setup and release checks in Spanish](https://github.com/0vas/shadowclick/blob/main/DEVELOPMENT.md)
