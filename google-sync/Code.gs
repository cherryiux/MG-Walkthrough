// Google Apps Script API executable. The register lives in the authorized user's
// private Drive application-data folder. A script lock makes updates compare-and-swap.
const REGISTER_NAME = 'mg-walkthrough-register-v1.json';
const DRIVE_API = 'https://www.googleapis.com/drive/v3/';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/';

function driveRequest_(url, options) {
  const response = UrlFetchApp.fetch(url, Object.assign({}, options, {
    headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()},
    muteHttpExceptions: true
  }));
  if (response.getResponseCode() >= 300) throw new Error('Google Drive request failed (' + response.getResponseCode() + ').');
  return response.getContentText();
}

function register_() {
  const query = encodeURIComponent("name = '" + REGISTER_NAME + "'");
  const list = JSON.parse(driveRequest_(DRIVE_API + 'files?spaces=appDataFolder&q=' + query + '&fields=files(id),nextPageToken&pageSize=100'));
  if (list.nextPageToken || list.files.length > 1) throw new Error('More than one MG Walkthrough register exists. Contact support before syncing.');
  if (!list.files.length) return {id: null, value: null};
  const id = list.files[0].id;
  const value = JSON.parse(driveRequest_(DRIVE_API + 'files/' + encodeURIComponent(id) + '?alt=media'));
  if (!value || !Number.isInteger(value.revision) || value.revision < 1 || !value.state) throw new Error('The cloud register has an invalid format.');
  return {id, value};
}

function mgReadRegister() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try { return register_().value; } finally { lock.releaseLock(); }
}

function mgCommitRegister(expectedRevision, stateJSON) {
  if (!Number.isInteger(expectedRevision) || expectedRevision < 0 || typeof stateJSON !== 'string') throw new Error('Invalid register update.');
  if (Utilities.newBlob(stateJSON).getBytes().length > 8000000) throw new Error('The register is too large for this sync version. Export a backup.');
  const state = JSON.parse(stateJSON);
  if (!state || !state.draft || !state.office || !Array.isArray(state.office.records)) throw new Error('Invalid MG Walkthrough data.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const existing = register_();
    const revision = existing.value ? existing.value.revision : 0;
    if (expectedRevision !== revision) return {ok: false, current: existing.value};
    const value = {revision: revision + 1, updatedAt: new Date().toISOString(), state};
    const content = JSON.stringify(value);
    if (existing.id) {
      driveRequest_(UPLOAD_API + 'files/' + encodeURIComponent(existing.id) + '?uploadType=media', {
        method: 'patch', contentType: 'application/json; charset=UTF-8', payload: content
      });
    } else {
      const boundary = 'mg_walkthrough_' + Utilities.getUuid().replace(/-/g, '');
      const metadata = JSON.stringify({name: REGISTER_NAME, parents: ['appDataFolder'], mimeType: 'application/json'});
      const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + metadata +
        '\r\n--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + content + '\r\n--' + boundary + '--\r\n';
      driveRequest_(UPLOAD_API + 'files?uploadType=multipart', {method: 'post', contentType: 'multipart/related; boundary=' + boundary, payload: body});
    }
    return {ok: true, revision: value.revision, updatedAt: value.updatedAt};
  } finally { lock.releaseLock(); }
}
