# Checklist: review the code AI writes for you

AI-written apps usually look finished on the first try. The problems hide in edge cases you don't hit in a 30-second demo. Run through this list before you trust it with real data. Every item marked ★ is a problem the review actually found in the Habit Tracker build.

## Data
- [ ] Add something, reload the page: is it still there?
- [ ] ★ Break the saved data on purpose (DevTools → Application → Local Storage, cut the value in half), reload, then tap anything. Is your old data still recoverable, or did the next save wipe it?
- [ ] Import a wrong file (an empty file, a random JSON). Do you get a clear error, and is your current data untouched?
- [ ] Export, delete everything, import the export: is everything back?

## Dates and time
- [ ] Mark something done just before midnight, then check just after (change your computer clock, or use DevTools → Sensors → time zone): does the new day start empty, and does the streak carry over?
- [ ] Switch to a time zone far from yours (UTC+7, UTC−8): is "today" still today?
- [ ] Days around a daylight saving change: no missing or doubled day?

## Installed app (PWA)
- [ ] Open it once, turn on airplane mode, open it again: does it work offline?
- [ ] Host it under a sub-path (like `user.github.io/my-app/`): do icons, styles and offline mode still work?
- [ ] ★ Change a file on the server and reopen the installed app: does the update show up, or is it stuck on the old version forever?
- [ ] ★ Slow network, not airplane mode (DevTools → Network → Slow 3G, or a weak signal): does the installed app still open right away, or does it wait for every file?

## Looks and access
- [ ] Phone size (390 px wide) and desktop: is the main list visible without scrolling past onboarding?
- [ ] Dark mode: is every text readable?
- [ ] Use only the keyboard (Tab, Enter, Esc): can you do everything, and is it clear where you are?

## Honesty
- [ ] Does the README promise only what the app really does (no account, no API key, data on device)?
- [ ] No API keys, emails or personal file paths anywhere in the files you publish.

If something fails, paste the exact steps and what you saw back to the AI: "I did X, expected Y, got Z." That is how every bug in the video got fixed.
