<p align="center">
  <img src="docs/assets/banner.png" width="100%" alt="ShadowClick · macOS, Windows, Linux">
</p>

<p align="center">
  <a href="https://github.com/0vas/shadowclick/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/0vas/shadowclick?style=flat-square&color=6928d9&labelColor=26183c"></a>
  <a href="https://github.com/0vas/shadowclick/actions?query=branch%3Amain"><img alt="Desktop CI" src="https://github.com/0vas/shadowclick/actions/workflows/desktop.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/0vas/shadowclick/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/0vas/shadowclick/total?style=flat-square&color=7952cc&labelColor=26183c"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-c4a2ff?style=flat-square&labelColor=26183c"></a>
</p>

<h2 align="center">One slide deck. A remote for every speaker.</h2>

<p align="center">
  ShadowClick is a free, open-source presentation remote. Up to 15 guests can scan a QR code and advance slides from their browser.<br>
  Share the slides in your video call. ShadowClick handles the clicks.
</p>

<p align="center">
  <a href="https://shadowclick.0vas.com/docs/#quickstart"><b>Visual quickstart</b></a> &nbsp; · &nbsp;
  <a href="https://shadowclick.0vas.com/demo/?lang=en">Try the demo</a> &nbsp; · &nbsp;
  <a href="https://shadowclick.0vas.com/docs/#architecture">Architecture</a> &nbsp; · &nbsp;
  <a href="https://github.com/0vas/shadowclick/tree/main">Source code</a> &nbsp; · &nbsp;
  <a href="README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://github.com/0vas/shadowclick/releases/download/v1.0.7/ShadowClick-1.0.7-universal.dmg"><img src="docs/assets/macos.svg" alt="Download for macOS · DMG · Apple Silicon + Intel" width="226"></a>
  <a href="https://github.com/0vas/shadowclick/releases/download/v1.0.7/ShadowClick-1.0.7-windows-x64.exe"><img src="docs/assets/windows.svg" alt="Download for Windows · EXE · x64" width="226"></a>
  <a href="https://github.com/0vas/shadowclick/releases/download/v1.0.7/ShadowClick-1.0.7-linux-x86_64.AppImage"><img src="docs/assets/linux.svg" alt="Download for Linux · AppImage · x86_64" width="226"></a>
</p>

<p align="center">
  The macOS DMG is signed and notarized. Windows and Linux packages are unsigned.<br>
  <a href="https://shadowclick.0vas.com/docs/#install">Installation guide</a> &nbsp; · &nbsp;
  <a href="https://github.com/0vas/shadowclick/releases/tag/v1.0.7">v1.0.7 · SHA-256</a> &nbsp; · &nbsp;
  <a href="https://shadowclick.0vas.com/docs/#help">Troubleshooting</a>
</p>

### Updating ShadowClick

Using 1.0.2 or earlier? Quit ShadowClick and install 1.0.7 once to enable full desktop updates.

On 1.0.3 or later, leave your room and open **Settings → Check for updates** on the home screen. Select **Update & restart**. ShadowClick downloads and verifies the package for your system, closes and reopens. You can cancel during the download.

## Your first room

<p align="center">
  <img src="docs/assets/create-en.png" width="30%" alt="Create an Internet room">
  &nbsp;
  <img src="docs/assets/invite-en.png" width="30%" alt="Tap the shuriken to reveal the QR code">
  &nbsp;
  <img src="docs/assets/dark-en.png" width="30%" alt="Send a click">
</p>

1. **Create the room.** Choose **Internet · Automatic** if you are on different networks. **Add password** is off by default. Turn it on to set a password of at least 4 characters.
2. **Invite your co-presenters.** In Internet rooms, tap the shuriken to reveal the QR code. Tap the code to hide it. Use **Share** for WhatsApp or email. If you set a password, send it separately. In an Internet room, guests open the link, enter a name and tap **Join in browser**.
3. **Check who joined.** Select the speaker count to review requests. Compare each guest’s six digits by voice, then admit that person. Choose the slide window under **Choose target → App** or a display under **Full screen**.
4. **Start presenting.** Select **Share → Start presentation**. Bring the slides to the front and leave the pointer where a click advances them. Guests can press **Send click** or <kbd>Space</kbd>.

> **Switching decks?** Select **Change target**. Clicks pause while you choose another window. Select **Share → Resume** to keep going with the same link, speakers and count.

### Join without installing

The host uses the desktop app. Guests can open an Internet invitation in a browser, even on mobile data. If a chat app blocks the connection, open the original invitation in Safari or Chrome. For a local network room, everyone uses the desktop app.

On the web remote, drag left anywhere on the “Slide back” bar. Lift your finger when “Release” appears or slide back to the starting point to cancel. With a mouse, click “Go back”. Choose either control in Settings → Go back. In desktop version 1.0.7, drag the arrow or install UI 1.0.9 from Settings → Check for updates to choose your control. Waiting speakers are highlighted in amber on the host remote. This requires a host on 1.0.6 or later. It sends Left Arrow to the active target without increasing the click count. Hosts see the last sender next to the counter and individual totals under **Manage speakers**.

<p align="center"><img src="docs/assets/browser-en.png" width="240" alt="Internet invitation on a phone with Join in browser"></p>

### Keep the remote out of the way

Use the arrows next to the pin to shrink the remote to a single line. Drag the dots to move it and pin it above other windows.

<p align="center"><img src="docs/assets/compact-en.png" width="292" alt="Compact remote"></p>

<details>
<summary><b>Language, theme and host controls</b></summary>

<p align="center">
  <img src="docs/assets/settings-en.png" width="29%" alt="Language, theme and click effect">
  <img src="docs/assets/target-en.png" width="29%" alt="Window picker">
  <img src="docs/assets/host-en.png" width="29%" alt="Host remote">
</p>

- Open the gear in the expanded remote. **Language** and **Theme** follow the system by default. Choose English or Spanish and light or dark at any time. Preferences stay on the device.
- Occasionally a shuriken or kunai appears behind the button when you click. Under **Click effect**, pick one weapon or choose **Pulse only**. Compact mode shows only the pulse.
- On the home screen, click the ninja five times to see its slow-motion attack.
- Use **Pause** before switching tasks. Open the speaker count to revoke access. To stop the session, press <kbd>⌘ ⇧ X</kbd> on Mac or <kbd>Ctrl + Shift + X</kbd> on Windows and Linux.
- On macOS the host needs Screen Recording and Accessibility. Use X11, libX11 and libXtst to host on Linux. Wayland users can join as guests.

</details>

## How a click reaches the slides

![Encrypted click from guest to host](docs/assets/architecture-en.svg)

The host runs a **Go** server on their computer. In a browser, the **React** remote loads the Go client as WebAssembly when you join. It checks the certificate fingerprint in your invitation before sending your name. Both desktop and browser guests send click requests. **Electron** checks admission, the selected target and focus before dispatching it locally. The counter confirms dispatch. Whether the slide advances depends on the presentation. Guests cannot move the pointer, choose coordinates or type.

| Connection | Use it when | Route |
| --- | --- | --- |
| **Internet · Automatic** | Speakers are on different networks | TLS 1.3 inside a temporary tunnel through Cloudflare or localhost.run. No router setup. |
| **Local network** | Everyone can reach the host directly | Encrypted WebRTC with signaling and TURN on the host. Paste the invitation directly into the app. |

Keep the full link private. The fragment contains the room secret and certificate fingerprint. Tunnel providers can observe connection metadata and availability can vary. The optional password adds a one-time challenge before admission. The project has not undergone an independent security audit.

[Explore both routes](https://shadowclick.0vas.com/docs/#architecture) · [Room passwords](https://shadowclick.0vas.com/docs/#password) · [Choose a target](https://shadowclick.0vas.com/docs/#targets)

<details>
<summary><b>Build and test from source</b></summary>

The desktop app, invitation page and guides live together on `main`. For the desktop app, use Node.js 22.12+, Go 1.26.12+ and a graphical session.

```sh
git clone https://github.com/0vas/shadowclick.git
cd shadowclick
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npm start
```

GitHub Actions tests the installers on all three platforms. Two separate runners verify Internet delivery from Windows to Linux, including a second click after switching windows.

[GitHub Actions](https://github.com/0vas/shadowclick/actions?query=branch%3Amain) · [Development guide (Spanish)](https://github.com/0vas/shadowclick/blob/main/DEVELOPMENT.md)

</details>

## Community

[Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Privacy](PRIVACY.md) · [MIT license](LICENSE)

Report a [bug](https://github.com/0vas/shadowclick/issues/new/choose) or [disclose a vulnerability privately](https://github.com/0vas/shadowclick/security/advisories/new). Third-party components retain their own licenses.
