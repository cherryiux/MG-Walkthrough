# MG Cleaners

MG Cleaners' walkthrough counter is a static web app with no build step or package installation.

## App files

| File | Purpose |
| --- | --- |
| index.html | App entry page |
| app.js | Walkthrough UI, saved documents, sharing, and backup/restore |
| pricing.mjs | Currency calculations, saved-data migration, and document snapshots |
| clients.mjs | Client agreements, local search, and office-data migration |
| catalog.mjs | Extra presets, starter checklists, and dated local price references |
| estimator.mjs | Editable local room-pricing model and automatic base calculation |
| quote-tools.js / window-services.mjs | Priced room controls and the consolidated window tally with bulk service counts |
| workspace-ui.js | Right-side menu, sectional settings, extras ordering, and client information |
| checklist-editor.js / service-checklists.mjs | Editable checklists and the supplied MG Cleaners PDF defaults |
| pdf-export.js / customer-documents.mjs | Local PDF generation, PDF sharing, print views, and customer documents with one total |
| estimate-drafts.mjs / estimate-draft-ui.js | Named unfinished estimates and save/resume controls |
| service-options.js / room-options.mjs | Room shortcuts, reusable price choices, and custom-room editing |
| legacy-beds.mjs | Active-draft conversion of old bed counters into visible extras |
| assets/hummingbird.svg | Owner-supplied hummingbird logo in app dark green |
| vendor/ | Pinned local PDF library, fonts, and licenses |
| features.js | Client book, included-service sheets, and local-price comparison UI |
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

## Navigation

The side menu contains Save estimate draft, New walkthrough, Clients, Saved, Local prices, What’s included?, and Settings. Settings opens a full-page view with sections for Pricing, Services, and Client documents. Use All settings in the header to return to the categories, or Walkthrough to return to your draft. Pricing method selection lives in Settings. The walkthrough shows the inputs needed for its selected method.

## Service categories

Choose Residential, Commercial, or Rental turnover above the room counters. Confirm a category change on a priced walkthrough to start a separate scope for that client. Undo brings the earlier walkthrough back. Saved drafts, client terms, and issued documents carry their service type.

Commercial uses office areas and office extras. Its editable starting rate is $0.08 per cleanable square foot per visit. Turnover starts with its own room formula and prices one guest changeover at a time. The host supplies clean linens. Washing and drying are outside the turnover scope. Both services use the existing condition factors. Commercial schedules include a single visit, every two or four weeks, and one to seven visits a week. Recurring estimates show the visit price and an average monthly total based on 52 weeks per year. Invoices bill the visit. Commercial discounts start at zero and can be configured in Cleaning types & recurring visits.

Use Settings → Commercial & turnover prices for your own rates and minimums. Use Service checklists to edit reusable scope or What's included? to share the current checklist as a PDF. Compare dated provider examples with Menu → Local prices. Each quote captures the rates in effect when it starts.

## Estimates and invoices

- Pricing method & minimum sets the default for new walkthroughs. Hourly pricing uses hours on site × number of cleaners × the service rate. Square-foot pricing uses the area being cleaned × the service rate. Rates start blank. Professional mode shows square footage with any pricing method.
- Living and Dining have separate counters and room weights. The starter home keeps one Living room and zero Dining rooms so its starting total remains $260. Older combined counts remain a single room charge and retain their original description in saved documents.
- Cleaning types & recurring visits controls service availability, recurring eligibility and the 4-week, 2-week and weekly discount percentages by service. The initial percentages stay at 5%, 10% and 15%. Extras stay outside the recurring discount. General and service minimums start blank. Minimums protect the final visit total after discounts, extras and rounding.
- Each walkthrough keeps a copy of its pricing rules. Defaults apply to new walkthroughs. To update the open walkthrough, use the checkbox in Menu → Settings → Pricing method & minimum before saving.
- Organize extras lets you set default prices, show or hide presets on the walkthrough, create, edit or remove custom presets, and move presets up or down. Window prices controls the individual window services and rates. Existing selections keep their names and rates. Fridge, oven, and dishes use Light, Average, and Heavy prices. An earlier single oven rate or custom Dishes preset price becomes Average. Blank rates can be quoted on the walkthrough.
- Open Settings → Client documents → What your client sees. Under **Estimates**, choose price display, checklist inclusion, and prechecked suggestions in Default optional extras. Bed making is off by default. When optional extras are enabled, review suggestions before creating an estimate. MG Cleaners accepts backups from MG Est and MG Tally.
- Under **Invoices**, choose what appears on new invoices. **Cleaning type and price** is the default and omits rooms, extras, checklists and client requests. **Cleaning details and price** includes that scope. Both show billing details and the amount due. Each of the Estimates and Invoices sections has its own Show payment instructions checkbox. Estimates default to hidden, invoices to shown. Saved documents retain the display settings used when they were issued.
- In Business information, add your Venmo and Cash App handles and list other payment methods in Default payment instructions. Invoices put the methods together with slashes and show handles next to their services. Additional payment terms can follow on another line.


- The compact workspace keeps the client name, cleaning price, frequency, and extras on the main screen. Use Details beside the client name for contact details and dates; expand Notes & invoice details when needed.
- On phones, the total, Estimate, and Invoice actions stay at the bottom. Tap the amount to enter an exact visit total. Main cleaning is recalculated using the current extras, discount, and minimum. If rounding would change the amount, the visit switches to exact rounding. Tap Price details for the breakdown and frequency comparison.
- Type a client name to search local profiles, or open Menu → Clients to search by name, phone, or address and view a client information page. Details > Save client profile stores the current price, frequency, extras, scope, and notes. Loading a client restores agreed terms and clears visit-specific dates and invoice numbers. Changing a quote does not update the agreement until you save it again.
- Existing saved estimates/invoices seed profiles once, grouped by client name and address. Same-name clients at different addresses remain separate. Profiles remain local and are included in backups.
- Swipe the extra preset row to choose fridge, oven, small/large pet fees, cabinets, baseboards, walls, or decluttering. Use the single Window tally for interior glass, exterior glass, and sills/seals/tracks. Organize extras opens the preset editor. Window rates are under Settings → Window prices. Window prices are per window; appliance prices are per appliance, and remaining presets are per job. Every added item can be overridden for that job.
- Menu → What's included? opens the selected cleaning checklist. The factory defaults use the exact task wording from the four MG Cleaners PDFs supplied December 12, 2026, retaining Standard's optional exclusions, Move-in/out preparation, and the post-construction three-cleaning explanation. Settings → Service checklists lets you edit the summary, categories, and tasks; add/remove them; reorder with arrows; and restore the supplied default. Save as type default changes future walkthroughs. Use for this quote explicitly updates the current scope. Existing client agreements and issued documents keep their saved scope.
- Menu → Local prices includes dated provider examples for ZIP 93612 (Clovis/Fresno). Choose a service and comparable home-size band to see New Star Cleaning's published range, with an additional Scrubhub guide and source links. These are provider examples, not a statistical ZIP average or live pricing feed. Other ZIPs show that no verified local references are saved and offer a research link. The comparison itself does not change quotes or send client information anywhere. The automatic room model below uses an editable calibration to these saved references.
- Room-priced walkthroughs start with 3 bedrooms, 2 bathrooms, 1 kitchen, 1 living room, and zero dining rooms. Clear rooms is useful when pricing part of a home. A zero count adds no charge.
- Floors only, below Add another extra, opens a room grid with plus and minus buttons for full cleaning and floor work. Move to floors transfers the existing full-clean count in one tap. Move to full reverses the transfer. Use the individual counters for a split, then choose Sweep, Mop, and/or Vacuum. Room quotes use the floor rate from the walkthrough or the default saved in House cleaning prices, with one base charge per visit. The flat floor rate is part of main cleaning and is eligible for the recurring discount. Hourly and square-foot quotes use the total time or area being cleaned. Mixed-scope documents and shared checklists distinguish floors-only work from the tasks for full-clean rooms.
- The default standard reference home starts around $260, calibrated to the saved $234–239 New Star range and Scrubhub's $280 example. The model's setup/room weights, service multipliers, condition factors, and rounding are MG Cleaners assumptions, not published per-room competitor prices. Review/edit them in Settings → House cleaning prices and Service & condition multipliers. The base charge per visit is added once to the selected room prices before multipliers and discounts. Set the base to 0 if you want to start from the room prices alone. Optional reference-home prices scale the same weights for a 3-bedroom/2-bathroom/1-kitchen/1-living home. Post-construction needs your own multiplier or reference price before automatic pricing is available.
- Editing an automatic base creates a dollar adjustment, which travels with later room changes. Use a fixed quote locks the amount. Use calculated price clears the adjustment and re-enables room pricing. Existing explicit quotes and saved client agreements stay fixed; choose calculated pricing if you want to reprice them.
- The bottom bar always displays the current numeric subtotal. Missing rates/selections are marked as pending, and document creation still requires all active items to be priced.
- Window tally sits immediately above Other counted items inside Extras. Interior glass ($7), sills/seals/tracks ($3), and exterior glass ($7) are independent optional services added to a home cleaning. Inside + sills is $10 per matching window; all three total $17. All rates are editable in Settings → Window prices or for the current job.
- Count windows with the shared counter or on a service row. The most recently tallied row automatically fills the shared count. Check Inside / Sills / Outside as needed and tap Apply count. Apply sets the selected service counts, so applying twice does not double-charge. Unselected services are unchanged. Multiple old rate lines must be adjusted separately to preserve agreed rates.
- The standalone Windows / extras only selector has been removed. Older quotes using that mode retain their original house-charge behavior, with an explicit Add home cleaning action on a loaded draft.
- Previous unclassified window counts and multiple old rate lines remain in the same Window tally at their original amounts. They are not silently reclassified, merged, or deleted. New walkthroughs have only the three specific service counts.
- One-time cleaning has no discount. Every 4 weeks takes 5% off the main cleaning, every 2 weeks takes 10%, and weekly takes 15%. Fridge, oven, windows, and all other extras stay at full price.
- Average inside-fridge cleaning starts at the owner-confirmed $60. Light and heavy prices start blank. Set reusable prices in Settings or enter a custom amount for each job.
- A blank price is unquoted; enter 0 explicitly for an included service. All active services need prices before an estimate or invoice can be created.
- Settings opens a right-side menu, also available by swiping left from the right edge outside horizontal controls. Business information holds contact details and payment instructions. Other sections hold house prices, windows/extra rates, service/condition multipliers, extra order, and total rounding. Reorder extras with the arrows; the carousel follows that saved order. Settings hold business contact details, payment instructions, optional cleaning starting prices, extra prices, and your own reusable service checklists. Defaults apply to new jobs; saved documents keep their original details.
- Reset in the header clears the current client, rooms, counts, extras, adjustments, dates, and notes to a fresh zero-room walkthrough. Settings, profiles, and documents remain. Undo restores the previous draft. New walkthrough in the menu starts the usual reference home.
- New walkthroughs round the final amount to the nearest $10 after the main-cleaning discount and full-price extras: $131.50 → $130; $135 / $135.50 → $140. Price details shows the signed rounding adjustment; customer documents display the final total only. Settings → Total rounding changes the default for new jobs; Price details changes the current visit (exact / nearest / down / up). Existing fixed quotes, saved client agreements, and documents without a rounding mode retain their exact cents. Existing uncommitted automatic drafts adopt the new default.
- Google Calendar integration is recorded in ROADMAP.md for future work; no Google connection or data transfer is implemented.
- Save estimate draft is available in the settings menu, Price details, and the desktop quote panel. Drafts can be unnamed or missing prices. Resume them in Menu → Saved → Drafts. Saving again updates the loaded draft; New walkthrough starts a separate one. Drafts retain dates, notes, room definitions, bed counts, and incomplete prices without issuing documents or creating client agreements. Automatic drafts reuse their saved pricing rules when resumed. Deleting a saved draft leaves issued documents and the active walkthrough intact.
- Add room beside Clear rooms opens room and price dropdowns. The initial shortcuts are Office, Loft, Den, and Extra living; price choices start at $20 and $30. Custom room and Custom amount remain available. Settings → House cleaning prices → Room shortcuts & price choices lets you add/remove reusable names and amounts. Price choices are listed from lowest to highest. Rooms without their own default start at the lowest saved choice; existing rooms retain their current rates even when those choices are removed. Selecting an existing room at its saved rate increases its count instead of creating duplicate cards. A different rate for that name requires editing the room or using a different custom name.
- Settings → Organize rooms controls which counters appear and their order. Laundry room, Foyer / entryway, and Office start at zero. Add a counter for any room and set its default price, or tap its label to set a price for a particular job. Hiding or removing a preset keeps any counted rooms and rates on existing quotes.
- Standard room prices receive the selected cleaning-type and condition multipliers and the main-cleaning frequency discount. Fixed quotes keep their amount. Clear rooms zeros these counts; Reset removes the current custom definitions. Room definitions travel with saved client agreements, named estimate drafts, document snapshots, and backups.
- The separate bed-making section and its default allowance controls have been removed. Bed making / linen changes is a normal optional extra, priced per bed, with its default in Settings → Organize extras. It can be reordered like other extra presets. Existing saved bed-extra default rates migrate into this preset when the new preset has not been configured.
- Paid bed counters in an older active draft or resumed job become visible ordinary extras once, keeping their original rate and quantity. Historical issued documents and saved source agreements retain their original counter data and terms. Existing included-bed promises remain on those older job scopes; new walkthroughs do not automatically attach an included-bed allowance. The supplied checklist task wording is unchanged.

- Create an estimate to save a snapshot in Saved. Tap Invoice to preview the invoice without reserving its number or saving a payment record. Tap Issue invoice when ready to save and export it. Estimates can be loaded into the draft to prepare an invoice. Invoices use the existing monthly MYYYYNNN numbering format (for example 122026001), based on the cleaning date or, when blank, the document date. You can enter a unique number manually in Invoice details. The monthly sequence retains its highest issued number even if an issued invoice is removed.
- In Saved → Invoices, search by client, invoice number, date, or address and filter by payment status. New invoices start Pending. Open the payment status button to mark Paid, optionally record the date, or correct the status. Older invoices start Payment not recorded. Outstanding, paid, and untracked totals are shown separately. Payment status stays internal and is included in backups.
- When switching from the spreadsheet, go to Saved → Invoices → Continue numbering from an existing invoice and enter the highest number already issued for that month. On a separate device, restore the latest backup before issuing new invoices. Until synchronization is implemented, use one device as the invoice register to avoid duplicate numbers.
- To correct numbers consumed by unsent test invoices from previous versions, go to Saved → Invoices → Correct numbering after test invoices. Choose the month, enter the final three digits of the last real invoice (or zero if none were issued), review the trailing pending records, and confirm that they never left the business. Paid and untracked invoices cannot be removed through this correction.
- In an estimate or invoice preview, choose **Phone** for a narrow, single-column PDF or **US Letter** for an 8.5 × 11-inch PDF. Share PDF and Save PDF use the selected layout. On phones, Phone is selected when the app first opens. Print Letter opens the system print dialog for letter paper.
- Phone invoices with a short summary fit the page height to the content and request a full-page opening view. PDF viewers can use their own zoom. Longer invoices can span pages. The thank-you line stays on the last page of content.
- A blank invoice document date defaults to its creation date, including when reopening an older invoice. The cleaning date can be entered separately. Saved invoice PDFs include the service date (or issue date if blank) and invoice number. Shared invoice PDFs use the shorter date-only name and pass that name as the share title. The receiving email app controls the final subject. Invoice PDFs omit page numbers.
- Save PDF creates an actual PDF directly on the device. Share PDF passes that PDF file to the native share menu when file sharing is supported, otherwise it saves the file and offers Open PDF / Save PDF links. The file is prepared before the share call so the click remains an active user gesture. Canceling the share menu does not trigger a download. No PDF or client information is uploaded to a conversion service.
- Print opens the browser’s system print dialog from the current document preview and returns there when dismissed. The printable copy excludes app controls. Save PDF and Share PDF provide independent paths. Estimates use a compact checklist before optional extras and a right-aligned closing. Longer scopes can continue on another page. Customer documents use the hummingbird and uppercase serif business name. Share text and Download HTML use the same services and total. Test the actual work iPhone's share targets before first customer use.
- Menu → What's included? → Share PDF / Save PDF exports the current checklist, including unsaved checklist edits, under your business name and contact details. It contains no client identity, client notes, or prices. Previously agreed bed allowances appear only when sharing that older job’s scope; new and reusable checklists do not attach an automatic allowance. All four service types support multi-page PDFs. Generic checklist PDFs retain the supplied optional-extras list. Customer estimates/invoices omit the unchanged factory optional-extras catalog, so a selected extra is not also described as excluded. Your own edited exclusion sections remain.
- Customer estimates omit pet fees from the services, optional extras, and total. This also applies when reopening an older estimate. Estimates show service names without walkthrough quantities or condition ratings. Window services are grouped under Windows. Invoices created from an estimate start with the quoted work and price. Invoices created directly from a walkthrough use that walkthrough’s selected charges.
- Client notes appear on documents. Private walkthrough notes stay out of client documents and walkthrough text exports.

## Data and backups

Client data, pricing settings, and saved documents stay in this browser's local storage by default. Optional Google Drive sync uses an owner-configured Google OAuth client and private Apps Script API executable. See [Google synchronization setup](google-sync/SETUP.md). GitHub hosts the public app files and does not receive the client records entered into the app. Local storage is not encrypted by the app. Use a device lock and do not share browser profiles containing client data.

The draft keeps the original mg-cleaners-walkthrough-v1 storage key, preserving existing client details, notes, windows, and custom counts. Settings, saved documents, and client profiles use mg-cleaners-office-v1.

Use Saved > Export backup before clearing browser data or changing devices. Restore backup replaces the current device's draft, settings, and saved documents after confirmation. Backups are unencrypted JSON files; store them privately. Browser storage failures are shown visibly and document saving stops rather than reporting false success.

## Verification

Run the calculation and migration checks with:

```powershell
node --test tests/*.test.mjs
```

For UI changes, also verify condition overrides, all frequencies, undo, reload persistence, estimate-to-invoice conversion, backup/restore, offline reload, mobile layout, and printed document layout.

## GitHub workflow

Repository: https://github.com/cherryiux/MG-Walkthrough

Live app: https://cherryiux.github.io/MG-Walkthrough/

This folder is its own Git repository. Local main tracks origin/main. GitHub Pages was verified deploying main during the initial setup. Use the existing MG Tally folder as the Codex project folder for app work.

1. Describe the change to Codex, for example: "Add a Doors counter and let me preview it."
2. Fetch the latest repository changes; check for local work before merging anything.
3. Make changes on a short-lived branch and preview them locally.
4. Check affected behavior, including counting, custom items, undo, reload persistence, and text export as relevant.
5. For app-file changes, increment the CACHE version in sw.js so installed copies can replace cached assets.
6. Commit the checked changes. When ready to publish, push and merge to the publishing branch using the repository's existing workflow.
7. Check the live site, then the installed app and offline behavior on the work phone.

Git sends changed files together. There is no need to upload HTML, JavaScript, and images one by one. Publishing depends on the repository's hosting configuration.

For GitHub Pages, retain the existing live URL and publishing folder where possible. Pages can publish automatically when changes reach its configured publishing branch: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

When publishing app-file changes, include index.html, app.js, features.js, quote-tools.js, pricing.mjs, estimator.mjs, clients.mjs, catalog.mjs, styles.css, sw.js, manifest.webmanifest, and icon.png together. The v22 service worker caches all app modules, including the settings drawer, checklist editor, supplied service lists, and window bulk-count helper, along with these assets for offline use. Keep the version query strings in index.html, app.js, and sw.js aligned when releasing new code or styles so installed apps fetch the updated assets.

## Local PDF dependencies

PDFs are generated in the browser using vendored jsPDF 4.2.1 (MIT), from https://unpkg.com/jspdf@4.2.1/dist/jspdf.umd.min.js. Text is drawn directly; HTML-to-PDF plug-ins and remote conversion services are not used. The local Lato Regular/Bold fonts support the app's English text and accented customer names. Font files come from https://github.com/google/fonts/tree/main/ofl/lato under the SIL Open Font License. Licenses are included in vendor/. The app service worker caches the PDF library and fonts for offline use. Keep those files and the new PDF/draft/service modules in each release. Native printing and native share targets still require a check on the actual iPhone; Chromium device emulation cannot confirm Safari's operating-system dialogs.

## Header logo

The header uses the owner's supplied hummingbird SVG, copied locally to assets/hummingbird.svg with the fill changed from champagne gold to the app's dark green (#102c1d). Its original vector paths and viewBox are preserved. Include that SVG in releases and the offline cache.
