'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
(async()=>{
  const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const calls=[],responses=[];
  const window={},context={window,URL,TextEncoder,sessionStorage:storage,location:{pathname:'/3b/'},AbortController,setTimeout,clearTimeout,
    fetch:async(url,options)=>{calls.push({url,options});const r=responses.shift();if(!r)throw Error('Unmocked network');return {ok:r.status===undefined||r.status<400,status:r.status||200,text:async()=>JSON.stringify(r.body)};}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/account-v208.js','utf8'),context);
  const config={url:'https://example.supabase.co',publishableKey:'sb_publishable_test'};
  assert.throws(()=>window.ThreeBAccount.createClient({...config,publishableKey:'sb_secret_invalid'}),/publieke/);
  assert.throws(()=>window.ThreeBAccount.createClient({...config,url:'http://example.supabase.co'}),/publieke/);
  const client=window.ThreeBAccount.createClient(config,storage);assert.equal(client.hasSession(),false);assert.equal(calls.length,0);
  responses.push({body:{access_token:'first',refresh_token:'refresh-one',expires_at:1,user:{id:'one',email:'one@example.invalid'}}});
  await client.verifyCode('one@example.invalid','123456');assert.equal(values.size,1);
  responses.push({body:{access_token:'renewed',refresh_token:'refresh-two',expires_in:3600,user:{id:'one',email:'one@example.invalid'}}},{body:[]});
  await client.list();assert(calls.at(-2).url.endsWith('/auth/v1/token?grant_type=refresh_token'));
  assert.equal(JSON.parse(calls.at(-2).options.body).refresh_token,'refresh-one');
  assert.equal(calls.at(-1).options.headers.Authorization,'Bearer renewed');
  const restored=window.ThreeBAccount.createClient(config,storage);
  responses.push({body:{id:'one',email:'one@example.invalid'}},{body:[]});await restored.list();
  assert(calls.at(-2).url.endsWith('/auth/v1/user'),'restored session checked before database access');
  responses.push({status:409,body:{code:'40001'}});
  await assert.rejects(restored.save('id',1,{}),e=>e.conflict===true);
  responses.push({status:401,body:{}});await assert.rejects(restored.list(),/Geen toegang/);assert.equal(restored.hasSession(),false);assert.equal(values.size,0);
  const next=window.ThreeBAccount.createClient(config,storage);
  responses.push({body:{access_token:'second',refresh_token:'refresh-three',expires_in:3600,user:{id:'two',email:'two@example.invalid'}}});await next.verifyCode('two@example.invalid','123456');
  responses.push({status:500,body:{}});await assert.rejects(next.logout());assert.equal(values.size,0,'local auth cleared even when server logout unavailable');
  console.log('Client: public keys only, no initial requests, token renewal, restored identity check, conflict handling, expired-session clearing, logout failure clears local auth.');
})().catch(e=>{console.error(e);process.exitCode=1;});
