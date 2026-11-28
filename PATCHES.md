# PaperWM fork patches

Upstream baseline `ad10b6f` on `upstream/develop`.
[Compare with the fork](https://github.com/paperwm/PaperWM/compare/ad10b6f9a650e842f00ba72673b3a223ef5aa1b6...crimist:master)

## Move windows across monitors

`35d190c` sends a tile to the neighboring monitor when a move shortcut hits
the workspace edge.

## Mouse wheel shortcuts

`87c92e4`, `732649f` add modifier + scroll bindings and let you edit them in
preferences. On Wayland, global capture uses GNOME's window-action modifier
(usually Super).

## Focus and resize guards

`8f68bed` skips empty monitor workspaces during directional focus and stops
resize retries when a window loses its workspace or leaves tiling. Related
teardown guards landed upstream in [PR #1191](https://github.com/paperwm/PaperWM/pull/1191).

## Fullscreen clipping

`c2917a9` refreshes the window clone and monitor clip on fullscreen changes
even when the frame size stays the same.

## Fullscreen with a relocated GNOME panel

`efe2fd8` uses the monitor that contains the GNOME panel when updating its
visibility. A focused scratch window on another monitor no longer hides the
panel when it goes fullscreen. The headless test covers the relocated panel
with fullscreen windows on both monitors.

## Scratch and tiling state on reload

`ce4ba77` keeps scratch windows in scratch across reloads and lets minimized
tiles rejoin tiling when restored.
[Upstream PR #1187](https://github.com/paperwm/PaperWM/pull/1187)

## Workspace switch animation

`ea94148`, `03c4528` add an Advanced toggle for PaperWM's vertical animation
on GNOME-initiated workspace switches.
[Upstream PR #1195](https://github.com/paperwm/PaperWM/pull/1195)

## Fork tooling

`a8d3963` adds the Mise tasks `sync`, `test`, and `test-shell`.
