Build "Habit Tracker", a habit tracking app that installs on a phone like a real app (a Progressive Web App). Vanilla HTML, CSS and JavaScript only: no frameworks, no npm, no build step, no external network requests, no analytics, no accounts, no API keys. All data stays on the device.

What the app does:
- Today screen: the list of habits with a big tap target to mark each one done for today (tap again to undo). Show the current streak next to each habit and a row of the last 7 days that can also be tapped to fix a missed day.
- Add / edit / delete habits: name, an emoji, a color. Ask for confirmation before deleting.
- Habit detail screen: current streak, best streak, completion rate for the last 30 days, and a 12-week grid of days (like a contribution graph) showing done / not done.
- First run: a short welcome screen with 3 suggested habits the user can add with one tap, or skip.
- Small celebration animation when a streak reaches 7, 30 or 100 days. Respect prefers-reduced-motion.
- Settings: light / dark / system theme, export all data to a JSON file, import a JSON file (validate it and show a clear error if it is not a valid backup; never wipe existing data on a bad file).

Rules that matter:
- Dates are the user's LOCAL calendar days, not UTC. Midnight, time zones and daylight saving changes must not shift or double-count a day.
- Data is saved in localStorage with a schema version, survives reloads, and a corrupt saved value must not crash the app.
- Installable PWA: a web app manifest, a service worker that caches every file so the app works offline after the first visit, app icons (192 and 512 px PNG, maskable, plus an apple-touch-icon), theme color, standalone display. Use RELATIVE paths everywhere so it works when hosted under a sub-path such as https://user.github.io/habit-tracker/.
- Mobile first, polished modern design that also looks good on desktop. Accessible: real buttons, labels, keyboard focus, good contrast.

Also write:
- README.md for people who find the repo: what it is, a "Try it live" link placeholder {{LIVE_URL}}, how to install it on iPhone (Safari → Share → Add to Home Screen) and Android (Chrome → Install app), how to run it locally (a static server such as `python3 -m http.server`, and why opening the file directly does not enable offline mode), honest requirements, a privacy note (data never leaves the device), a "Watch it being built" link placeholder {{VIDEO_URL}}, and this credit line exactly: "Built on camera for Shipped Tonight: ChatGPT (Codex) wrote every line, Claude only reviewed and tested it."
- LICENSE (MIT, copyright "Shipped Tonight").
- No secrets, no personal emails, no absolute file paths in any file.

Write all files in the current folder. Run your own checks (JavaScript must parse, manifest must be valid JSON, every file the service worker caches must exist) and fix anything that fails. Finish with a short summary of the files and features.
