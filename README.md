<img src="docs/icon.png" width="84" align="right" alt="Meet Assist icon">

# Meet Assist

**Google Meet, with the parts that are missing.** Fullscreen a shared screen properly, keep
it on top of other apps, control incoming audio, save the chat, grab screenshots, record
locally.

No server · no account · no sign-in · nothing leaves your machine

<img src="docs/menu.svg" width="560" alt="The Meet Assist menu, opened from one icon in Google Meet's bottom bar">

Everything sits behind **one icon in Meet's own bottom bar**. The toolbar popup carries the
same menu for when you are not looking at the call.

---

## Features

| | | |
|:--|:--|:--|
| <img src="docs/icons/theater.svg" width="52" alt=""> | **Theater mode** <br> `Alt+F` | Fullscreen a shared screen with **no sidebar, no tiles, no chrome**. Meet offers no way to do this. |
| <img src="docs/icons/picker.svg" width="52" alt=""> | **Source picker** <br> `Alt+G`, `1`–`9` | Live thumbnails of every stream, labelled **screen / camera**. Click to **lock** it so Meet cannot swap it away. |
| <img src="docs/icons/float.svg" width="52" alt=""> | **Float** <br> `Alt+P` | Keep the share **on top of every other app** while you work. Annotations others draw show up here too. |
| <img src="docs/icons/volume.svg" width="52" alt=""> | **Volume control (Beta)** <br> `Alt+V` | Experimental master control for all sound in the Meet tab, 0–300%. **Per-participant volume is not implemented yet.** |
| <img src="docs/icons/capture.svg" width="52" alt=""> | **Screenshot** <br> `Alt+S` | Saves the current frame at **full native resolution**. No more photographing your own screen. |
| <img src="docs/icons/chat.svg" width="52" alt=""> | **Save the chat** <br> `Alt+C` | Free accounts lose chat when the call ends. Exports **Markdown or JSON**, with authors and times. |
| <img src="docs/icons/record.svg" width="52" alt=""> | **Record locally** <br> `Alt+R` | **Asks what to record** — one stream, or everything in the tab — then writes a WebM with audio. |

---

## Install

```sh
./scripts/build.sh
```

| Browser | How |
|:--|:--|
| **Chrome / Edge / Brave** | `chrome://extensions` → Developer mode → **Load unpacked** → `dist/chrome` |
| **Firefox** | `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `dist/firefox/manifest.json` |
| **Safari** | `xcrun safari-web-extension-converter dist/safari --macos-only`, then run the Xcode project and enable it in Safari → Settings → Extensions |

Safari needs Xcode and, for a build that survives a restart, an Apple developer signing
identity. Firefox temporary add-ons are removed when the browser closes; package
`dist/firefox` through AMO for a permanent install.

---

## Shortcuts

| | | | |
|:--|:--|:--|:--|
| `Alt+F` theater | `Alt+G` sources | `Alt+P` float | `Alt+V` volume |
| `Alt+S` screenshot | `Alt+C` chat | `Alt+R` record | `Esc` leave theater |

Shortcuts match on physical keys, so macOS Option combinations work despite emitting
typographic characters.

---

## How it works

A `MediaStream` is **not owned** by the element showing it. Any number of `<video>` elements
can attach to the same stream, each an independent sink on the same decoded frames.

```
Meet's <video>  ──┐
                  ├─ same MediaStream ──▶  our fullscreen player
                  └─ same MediaStream ──▶  floating window
```

So theater mode and Float **re-display** rather than copy: no re-encoding, no extra
bandwidth, no quality loss. Meet's interface is never hidden or restyled — it is simply
covered — so there is no CSS fight to lose when Meet changes.

Chrome's master audio control captures the active Meet tab after you start it from the
extension popup. The captured tab audio is routed through an offscreen Web Audio gain node
and back to the speakers. This controls all audio in that tab together; it does not separate
speakers. The audio stays on your device.

### Help wanted: per-participant volume

Per-participant volume is the intended feature, but Meet's current playback path has not yet
been reliably isolated by participant. If you can help identify a stable way to map each
remote audio track to its playback output without disrupting the call, please open an issue
or pull request with the Chrome version, a two-person test result, and any relevant console
or WebRTC diagnostics. Do not include call recordings or private participant information.

That script must be in place before Meet starts the call, which is why a **page reload** is
needed after installing or updating.

Nothing depends on Meet's class names, which are obfuscated and churn constantly. The
Meet-specific parts are deliberately soft and fail gracefully:

| Guess | When it fails |
|:--|:--|
| Which stream is the share | Pick it yourself from the thumbnails |
| Who a stream belongs to | Row reads "Speaker 1"; the moving level meter identifies them |
| Where the bottom bar is | A round icon appears above the bottom-right corner |

The in-call button copies the **computed** style of Meet's emoji button rather than cloning
the element — cloning carried Meet's framework attributes, and stripping those stripped the
CSS that made it visible. A watcher reinserts it every three seconds, because Meet rebuilds
its bar mid-call.

---

## Recording, honestly

**Meet tells everyone when the host records. This does not.** Recording people without their
knowledge is illegal in many places and a breach of trust everywhere, so the first use asks
you to confirm you have permission. That is a prompt, not a safeguard.

---

## Known limits

- Chat capture only sees messages that arrive **while you are in the call**. Anything sent
  before you joined never reached your browser.
- The source meters need the page reloaded before the call connects, because the track tap
  installs at page load. The master tab control can start during a call.
- No mobile, and nothing works in client-side-encrypted meetings.
- Annotation is **not** included — Meet has it built in. See [TODO.md](TODO.md).

---

## Layout

```
extension/src/shared/    browser API shim, deep DOM query, coordinates, diagnostics
extension/src/content/   identity · sources · picker · chooser · theater · float
                         audio · mixer · capture · chat · record · control bar · menu
scripts/build.sh         builds dist/{chrome,firefox,safari} + zips
docs/                    icons and illustrations
```
