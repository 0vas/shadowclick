<p align="center"><img src="docs/assets/mark.svg" alt="ShadowClick ninja" width="88" height="88"></p>

# ShadowClick

**Download 0.8.6** &nbsp; [macOS · DMG](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-universal.dmg) &nbsp; | &nbsp; [Windows · EXE](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-windows-x64.exe) &nbsp; | &nbsp; [Linux · AppImage](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-linux-x86_64.AppImage)

[SHA-256 · GitHub Releases](https://github.com/0vas/shadowclick/releases/latest)

**One deck, up to 16 speakers.** Let each presenter advance the slides from their own computer. The host chooses a target, checks each guest and can pause everyone with one button.

**[Visual guide](https://0vas.github.io/shadowclick/docs/) · [Español](README.es.md) · [Desktop source](https://github.com/0vas/shadowclick/tree/codex/desktop)**

<p align="center">
  <img src="docs/assets/home-en.png" alt="Create or join a room in ShadowClick" width="30%">
  <img src="docs/assets/room-en.png" alt="The host checks Alex’s six digits" width="30%">
  <img src="docs/assets/dark-en.png" alt="Guest remote in dark mode with one click confirmed" width="30%">
</p>

_Real desktop screens from a practice room. Invitations, names, network addresses and verification numbers are examples. [How we capture them](https://github.com/0vas/shadowclick/blob/codex/desktop/scripts/guide-shots.cjs)._

ShadowClick sends clicks. Share the slide window through your video call so the audience can see it. Keep your remote and the guest list private.

## Quickstart

[Follow all six steps with screenshots →](https://0vas.github.io/shadowclick/docs/#quickstart)

1. **Install on two computers.** Choose the download for each computer and follow the [installation guide](https://0vas.github.io/shadowclick/docs/#install). Both people can choose **Continue** to rehearse without screen or accessibility permissions.
2. **Create a practice room.** The host selects **Create room → Tab → Practice**. Choose **Local network** on the same LAN or **Internet · Automatic** across networks. Press **Create room**.
3. **Invite a speaker.** Use **WhatsApp** or copy the full invitation. The guest opens it on their computer or pastes it into **Join a room → Room code**, enters a name and selects **Join**.
4. **Compare all six digits out loud.** If they match, the host selects the check mark next to that guest. Lock the room when everyone arrives. Press **Start presentation** and bring the slides to the front.
5. **Send a click.** Press the guest remote or the space bar. Check that the practice deck advances from **1 / 4** to **2 / 4**. Pause from the host remote to disable clicks.

| Platform | Where to get it | Notes |
| --- | --- | --- |
| macOS | [Verified DMG and SHA-256](https://github.com/0vas/shadowclick/releases/latest) | Apple Silicon and Intel. Share the download link to avoid messaging app restrictions on downloaded binaries. |
| Windows | [Windows installer](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-windows-x64.exe) | Run the x64 EXE. This preview is unsigned. |
| Linux | [Linux x86_64](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-linux-x86_64.AppImage) | Mark the AppImage executable and open it. External clicks require X11, libX11 and libXtst. On Wayland use Tab or join as a guest. |

## Pick the right target

| Choose | When to use it | What to check |
| --- | --- | --- |
| **Tab** | Practice, a direct HTTPS presentation or a paired Chrome/Edge tab | Keep the tab active. Clicks land in the center. Use App if the site ignores simulated clicks. |
| **App** | Brave, Keynote, PowerPoint or another window | Enter presentation mode first. Select its window and keep it in front. Leave the pointer where a manual click advances the slide. |
| **Screen** | A presentation that moves between windows on one display | Keep the pointer on that display. Pause before switching tasks or opening a dialog. |

On macOS, allow Screen Recording for local previews and Accessibility for external clicks. A full-screen window may appear under **Other Space**. Use the pin to keep the remote visible. [Target setup](https://0vas.github.io/shadowclick/docs/#targets) · [Troubleshooting](https://0vas.github.io/shadowclick/docs/#help)

## Make the remote yours

<p align="center">
  <img src="docs/assets/settings-en.png" alt="Settings for language and appearance" width="27%">
  <img src="docs/assets/remote-en.png" alt="Light guest remote" width="27%">
  <img src="docs/assets/dark-en.png" alt="Dark guest remote" width="27%">
</p>

- **Settings** opens from the gear on any screen. Follow the system or choose English or Spanish and a light or dark theme. Other locales fall back to English. Preferences stay on the device. The remote stays at 328 × 464 logical pixels.
- **WhatsApp** prepares the invitation for you to send. If the desktop handler fails, the app copies the link and opens WhatsApp Web. Paste it into a private conversation. Locking the room hides sharing controls.
- **Speaker count** opens access management. Revoke a speaker, pause or close the room. The emergency shortcut is **⌘ ⇧ X** on Mac or **Ctrl + Shift + X** on Windows and Linux.

## Architecture

![Up to 15 guest remotes send encrypted requests to the host, which checks each request and dispatches a local click](docs/assets/architecture-en.svg)

The Electron host runs the room server on its own computer. One host and up to 15 individually approved guests can share a room for up to two hours.

| Component | Responsibility |
| --- | --- |
| [React remote](https://github.com/0vas/shadowclick/tree/codex/desktop/src) | Target selection, speaker approval, session state and acknowledgements. Preview images stay on the host. |
| [Go relay](https://github.com/0vas/shadowclick/tree/codex/desktop/relay) | LAN signaling and TURN for WebRTC, or an inner TLS 1.3 channel over a temporary WebSocket tunnel for Internet rooms. |
| [Electron host](https://github.com/0vas/shadowclick/tree/codex/desktop/desktop) | Checks a single-use ticket, focus and target rules before dispatching a click. Guests cannot choose coordinates, type or move the pointer. |
| [Browser extension](https://github.com/0vas/shadowclick/tree/codex/desktop/extension) | Sends a center click to the explicitly paired active tab. |

Internet mode tries Cloudflare, then localhost.run during setup. Tunnel operators can see connection metadata. Free services may be unavailable. For a local session, paste the link directly into the app on the same network. Mobile QR rooms from older versions use a separate protocol.

**Treat the entire invitation like a password.** The fragment contains the room secret and certificate fingerprint. Verify each guest by voice. Close the room if a link leaks. A confirmed click means the host dispatched it. The presentation decides whether to advance. This preview has not undergone an independent security audit.

[Architecture and trust boundaries](https://0vas.github.io/shadowclick/docs/#architecture) · [Private invitations](https://0vas.github.io/shadowclick/docs/#share)

## Build from source

The default branch serves GitHub Pages. Use the desktop branch for development with Node.js 22.12+ and Go 1.26+.

```sh
git clone -b codex/desktop https://github.com/0vas/shadowclick.git
cd shadowclick
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npm start
```

Run `npm run test:e2e` in a graphical session with Chromium available and TCP 7443 free. Run `npm run build` followed by `node scripts/guide-shots.cjs` to refresh the guide images on macOS.

Version tags build all three installers. The release workflow signs and notarizes the Mac app, tests the installed copy and publishes all three downloads with their checksums. [Tests and release instructions in Spanish](https://github.com/0vas/shadowclick/blob/codex/desktop/DEVELOPMENT.md)
