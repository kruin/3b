'use strict';
const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/account-v208.js','utf8');
(async()=>{
  let checks=0;
  const check=(v,msg)=>{assert.ok(v,msg);checks++};
  for(const testScope of [false,true]){
    const values=new Map(), calls=[], responses=[], storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
    const window={},context={window,URL,TextEncoder,sessionStorage:storage,location:{pathname:testScope?'/3b/test3b/':'/3b/'},AbortController,setTimeout,clearTimeout,fetch:async(url,options)=>{calls.push({url,options});const r=responses.shift();if(!r)throw Error('Unexpected network');return {ok:true,status:200,text:async()=>JSON.stringify(r)};}};
    vm.runInNewContext(source,context);
    const client=window.ThreeBAccount.createClient({url:'https://example.supabase.co',publishableKey:'sb_publishable_test',testScope},storage);
    responses.push({});await client.sendCode('u@example.invalid');check(JSON.parse(calls.at(-1).options.body).create_user===!testScope,'no test signups');
    responses.push({access_token:'fake',refresh_token:'fake-refresh',expires_in:3600,user:{id:'test-user',email:'u@example.invalid'}});
    await client.verifyCode('u@example.invalid','123456');
    const prefix=testScope?'waaier_test_':'waaier_';
    responses.push([]);await client.list();check(calls.at(-1).url.includes('/rest/v1/'+prefix+'tables?'),'scoped list');
    responses.push([{id:'t',revision:2}]);await client.read('t');check(calls.at(-1).url.includes('/rest/v1/'+prefix+'tables?'),'scoped read');
    responses.push([]);await client.history('t',25);check(calls.at(-1).url.includes('/rest/v1/'+prefix+'table_versions?')&&calls.at(-1).url.endsWith('limit=25&offset=25'),'scoped history');
    responses.push([{table_id:'t',revision:1}]);await client.version('t',1);check(calls.at(-1).url.includes('/rest/v1/'+prefix+'table_versions?')&&calls.at(-1).url.endsWith('revision=eq.1'),'scoped version');
    responses.push({id:'t',revision:3});await client.save('t',2,{format:'3B-tafel'});check(calls.at(-1).url.endsWith('/rpc/'+(testScope?'save_waaier_test_table':'save_waaier_table'))&&JSON.parse(calls.at(-1).options.body).p_expected_revision===2,'scoped save');
  }
  // Exercise the actual UI functions with a small DOM fixture; no browser/network data.
  class E{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.hidden=true;} append(...e){this.children.push(...e)} replaceChildren(){this.children=[]} setAttribute(){} }
  const target=new E('section'),row={id:'t',name:'Tafel',revision:3},prior={table_id:'t',revision:1,name:'Tafel',saved_at:'2026-12-01T00:00:00Z',payload:{state:{data:{A:1}},basis:{id:'a'}}},latest={...row,payload:{state:{data:{A:2}},basis:{id:'a'}}};
  let answer=true,restored=[],bindings=[],calls=[], history=[{revision:3,name:'Tafel',saved_at:prior.saved_at},{revision:1,name:'Tafel',saved_at:prior.saved_at}];
  const context={document:{createElement:tag=>new E(tag)},$:(s)=>target,client:{read:async()=>latest,version:async()=>prior,history:async(id,offset)=>{calls.push(offset);return history;}},adapter:{payload:()=>latest.payload,restore:async(p,l,cb,o)=>{restored.push({p,l,o});cb();}},decode:async p=>p,window:{ThreeBVersionSafety:{assess:()=>({warnings:[]})}},unchanged:()=>{},confirm:()=>answer,bind:(...a)=>bindings.push(a),run:async f=>f()};
  const start=source.indexOf('    function countChanges('),end=source.indexOf('    async function createTable(){',start);
  assert.ok(start>0&&end>start);
  vm.createContext(context);vm.runInContext(source.slice(start,end)+'\nthis.qa={countChanges,compareVersion,restoreVersion,showVersions};',context);
  const qa=context.qa;
  assert.equal(qa.countChanges({a:1,b:2},{a:2,b:2,c:4}),2);checks++;
  await qa.showVersions(row);check(!target.hidden&&target.children.some(c=>c.textContent==='Versies · Tafel'),'visible history');
  const lines=target.children.filter(c=>c.dataset.revision);check(lines.length===2,'two revisions');
  check(lines[0].children[0].textContent.includes('Actueel'),'current marker');
  const compare=lines[1].children.find(c=>c.textContent==='Vergelijk met actueel');await compare.onclick();check(lines[1].children.at(-1).textContent.includes('1 afwijkende'),'comparison');
  answer=false;await qa.restoreVersion(row,prior);check(restored.length===0,'cancel leaves data intact');
  answer=true;await qa.restoreVersion(row,prior);check(restored.length===1&&restored[0].p===prior.payload,'old snapshot opened');
  check(bindings[0][0].revision===3&&bindings[0][1]===true,'restored draft bound to latest expected revision');
  await assert.rejects(qa.restoreVersion(row,{revision:99}),/Versie niet beschikbaar/);checks++;
  history=Array.from({length:25},(_,i)=>({revision:30-i,name:'Tafel',saved_at:prior.saved_at}));await qa.showVersions(row,25);
  check(target.children.some(c=>c.textContent==='Nieuwere versies')&&target.children.some(c=>c.textContent==='Oudere versies'),'pagination');
  console.log(checks+' checks passed: scoped versions, comparison, cancel, restore, latest revision, pagination.');
})().catch(e=>{console.error(e);process.exitCode=1});
