# Put your app online in 3 steps (GitHub Pages)

GitHub Pages hosts a static site like this one for free from a public repository. You need a GitHub account; nothing else.

## 1. Create a repository and upload the files
- On github.com, click **New repository**, give it a short name (it becomes part of the address), choose **Public**, and create it.
- Click **uploading an existing file** (or **Add file → Upload files**) and drag in every file of your app: `index.html`, the `.js` and `.css` files, `manifest.webmanifest`, `sw.js`, the `icons/` folder, `README.md`, `LICENSE`. Click **Commit changes**.

## 2. Turn on Pages
- In the repository, open **Settings → Pages**.
- Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
- After a minute or two the page shows your address: `https://<your-user-name>.github.io/<repo-name>/`.

## 3. Open it on your phone and install it
- **iPhone:** open the address in Safari → **Share** → **Add to Home Screen**.
- **Android:** open it in Chrome → three-dot menu → **Install app** (or **Add to Home screen**).
- Open it once while online; after that it works offline from the home screen.

Updating later: upload the changed files again (step 1). With the service worker rules from the template, the installed app downloads the new version in the background and shows "Update available — Reload".
