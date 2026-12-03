# Habit Tracker

Habit Tracker is a free, offline-capable app for building daily routines. Mark habits done, correct the last seven days, and see your current streak, best streak, 30-day completion rate, and 12-week history. Habits use your device’s local calendar dates.

[Try it live](https://vantuongit.github.io/habit-tracker/)

## Install on your phone

- **iPhone:** Open Habit Tracker in Safari, tap **Share** → **Add to Home Screen**, then tap **Add**.
- **Android:** Open Habit Tracker in Chrome, open the three-dot menu, and tap **Install app**. On some versions, choose **Add to Home screen** → **Install**.

Open the app online once so the service worker can download its files. After that, you can open and use it offline, including from your home screen.

## Run locally

From this folder, start a static server. Python 3 is one option.

```sh
python3 -m http.server
```

Open [http://localhost:8000/](http://localhost:8000/) in your browser. Opening `index.html` directly uses a `file:` URL, which does not allow service worker registration. Offline and PWA installation features require HTTPS on a hosted site, or a browser-trusted local address such as `localhost` for development. A plain HTTP address on your local network usually does not qualify on a phone.

Habit Tracker needs a modern browser with JavaScript and local storage enabled. Offline use also requires service worker support, and installation depends on your browser and operating system. The app uses plain HTML, CSS, and JavaScript and runs without dependencies or a build step.

## Privacy and backups

Habit Tracker makes no external requests and has no accounts or analytics. Your habit data and settings never leave the device unless you choose to share an exported backup. Data is stored in your browser or installed app. Clearing site data or removing the app can erase it, and a different browser or installation may have its own storage.

Use **Settings** → **Export data** to save a JSON backup. To restore it, choose **Import data** and confirm the replacement after the file passes validation.

## Build your own app with AI

The `kit/` folder turns this build into a recipe you can reuse:

- [kit/BUILD-YOUR-OWN.md](kit/BUILD-YOUR-OWN.md): the exact prompt as a fill-in template. Change the bracketed parts, keep the rules.
- [kit/REVIEW-CHECKLIST.md](kit/REVIEW-CHECKLIST.md): how to test the code an AI writes for you, including every bug found in this build.
- [kit/PUT-IT-ONLINE.md](kit/PUT-IT-ONLINE.md): three steps to host it free on GitHub Pages and install it on your phone.

## How it was built

- [docs/01-build-prompt.md](docs/01-build-prompt.md): the exact prompt given to ChatGPT (Codex).
- [docs/02-claude-review-round-1.md](docs/02-claude-review-round-1.md) and [docs/03-claude-review-round-2.md](docs/03-claude-review-round-2.md): Claude's bug reports, sent back to ChatGPT.
- [docs/build-timeline.txt](docs/build-timeline.txt): the timestamped build log.

[Watch it being built on Shipped Tonight](https://www.youtube.com/@shippedtonight)

Built on camera for Shipped Tonight: ChatGPT (Codex) wrote every line, Claude only reviewed and tested it.
