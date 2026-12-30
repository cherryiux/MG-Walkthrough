const CONFIG_KEY='mg-cleaners-google-sync-v1';
const SCOPES='openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/script.external_request';

function ordered(value){
 if(Array.isArray(value))return value.map(ordered);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])]));
 return value;
}
export async function stateHash(state){
 const bytes=new TextEncoder().encode(JSON.stringify(ordered(state)));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export function syncDecision(config,localHash,remote,remoteHash){
 if(!config.active)return remote?'join':'initialize';
 if(!remote||remote.revision<config.revision)return 'missing';
 if(localHash===remoteHash)return 'same';
 if(remote.revision===config.revision)return localHash===config.hash?'same':'push';
 return localHash===config.hash?'pull':'conflict';
}

export function initGoogleSync(ctx){
 const $=id=>document.getElementById(id);
 let config={clientId:'',deploymentId:'',accountEmail:'',active:false,revision:0,hash:''};
 try{const saved=JSON.parse(localStorage.getItem(CONFIG_KEY)||'null');if(saved)config={...config,...saved};}catch{}
 let token='',expires=0,tail=Promise.resolve(),timer=null,library=null,remote=null;
 const connected=()=>Boolean(token&&Date.now()<expires);
 const enqueue=action=>{const result=tail.then(action,action);tail=result.catch(()=>{});return result;};
 function showStatus(text){$('googleSyncStatus').textContent=text;$('googleSyncMenu').textContent='Google Drive sync'+(config.active?' · '+(connected()?'Connected':'Reconnect'):'');$('googleAccountStatus').textContent=connected()?'Connected as '+config.accountEmail:'';}
 function saveConfig(){localStorage.setItem(CONFIG_KEY,JSON.stringify(config));}
 function setActions({initialize=false,join=false}={}){$('googleSyncInitialize').hidden=!initialize;$('googleSyncLoad').hidden=!join;$('googleSyncNow').hidden=!config.active||!connected();}
 function report(error){showStatus(error.message||String(error));setActions({join:Boolean(error.conflict&&remote)});}
 function loadLibrary(){
  if(globalThis.google?.accounts?.oauth2)return Promise.resolve();
  if(!library)library=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
   script.onload=resolve;script.onerror=()=>{script.remove();library=null;reject(new Error('Google sign-in could not load. Check your connection.'));};document.head.append(script);
  });
  return library;
 }
 async function call(fn,parameters=[]){
  if(!connected())throw new Error('Reconnect your business Google account before syncing.');
  const response=await fetch('https://script.googleapis.com/v1/scripts/'+encodeURIComponent(config.deploymentId)+':run',{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({function:fn,parameters,devMode:false})
  });
  const body=await response.json();
  if(response.status===401){token='';throw new Error('Google authorization expired. Reconnect your business account.');}
  if(body.done===false)throw new Error('Google is still processing the request. Sync again before issuing another invoice.');
  if(!response.ok||body.error)throw new Error(body.error?.details?.[0]?.errorMessage||body.error?.message||'Google synchronization failed.');
  return body.response?.result??null;
 }
 async function remember(revision,state){config.active=true;config.revision=revision;config.hash=await stateHash(state);saveConfig();setActions();showStatus('Synced with Google Drive.');}
 async function commit(expected,state){
  const result=await call('mgCommitRegister',[expected,JSON.stringify(state)]);
  if(!result?.ok){remote=result?.current||null;const error=new Error('The cloud register changed. Review Google Drive sync before retrying.');error.conflict=true;throw error;}
  return result.revision;
 }
 async function synchronize(allowPull=false){
  remote=await call('mgReadRegister');
  if(remote&&(!Number.isInteger(remote.revision)||!remote.state))throw new Error('The Google register has an invalid format.');
  const local=ctx.getState(),localHash=await stateHash(local),remoteHash=remote?await stateHash(remote.state):'';
  const decision=syncDecision(config,localHash,remote,remoteHash);
  if(decision==='initialize'){setActions({initialize:true});showStatus('Google Drive is empty. Choose Start with this device on your computer.');return false;}
  if(decision==='join'){setActions({join:true});showStatus('An existing Google register was found. Export this device’s backup before loading the cloud copy.');return false;}
  if(decision==='missing'){setActions();showStatus('The previous Google register is missing or older than this device. Verify the account before continuing.');return false;}
  if(decision==='same'){await remember(remote.revision,local);return true;}
  if(decision==='conflict'){setActions({join:true});showStatus('Both copies have changes. Export this device’s backup and review before loading the cloud copy.');return false;}
  if(decision==='pull'){
   if(!allowPull&&!ctx.canPull()){showStatus('Cloud changes are waiting. Finish editing, then sync.');return false;}
   if(await stateHash(ctx.getState())!==localHash){showStatus('Local changes are waiting to sync.');return false;}
   ctx.applyState(remote.state);await remember(remote.revision,ctx.getState());return true;
  }
  const revision=await commit(config.revision,local);await remember(revision,local);
  if(await stateHash(ctx.getState())!==localHash)localChanged();
  return true;
 }
 function syncNow(){return enqueue(()=>synchronize()).catch(error=>{report(error);return false;});}
 function localChanged(){
  if(!config.active)return;
  clearTimeout(timer);
  if(connected())timer=setTimeout(syncNow,650);
  else showStatus('Changes saved locally. Reconnect to sync.');
 }
 async function connect(){
  if(!globalThis.google?.accounts?.oauth2){showStatus('Google sign-in is still loading. Try Connect again.');return;}
  const clientId=$('googleClientId').value.trim(),deploymentId=$('googleDeploymentId').value.trim(),accountEmail=$('googleAccountEmail').value.trim().toLowerCase();
  if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)||!/^[-\w]{20,}$/.test(deploymentId)){showStatus('Enter your Google OAuth web client ID and Apps Script API deployment ID.');return;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountEmail)){showStatus('Enter the business Google account email.');return;}
  if(config.active&&(config.clientId!==clientId||config.deploymentId!==deploymentId||config.accountEmail!==accountEmail)){showStatus('This device is linked to another Google register. Export your backup before changing the connection.');return;}
  config={...config,clientId,deploymentId,accountEmail};saveConfig();token='';
  const client=google.accounts.oauth2.initTokenClient({client_id:clientId,scope:SCOPES,login_hint:accountEmail,prompt:'',callback:async response=>{
   if(response.error){showStatus('Google authorization was not completed.');return;}
   if(!google.accounts.oauth2.hasGrantedAllScopes(response,...SCOPES.split(' '))){showStatus('The required Google permissions were not granted.');return;}
   try{
    const accountResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+response.access_token}});
    const account=await accountResponse.json();
    if(!accountResponse.ok||!account.email_verified||String(account.email).toLowerCase()!==accountEmail)throw new Error('Google signed in to a different account. Select your business Google account and try again.');
    token=response.access_token;expires=Date.now()+Math.max(0,Number(response.expires_in||3600)-60)*1000;
    syncNow();
   }catch(error){report(error);}
  },error_callback:()=>showStatus('Google sign-in was closed or blocked. Try again.')});
  client.requestAccessToken();
 }
 function open(){
  $('settingsDrawer').close();$('googleClientId').value=config.clientId;$('googleDeploymentId').value=config.deploymentId;$('googleAccountEmail').value=config.accountEmail;
  $('googleSyncDialog').showModal();setActions();showStatus(config.active?'Connect to your Google account to continue syncing.':'Google synchronization has not been initialized on this device.');
  loadLibrary().then(()=>{if(connected())syncNow();}).catch(report);
 }
 $('dialogs').insertAdjacentHTML('beforeend',`<dialog class="wide-dialog" id="googleSyncDialog"><div class="dialog-heading"><h2>Google Drive sync</h2><button class="close" type="button" data-close aria-label="Close Google sync">×</button></div><div class="dialog-body"><p class="hint">Connect the same business Google account on each device. Start with your computer, then load the cloud copy on your phone.</p><div class="fields"><div><label for="googleAccountEmail">Business Google account</label><input id="googleAccountEmail" type="email" autocomplete="email" autocapitalize="none"></div><div><label for="googleClientId">Google OAuth web client ID</label><input id="googleClientId" autocomplete="off" autocapitalize="none"></div><div><label for="googleDeploymentId">Apps Script API deployment ID</label><input id="googleDeploymentId" autocomplete="off" autocapitalize="none"></div></div><p id="googleAccountStatus" class="hint"></p><p id="googleSyncStatus" role="status" aria-live="polite"></p><div class="button-row"><button id="googleSyncConnect" type="button" class="btn">Connect Google account</button><button id="googleSyncNow" type="button" class="btn secondary" hidden>Sync now</button><button id="googleSyncInitialize" type="button" class="btn" hidden>Start with this device</button><button id="googleSyncLoad" type="button" class="btn outline" hidden>Use the Google copy</button><button id="googleSyncBackup" type="button" class="btn outline">Export local backup</button></div><p class="hint">When both devices have unsynced edits, the app preserves each copy until you choose how to resolve the conflict. Invoice issuance requires a Google connection after sync is enabled.</p></div></dialog>`);
 document.querySelector('#settingsDrawer .drawer-body').insertAdjacentHTML('beforeend','<button type="button" id="googleSyncMenu">Google Drive sync</button>');
 $('googleSyncMenu').addEventListener('click',open);
 $('googleSyncConnect').addEventListener('click',()=>connect().catch(report));
 $('googleSyncNow').addEventListener('click',syncNow);
 $('googleSyncBackup').addEventListener('click',ctx.exportBackup);
 $('googleSyncInitialize').addEventListener('click',()=>{
  if(!confirm('Use the records on this device to initialize your private Google register?'))return;
  enqueue(async()=>{const state=ctx.getState(),revision=await commit(0,state);await remember(revision,state);if(await stateHash(ctx.getState())!==config.hash)localChanged();}).catch(report);
 });
 $('googleSyncLoad').addEventListener('click',()=>{
  if(!confirm('Replace local records with the Google copy? Export your local backup first if you have unsynced work.'))return;
  ctx.exportBackup();
  enqueue(async()=>{const before=await stateHash(ctx.getState()),latest=await call('mgReadRegister');if(!latest)throw new Error('The Google register is missing.');if(await stateHash(ctx.getState())!==before)throw new Error('Local records changed while loading Google. Review and try again.');ctx.applyState(latest.state);await remember(latest.revision,ctx.getState());}).catch(report);
 });
 window.addEventListener('focus',()=>{if(config.active&&connected())syncNow();});
 window.addEventListener('online',()=>{if(config.active&&connected())syncNow();});
 setInterval(()=>{if(config.active&&connected()&&document.visibilityState==='visible')syncNow();},30000);
 showStatus(config.active?'Reconnect Google to sync.':'Google synchronization is not enabled.');
 return {active:()=>config.active,localChanged,open,
  issue:build=>enqueue(async()=>{
   if(!connected())throw new Error('Reconnect Google Drive before issuing an invoice. Open Menu → Google Drive sync.');
   if(!await synchronize(true))throw new Error('Resolve Google Drive synchronization before issuing an invoice.');
   const result=build(),state={...ctx.getState(),office:result.office};
   const revision=await commit(config.revision,state).catch(error=>{report(error);throw error;});
   ctx.applyState(state);await remember(revision,ctx.getState());return result.document;
  })};
}
