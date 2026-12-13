'use strict';
// Model tests run the same shared modules as index.html. Flush the VM's own
// microtask queue after evaluation so the asynchronous startup reaches the hook.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
module.exports=function createModelContext(context){
 vm.createContext(context,{microtaskMode:'afterEvaluate'});
 const source=fs.readFileSync(path.join(__dirname,'spoorscherm-v208.js'),'utf8');
 const end=source.indexOf('/* qrcode-generator ');
 assert(end>0,'Shared model section marker missing');
 vm.runInContext(source.slice(0,end),context,{filename:'spoorscherm-models-v208.js'});
 for(const name of ['SpoorGeometry','SpoorScreenFormat']){
  const start=source.indexOf('const '+name),finish=source.indexOf('\n})();',start);
  assert(start>=0&&finish>start,name+' model section missing');
  vm.runInContext(source.slice(start,finish+6),context,{filename:name+'-v208.js'});
 }
 vm.runInContext(fs.readFileSync(path.join(__dirname,'bandnummering-v208.js'),'utf8'),context,{filename:'bandnummering-v208.js'});
 context.window.THREEB_BANDNUMMERING=context.THREEB_BANDNUMMERING;
 const document=context.document,addEventListener=context.window.addEventListener;
 try{
  context.document={createElement:()=>({}),head:{append(){}},documentElement:{classList:{toggle(){}},style:{setProperty(){}}}};
  context.window.addEventListener=()=>{};
  vm.runInContext(fs.readFileSync(path.join(__dirname,'tafel-markeringen-v208.js'),'utf8'),context,{filename:'tafel-markeringen-v208.js'});
 }finally{context.document=document;context.window.addEventListener=addEventListener;}
 context.document.addEventListener??=()=>{};
 context.document.documentElement??={addEventListener(){}};
 context.window.addEventListener??=()=>{};
 context.window.dispatchEvent??=()=>true;
 context.Event??=Event;
 return context;
};
