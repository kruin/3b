'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),values:m};};
(async()=>{
  const local=memory(),tab=memory(),calls=[],responses=[];
  const window={},context={window,URL,TextEncoder,localStorage:local,sessionStorage:tab,location:{pathname:'/3b/'},AbortController,setTimeout,clearTimeout,
    fetch:async(url,options)=>{calls.push({url,options});const r=responses.shift();if(!r)throw Error('Unmocked network');return {ok:!r.status||r.status<400,status:r.status||200,text:async()=>JSON.stringify(r.body)};}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/account-v208.js','utf8'),context);
  const config={url:'https://example.supabase.co',publishableKey:'sb_publishable_test'},create=()=>window.ThreeBAccount.createClient(config);
  const token=(id='one',expires=Date.now()/1000+3600)=>({access_token:'access-'+id,refresh_token:'refresh-'+id,expires_at:expires,user:{id,email:id+'@example.invalid'}});
  const first=create();responses.push({body:token()});await first.verifyCode('one@example.invalid','123456');
  assert(first.isPersistent());assert.equal([...local.values.keys()].filter(k=>k.startsWith('3b-account-session-')).length,1);assert.equal(tab.values.size,0);
  const reopened=create();responses.push({body:token().user});await reopened.identity();
  assert(reopened.isPersistent());assert.equal(calls.filter(c=>c.url.includes('/verify')).length,1,'reopen requires no new code');
  let queue=Promise.resolve();window.navigator={locks:{request(_name,fn){const next=queue.then(fn);queue=next.catch(()=>{});return next;}}};
  const authKey=[...local.values.keys()].find(k=>k.startsWith('3b-account-session-'));local.setItem(authKey,JSON.stringify(token('one',1)));
  const a=create(),b=create(),renewalsBefore=calls.filter(c=>c.url.includes('/token?')).length;
  responses.push({body:token()},{body:token().user});await Promise.all([a.identity(),b.identity()]);
  assert.equal(calls.filter(c=>c.url.includes('/token?')).length,renewalsBefore+1,'tabs serialize refresh and adopt the renewed credentials');
  responses.push({body:token('two')});await reopened.verifyCode('two@example.invalid','123456',{remember:false});
  assert.equal(reopened.isPersistent(),false);assert.equal([...local.values.keys()].filter(k=>k.startsWith('3b-account-session-')).length,0);assert.equal(tab.values.size,1);
  tab.values.clear();assert.equal(create().hasSession(),false,'closed shared tab has no retained login');
  local.values.clear();const oldKey='3b-account-session-v1:'+config.url+':/3b/';tab.setItem(oldKey,JSON.stringify(token()));
  const migrated=create();assert(migrated.hasSession());assert.equal(migrated.isPersistent(),false);assert.equal(tab.getItem(oldKey),null);
  responses.push({body:token().user});await migrated.persist();assert(migrated.isPersistent());assert.equal(tab.values.size,0);assert.equal([...local.values.keys()].filter(k=>k.startsWith('3b-account-session-')).length,1);
  const stale=create();responses.push({body:token().user});await stale.identity();
  responses.push({body:token('two')});await migrated.verifyCode('two@example.invalid','123456');
  const count=calls.length;await assert.rejects(stale.save(null,0,{}),e=>e.accountChanged===true);
  assert.equal(calls.length,count,'stale tab never writes as another account');assert(create().hasSession());
  // Logout while refresh is in flight must not be undone by the late refresh response.
  responses.push({body:{}});await migrated.logout();assert.equal([...local.values.keys()].filter(k=>k.startsWith('3b-account-session-')).length,0);
  responses.push({body:token('one',1)});await migrated.verifyCode('one@example.invalid','123456');
  let release;
  const delayed=window.ThreeBAccount.createClient(config,undefined,async(url,options)=>{
    if(url.includes('/token?'))return new Promise(r=>{release=()=>r({ok:true,status:200,text:async()=>JSON.stringify(token('one'))});});
    throw Error('Unexpected request');
  });
  const pending=delayed.identity();await new Promise(r=>setTimeout(r,0));
  local.values.clear();release();await assert.rejects(pending,e=>e.accountChanged===true);assert.equal([...local.values.keys()].filter(k=>k.startsWith('3b-account-session-')).length,0);
  tab.values.clear();local.values.clear();tab.setItem(oldKey,JSON.stringify(token('one',1)));
  const legacyExpired=create();responses.push({body:token()});await legacyExpired.identity();
  assert.equal(legacyExpired.needsRememberChoice(),true,'renewal preserves the old-session choice');
  await legacyExpired.keepTab();assert.equal(legacyExpired.needsRememberChoice(),false);assert.equal(legacyExpired.isPersistent(),false);
  console.log('Remembered login survives reopening; shared login stays in tab; v1 migration; explicit remember; cross-tab account change blocks writes; late refresh cannot undo logout.');
})().catch(e=>{console.error(e);process.exitCode=1;});
