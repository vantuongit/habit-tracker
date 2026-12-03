Code review of Habit Tracker (round 2) by Claude. Re-tested in real Chromium: all 4 fixes from round 1 work (unreadable data is kept, a new deploy now reaches the installed app, heading outline gone, habit list right under the progress card). 11 of 12 checks pass. Please fix this one in the current folder and keep everything else as it is.

BUG (confirmed by a test, caused by the round-1 fix): the network-first service worker waits for the network on every file. On a phone with a weak signal that is "connected" but very slow, the installed app shows nothing until every request finishes. I delayed every request by 8 seconds after the app was installed: the app took 16.4 seconds to open, even though every file was already in the cache. Airplane mode is fine; slow signal is the problem.

Fix: an installed app must open instantly from the cache and still pick up new deploys.
1. Serve cached files immediately, and refresh the cache from the network in the background (stale-while-revalidate). When nothing is cached yet, use the network.
2. When the background refresh finds a newer version, show a small "Update available — Reload" notice instead of switching files under the user. Reloading must load the new version.
3. Offline, the sub-path behaviour, and "a new deploy reaches the installed app" must keep working (it may now take one reload after the notice).

After the fix, re-run your own checks and summarize what changed.
