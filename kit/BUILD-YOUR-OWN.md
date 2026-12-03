# Build your own app with AI

This is the prompt that built Habit Tracker, turned into a template. Change the parts in **[brackets]**, keep the rest: the rules at the bottom are what made the app work on a phone, offline, with no account and no API key.

Paste it into an AI coding tool that can write files (for example ChatGPT's Codex, Claude Code or Cursor), or into a chat and save the files it gives you. Then check the result with [REVIEW-CHECKLIST.md](REVIEW-CHECKLIST.md) and put it online with [PUT-IT-ONLINE.md](PUT-IT-ONLINE.md).

---

```text
Build "[APP NAME]", [ONE SENTENCE: what it does and for whom] that installs on a phone like a real app (a Progressive Web App). Vanilla HTML, CSS and JavaScript only: no frameworks, no npm, no build step, no external network requests, no analytics, no accounts, no API keys. All data stays on the device.

What the app does:
- Main screen: [WHAT THE USER SEES AND TAPS EVERY DAY]
- Add / edit / delete [ITEMS]: [THE FIELDS EACH ITEM HAS]. Ask for confirmation before deleting.
- Detail screen: [THE NUMBERS OR CHARTS THAT MAKE IT USEFUL]
- First run: a short welcome screen with [2–3 EXAMPLES] the user can add with one tap, or skip.
- Settings: light / dark / system theme, export all data to a JSON file, import a JSON file (validate it and show a clear error if it is not a valid backup; never wipe existing data on a bad file).

Rules that matter:
- Dates are the user's LOCAL calendar days, not UTC. Midnight, time zones and daylight saving changes must not shift or double-count a day.
- Data is saved in localStorage with a schema version, survives reloads, and a corrupt saved value must not crash the app or be overwritten: keep it and let the user download it.
- Installable PWA: a web app manifest, a service worker that works offline after the first visit, opens instantly from the cache, refreshes the app in the background and shows an "Update available — Reload" notice when a new version is ready, app icons (192 and 512 px PNG, maskable, plus an apple-touch-icon), theme color, standalone display. Use RELATIVE paths everywhere so it works when hosted under a sub-path such as https://user.github.io/[repo-name]/.
- Mobile first, polished modern design that also looks good on desktop. Accessible: real buttons, labels, keyboard focus, good contrast.

Also write a README.md (what it is, how to install it on iPhone and Android, how to run it locally, privacy note) and a LICENSE (MIT).

Write all files in the current folder. Run your own checks (JavaScript must parse, manifest must be valid JSON, every file the service worker caches must exist) and fix anything that fails. Finish with a short summary of the files and features.
```

---

## Example: the three lines that turn it into a different app

| Bracket | Habit Tracker (built in the video) | Your idea, e.g. a reading log |
|---|---|---|
| [ONE SENTENCE] | a habit tracking app | a reading log for the books I'm reading |
| [MAIN SCREEN] | the list of habits with a big tap target to mark each one done for today | the books I'm reading with a button to log pages read today |
| [DETAIL SCREEN] | current streak, best streak, 30-day completion, a 12-week grid | pages per day, days to finish at this pace, a 12-week grid |

The reading log is only an example of how to fill the template; it was not built in the video.

The rules about corrupt data, updates and slow networks were added after the review found those exact problems. Keep them even if your app looks simple.
