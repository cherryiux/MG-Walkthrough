# MG Tally

MG Cleaners' walkthrough counter is a static web app with no build step or package installation.

## App files

| File | Purpose |
| --- | --- |
| index.html | App entry page |
| app.js | Walkthrough UI, saved documents, sharing, and backup/restore |
| pricing.mjs | Currency calculations, saved-data migration, and document snapshots |
| styles.css | Responsive layout and printable estimate/invoice styling |
| manifest.webmanifest | Installed app name, colors, and icon settings |
| sw.js | Offline service worker and cached app files |
| icon.png | Home Screen app icon |

## Local preview

Open PowerShell in this folder and run:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000. Press Ctrl+C in PowerShell to stop the preview.

The service worker runs on HTTPS and on localhost / 127.0.0.1 for offline testing. Preview walkthroughs are separate from data saved on the live app. The loopback preview is available only on this computer.

## Estimates and invoices

- The compact workspace keeps the client name, cleaning price, frequency, and extras on the main screen. Use Details beside the client name for contact details and dates; expand Notes & invoice details when needed.
- On phones, the total, Estimate, and Invoice actions stay at the bottom. Tap Price details for the full breakdown and frequency comparison.
- Enter your main cleaning quote after inspecting the home's condition. Room counts record scope; they do not calculate a house price.
- One-time cleaning has no discount. Every 4 weeks takes 5% off the main cleaning, every 2 weeks takes 10%, and weekly takes 15%. Fridge, oven, windows, and all other extras stay at full price.
- Average inside-fridge cleaning starts at the owner-confirmed $60. Light and heavy prices start blank. Set reusable prices in Settings or enter a custom amount for each job.
- A blank price is unquoted; enter 0 explicitly for an included service. All active services need prices before an estimate or invoice can be created.
- Settings hold business contact details, payment instructions, optional cleaning starting prices, extra prices, and your own reusable service checklists. Defaults apply to new jobs; saved documents keep their original details.
- Create an estimate or invoice to save a snapshot in Saved. Estimates can be loaded into the draft to prepare an invoice. Invoice numbers are generated automatically, or you can provide a unique number in Invoice details.
- Documents can be printed / saved as PDF through the device's print dialog, shared as text, or downloaded as a standalone HTML document. Native sharing depends on browser support. Verify the print/share flow on the work iPhone before using it for a client.
- Client notes appear on documents. Private walkthrough notes stay out of client documents and walkthrough text exports.

## Data and backups

Client data, pricing settings, and saved documents stay in this browser's local storage. There is no cloud sync, account, analytics, or external app dependency. GitHub hosts the public app files; it does not receive the client records entered into the app. Local storage is not encrypted by the app. Use a device lock and do not share browser profiles containing client data.

The draft keeps the original mg-cleaners-walkthrough-v1 storage key, preserving existing client details, notes, windows, and custom counts. Settings and saved documents use mg-cleaners-office-v1.

Use Saved > Export backup before clearing browser data or changing devices. Restore backup replaces the current device's draft, settings, and saved documents after confirmation. Backups are unencrypted JSON files; store them privately. Browser storage failures are shown visibly and document saving stops rather than reporting false success.

## Verification

Run the calculation and migration checks with:

```powershell
node --test tests/pricing.test.mjs
```

For UI changes, also verify condition overrides, all frequencies, undo, reload persistence, estimate-to-invoice conversion, backup/restore, offline reload, mobile layout, and printed document layout.

## GitHub workflow

Repository: https://github.com/cherryiux/MG-Walkthrough

Live app: https://cherryiux.github.io/MG-Walkthrough/

This folder is its own Git repository. Local main tracks origin/main. GitHub Pages was verified deploying main during the initial setup. Use this MG Tally folder as the Codex project folder for app work.

1. Describe the change to Codex, for example: "Add a Doors counter and let me preview it."
2. Fetch the latest repository changes; check for local work before merging anything.
3. Make changes on a short-lived branch and preview them locally.
4. Check affected behavior, including counting, custom items, undo, reload persistence, and text export as relevant.
5. For app-file changes, increment the CACHE version in sw.js so installed copies can replace cached assets.
6. Commit the checked changes. When ready to publish, push and merge to the publishing branch using the repository's existing workflow.
7. Check the live site, then the installed app and offline behavior on the work phone.

Git sends changed files together. There is no need to upload HTML, JavaScript, and images one by one. Publishing depends on the repository's hosting configuration.

For GitHub Pages, retain the existing live URL and publishing folder where possible. Pages can publish automatically when changes reach its configured publishing branch: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

When publishing app-file changes, include index.html, app.js, pricing.mjs, styles.css, sw.js, manifest.webmanifest, and icon.png together. The v6 service worker caches all of these for offline use. Keep the version query strings in index.html, app.js, and sw.js aligned when releasing new code or styles so installed apps fetch the updated assets.
