# Research brief: unmet Google Meet pain points for a Chrome extension

You are researching real, documented user frustrations with Google Meet to decide what a
Chrome extension should build next. I need primary sources — actual users complaining in
their own words — not listicles, SEO roundups or vendor blogs. Today is November 2026.

## What I already have

A working MV3 extension that does three things:

1. **Theater mode** — grabs the shared screen's MediaStream off the page and plays it in a
   bare fullscreen player, so Meet's sidebar and participant tiles do not cover it.
2. **Float** — picture-in-picture of any stream, always on top of other applications.
3. **Volume per person** — each incoming audio track routed through a Web Audio gain node,
   with a slider and level meter per participant.

Plus frame capture (copy the current shared frame as PNG).

## Hard constraints — anything you propose must respect these

The extension is a content script running in the Meet page. It can:

- read and re-display any `MediaStream` already attached to a `<video>` or `<audio>` element
- read and modify the Meet DOM, inject UI, click Meet's own buttons programmatically
- process audio through Web Audio, capture frames to canvas
- store data locally, call external APIs, open windows, use picture-in-picture
- wrap page JavaScript APIs (e.g. `getDisplayMedia`) by injecting into the page's main world

It CANNOT:

- access video or audio of participants beyond what the page already receives
- inject anything into the outgoing media stream of *another* person's machine
- draw anywhere outside the browser (no desktop overlay — that needs a native app)
- use the Google Meet Add-ons SDK for any of this (that SDK only gives an iframe in the
  side panel or main stage, with no media access)
- work on mobile, or in client-side-encrypted meetings

## Exclude from your findings

Do not propose anything that is already solved. Specifically:

- features Google has shipped — annotations on shared screens, mute-all and audio locks,
  push-to-talk, multi-pin, reactions, live captions, auto-framing, noise cancellation.
  Check whether each is also available on FREE personal `@gmail.com` accounts, because
  several are Workspace-paid, and a paid-only feature is still an opportunity for free users.
- features well covered by existing extensions: Google Meet Enhancement Suite (auto-join,
  auto-mute, push-to-talk, quick-leave, ~40 tweaks), Meet Attendance / Attendance for Google
  Meet, Grid View for Google Meet, and the AI transcript/notetaker category (Tactiq,
  Fireflies, Otter, MeetGeek). For each, state whether it is actively maintained in 2026 —
  an abandoned extension with many users is an opportunity, not a blocker.

## Where to look, in priority order

1. Reddit: r/gsuite, r/googleworkspace, r/google, r/Teachers, r/sysadmin, r/webdev, and
   general searches for "google meet" with words like annoying, hate, why can't, wish,
   workaround, alternative. Search Reddit directly rather than via a search engine.
2. Google Meet Help Community and the Google Workspace Feature Ideas board — look at
   vote counts and "me too" replies.
3. Chrome Web Store reviews of the Meet extensions listed above, especially 1–3 star
   reviews and feature requests in reviews. These are users describing exactly what is
   missing from something they already chose to install.
4. X/Twitter, Hacker News, Product Hunt comments, Quora, and teacher/IT forums.

## For every problem you find, report

- **The problem**, in one sentence, in user language
- **Evidence**: 2+ direct quotes with URLs and dates. Mark anything older than 2024 as
  possibly stale and check whether Meet has since fixed it.
- **How often it appears** and **who is affected** (teachers, support agents, remote teams,
  people with hearing difficulty, low-bandwidth users, etc.)
- **What people do today** — the workaround, and why it is bad
- **Existing solutions** and precisely why they fall short
- **Feasibility** against the constraints above: how it would be implemented in a content
  script, and what the likely failure mode is
- **Paid vs free**: is this only a problem for free accounts?

## Output

A table of 10–15 candidates ranked by (frequency of complaint × severity) ÷ implementation
difficulty, followed by a short recommendation of the top 3 and an explicit list of ideas
you considered and rejected, with the reason for each rejection.

Be skeptical and concrete. If you cannot find primary-source evidence for a problem, say so
rather than inferring it — an invented pain point costs more than a missing one. Where
sources conflict, show both and say which is more recent.
