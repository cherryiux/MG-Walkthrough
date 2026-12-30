# Set up Google Drive synchronization

The app keeps its existing local-storage and backup workflow. Google synchronization is optional and uses the same business Google account on both devices. Its private Drive application-data file contains the complete walkthrough, clients, settings, drafts, invoices, payment states and monthly sequence. PDF copies can still be generated from the synced records and saved to Drive separately.

## One-time Google setup

1. Sign into the [Google Cloud Console](https://console.cloud.google.com/) with the MG Cleaners business Google account. Create a project named MG Walkthrough and note its project number (not its project ID).
2. Enable the **Google Drive API** and **Google Apps Script API** for that project in APIs & Services. Configure Google Auth Platform for an external app (or internal if eligible), add the business account as a test user, and add the scopes `openid`, `https://www.googleapis.com/auth/userinfo.email`, `https://www.googleapis.com/auth/drive.appdata`, and `https://www.googleapis.com/auth/script.external_request`.
3. Create an OAuth client of type **Web application**. Under Authorized JavaScript origins add `https://cherryiux.github.io`. Copy its client ID, which ends in `.apps.googleusercontent.com`. The app needs the public client ID only.
4. Open [Google Apps Script](https://script.google.com/) using that same account and create a new standalone project. Copy the contents of `Code.gs` into the script editor. In Project Settings enable the appsscript.json manifest in the editor and replace it with the supplied `appsscript.json` contents. Link the script to the standard Google Cloud project from step 1 using its project number.
5. Deploy the script as an **API executable**, with access limited to the deploying account (Only myself). Authorize the script when prompted. Copy the **Deployment ID** from Deploy → Manage deployments for the API executable. This is the ID used by the current Apps Script API, distinct from the Cloud project number and Script ID.

Google's documentation describes [the OAuth web client setup](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid) and [API executable requirements](https://developers.google.com/apps-script/api/how-tos/execute). The same standard Google Cloud project must own the OAuth client and Apps Script executable. Publish the OAuth consent configuration when appropriate for your business account; testing mode has authorization limitations. Do not paste client secrets, access tokens, or passwords into the app or repository.

## Connect the computer and phone

1. On the computer, export a local backup from Saved.
2. Open Menu → Google Drive sync. Enter the business Google email, OAuth web client ID and Apps Script API deployment ID. Click Connect Google account and select the business account.
3. When Google reports an empty register, click **Start with this device**. This initializes records from the computer. Wait for the synced confirmation.
4. On the phone, export its local backup before making the switch. Open the same sync screen, enter the same IDs and email, authorize the same Google account, then choose **Use the Google copy**. The app exports its local backup before replacing the device copy.
5. Confirm that the same client, latest invoice number, payment history, and settings appear on both devices. Test a harmless change on one device and verify that the other device retrieves it.

While connected, the app checks for changes when it regains focus and periodically while open. When the Google session expires, reconnect through the sync screen. Client and draft edits can be recorded locally while disconnected, but invoices must be issued through the synchronized register once Google sync is active. Conflicting edits are held locally so neither device silently overwrites the other. Use the local backup export before resolving conflicts. The monthly sequence is committed with the invoice under a server lock and revision check.

Google authorization and the production connection must be tested with the real business account. Keep separate periodic backups in a visible Drive folder or on a NAS; the app-data file itself is hidden from the normal Drive file browser.
