import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {stateHash,syncDecision} from '../google-sync.mjs';

test('sync decisions preserve competing changes and require initial selection',async()=>{
 const base=await stateHash({draft:{client:'A'},office:{records:[],settings:{x:1,y:2}}});
 assert.equal(base,await stateHash({office:{settings:{y:2,x:1},records:[]},draft:{client:'A'}}));
 const local=await stateHash({draft:{client:'B'}}),remoteHash=await stateHash({draft:{client:'C'}});
 const config={active:true,revision:3,hash:base};
 assert.equal(syncDecision({active:false},base,null,''),'initialize');
 assert.equal(syncDecision({active:false},base,{revision:1},base),'join');
 assert.equal(syncDecision(config,local,{revision:3},base),'push');
 assert.equal(syncDecision(config,base,{revision:4},remoteHash),'pull');
 assert.equal(syncDecision(config,local,{revision:4},remoteHash),'conflict');
 assert.equal(syncDecision(config,local,{revision:4},local),'same');
 assert.equal(syncDecision(config,local,null,''),'missing');
});

test('Apps Script register compare-and-swap rejects stale and duplicate updates',()=>{
 let stored=null,locked=false,writes=0;
 const context=vm.createContext({
  LockService:{getScriptLock:()=>({waitLock:()=>{assert.equal(locked,false);locked=true;},releaseLock:()=>{locked=false;}})},
  ScriptApp:{getOAuthToken:()=> 'test-token'},
  Utilities:{getUuid:()=> 'test-uuid',newBlob:text=>({getBytes:()=>Buffer.from(text)})},
  UrlFetchApp:{fetch:(url,options)=>{
   assert.equal(locked,true);assert.equal(options.headers.Authorization,'Bearer test-token');
   let body;
   if(url.includes('spaces=appDataFolder'))body=JSON.stringify({files:stored?[{id:'register'}]:[]});
   else if(url.includes('alt=media'))body=JSON.stringify(stored);
   else if(url.includes('uploadType=multipart')){const lines=options.payload.split('\r\n');stored=JSON.parse(lines.find(line=>line.startsWith('{"revision":')));writes++;body='{}';}
   else if(url.includes('uploadType=media')){stored=JSON.parse(options.payload);writes++;body='{}';}
   else throw new Error('Unexpected URL '+url);
   return {getResponseCode:()=>200,getContentText:()=>body};
  }}
 });
 vm.runInContext(readFileSync(new URL('../google-sync/Code.gs',import.meta.url),'utf8'),context);
 const state=JSON.stringify({draft:{client:'Example'},office:{records:[]}});
 assert.equal(context.mgReadRegister(),null);
 assert.equal(context.mgCommitRegister(0,state).revision,1);
 assert.equal(context.mgCommitRegister(0,state).ok,false);
 assert.equal(context.mgReadRegister().revision,1);
 assert.equal(context.mgCommitRegister(1,state).revision,2);
 assert.equal(writes,2);assert.equal(locked,false);
});
