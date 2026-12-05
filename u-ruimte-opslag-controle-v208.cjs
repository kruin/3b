'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',key='3b-account-session-v2:https://kxeifjlsvzhseddfhucd.supabase.co:/3b/';
const memory=seed=>{const m=new Map(Object.entries(seed||{}));return {get length(){return m.size},key:i=>[...m.keys()][i]||null,getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()};};
const native=memory({'3b-canonical-west-v2':'LEGACY-KRUIN',['3b:u-space:'+A+':3b-canonical-west-v2']:'TABLE-A',['3b:u-space:'+B+':3b-canonical-west-v2']:'TABLE-B',[key]:JSON.stringify({user:{id:A}})});
function open(space,query=''){const w={localStorage:native,sessionStorage:memory(),ThreeBUserSpace:space},location=new URL('https://kruin.github.io/3b/?'+query+'#owner=user');vm.runInNewContext(fs.readFileSync(__dirname+'/production-storage-v208.js','utf8'),{window:w,location,URL,URLSearchParams,Map,Object,JSON,parent:w});return w;}
const a=open({id:A});assert.equal(a.localStorage.getItem('3b-canonical-west-v2'),'TABLE-A');a.localStorage.setItem('progress','LESSON-A');assert.equal(a.localStorage.getItem('3b:u-space:'+B+':3b-canonical-west-v2'),null);
const b=open({id:B});assert(b.THREEB_PRODUCTION_STORAGE.spaceLocked);assert.equal(b.localStorage.getItem('3b-canonical-west-v2'),null);b.localStorage.setItem('progress','WRONG');assert.equal(native.getItem('3b:u-space:'+B+':progress'),null);
const portal=open({portal:true});assert.equal(portal.localStorage.getItem('3b-canonical-west-v2'),null);
const course=open({id:A},'uCourse=1');assert.equal(course.localStorage.getItem('progress'),'LESSON-A','personal course and table share their own workspace');
const legacy=open();assert.equal(legacy.localStorage.getItem('3b-canonical-west-v2'),'LEGACY-KRUIN');assert(!Array.from({length:legacy.localStorage.length},(_,i)=>legacy.localStorage.key(i)).some(k=>k.startsWith('3b:u-space:')));
a.localStorage.clear();assert.equal(native.getItem('3b:u-space:'+B+':3b-canonical-west-v2'),'TABLE-B');assert.equal(native.getItem('3b-canonical-west-v2'),'LEGACY-KRUIN');assert(native.getItem(key));
console.log('Personal browser namespace, wrong-account lock, portal lock, course continuity, isolated clear and untouched legacy storage OK.');
