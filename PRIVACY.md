# Privacy and data flow

This document covers the ShadowClick desktop app, browser remote and public guide. It describes what happens when you create a room, join one or follow an invitation.

| Activity | What happens |
| --- | --- |
| Choosing a target | The host sees local window or display previews. Guests can request a click or a fixed Left Arrow press. The app does not stream the host’s screen, microphone or pointer position. Share slides separately through your meeting app. |
| Joining | The host sees the guest’s chosen name and a verification number. Room state includes admissions, pause state click counts and the name of the last confirmed click sender. A guest cannot choose the host’s click coordinates. |
| Room invitations | The URL fragment contains sensitive connection material. Browsers keep fragments out of HTTP requests, but anyone with the complete link can read it. A local invitation can include a private network address. The optional password travels separately. |
| Browser guests | Opening an invitation loads the remote from GitHub Pages and removes the fragment from the address bar. The desktop host generates the QR locally. Joining loads the WebAssembly client from Pages and connects to the host through the tunnel. Keep the original link to rejoin. |
| Internet rooms | The host starts a temporary tunnel through Cloudflare or localhost.run. The apps use an encrypted channel inside the tunnel. Providers can observe connection metadata such as IP addresses, timing and traffic volume. |
| Local rooms | The selected address routes the session through the host’s local server. Paste the link into the desktop app to avoid opening the public invitation page. |
| Update checks | Selecting Check for updates contacts GitHub Releases and downloads signed release metadata and interface files when available. Update & restart downloads the platform package from GitHub and checks its digest against the signed metadata. GitHub receives normal connection metadata. No invitation, room data or user files are sent. |
| Preferences | The app stores language, theme and click effect on the device. The guide stores its theme separately in the browser. Choose System to follow device settings. |
| Sharing and browsing | Opening the guide or invitation page contacts GitHub Pages. Using WhatsApp hands the invitation to WhatsApp or copies it to the clipboard for pasting into WhatsApp Web. Email opens a draft in the default mail app with the invitation and no recipient. The password is never included. Chat history, saved drafts and clipboard managers can retain the link. |

Closing a room stops the session. It cannot erase copies of invitations in messages, browser history, screenshots or clipboard history. Only share the presentation window in a meeting and close the room if its link becomes public.

For details about external services, see [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), [Cloudflare](https://www.cloudflare.com/privacypolicy/), [localhost.run](https://localhost.run/) and [WhatsApp](https://www.whatsapp.com/legal/privacy-policy). [Report a privacy or security issue privately](SECURITY.md).
