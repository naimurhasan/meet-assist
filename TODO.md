# TODO

## Zoom and pan inside theater mode

Scroll to zoom, drag to pan, double-click to reset, applied as a CSS transform on the
theater player. Meet has no zoom for shared content, so the only way to read a presenter's
small text today is to ask them to zoom in.

Parked because browser zoom and OS screen zoom already cover part of this, so the gain over
what exists needs checking before the work.

Notes for whenever it gets built: the transform belongs on the theater `<video>`, so it
composes with source locking and Float without touching anything else. Keep the pan clamped
to the video's content box (`MACoords.fitRect` already computes it) so the picture cannot be
dragged off screen, and reset the transform whenever the source changes.

## Native desktop overlay

A transparent, click-through, always-on-top window so annotations land on the real desktop
instead of in a floating window. Needs a native helper app (Swift or Electron) — a Chrome
extension cannot draw outside the browser. Float is the in-browser approximation.

## Research

Primary-source research into real Meet complaints is being done separately; findings land
here before anything else is built.
