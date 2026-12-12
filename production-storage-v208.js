/* Production storage: preserve native production keys; isolate the U course and volatile phone preview. */
(() => {
'use strict';
window.THREEB_PRODUCTION_TOOLS=true;
// These two display preferences are shared with the public band diagram.
const halfVisibilityKey='3b-halven-zichtbaar';
const halfColorKey='3b-zuid-halven-kleuren';
const bandDiagramKeys=new Set([halfVisibilityKey,halfColorKey,'3b-band-show-stipnummers']);
if(new URLSearchParams(location.search).get('desktopMobile')!=='1'||parent===window){
  try{
    const device=window.localStorage;
    const read=key=>{try{return JSON.parse(device.getItem(key))||{};}catch(_){return {};}};
    window.ThreeBHalfPreferences=Object.freeze({
      read:()=>({visibility:read(halfVisibilityKey),palette:read(halfColorKey)})
    });
  }catch(_){}
}
// A demo starts fresh and never reads or writes personal browser/authentication storage.
if(new URLSearchParams(location.search).get('demo')==='1'){window.THREEB_DEMO=true;window.THREEB_PRODUCTION_STORAGE=Object.freeze({storagePrefix:'3b:demo:',demo:true,spaceId:null,spaceLocked:false});for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{value:memory(),configurable:false});return;}

const userCoursePrefix='3b:u-course:',userCourse=new URLSearchParams(location.search).get('uCourse')==='1'&&new URLSearchParams(location.hash.slice(1)).get('owner')==='user';
const space=window.ThreeBUserSpace,spaceId=space?.id,spaceScope=new URL('.',location.href).pathname;
const sessionKey='3b-account-session-v2:https://kxeifjlsvzhseddfhucd.supabase.co:'+spaceScope;
const matchesSpace=()=>{for(const store of [window.sessionStorage,window.localStorage]){try{const session=JSON.parse(store.getItem(sessionKey));if(session?.user?.id)return session.user.id===spaceId;}catch(_){}}return false;};
const spaceLocked=Boolean(space&&(space.portal||space.invalid||spaceId&&!matchesSpace()));
const recoveryCourse=userCourse&&new URLSearchParams(location.search).get('herstel')==='cursus';
const testUser=new URLSearchParams(location.search).get('testUser')==='klk'&&new URLSearchParams(location.hash.slice(1)).get('owner')==='user',testPrefix='3b:u-test-klk:',isolatedUser=userCourse||testUser||Boolean(spaceId),selectedPrefix=recoveryCourse?'3b:herstelcursus-v1:'+(spaceId||'user')+':':testUser?testPrefix:spaceId?'3b:u-space:'+spaceId+':':userCourse?userCoursePrefix:'';
window.THREEB_PRODUCTION_STORAGE=Object.freeze({storagePrefix:selectedPrefix,recoveryCourse,testUser:testUser?'klk':null,spaceId:spaceId||null,spaceLocked});
  function isolated(native,kind) {
    const prefix=selectedPrefix;
    const owns=k=>!bandDiagramKeys.has(k)&&k.startsWith(prefix)&&(prefix?true:k.startsWith('3b-'))&&(isolatedUser||!k.startsWith(userCoursePrefix)&&!k.startsWith(testPrefix)&&!k.startsWith('3b:test3b:')&&!k.startsWith('3b:u-space:')&&!k.startsWith('3b:herstelcursus-v1:'));
    native=kind==='localStorage'&&new URLSearchParams(location.hash.slice(1)).get('owner')!=='kruin'&&window.ThreeBWorkingCopy?window.ThreeBWorkingCopy.create(native,{prefix,owns}):window.ThreeBQuotaStorage?.wrap(native,{kind,prefix})||native;
    const keys=()=>Array.from({length:native.length},(_,i)=>native.key(i)).filter(k=>k&&!bandDiagramKeys.has(k)&&k.startsWith(prefix)&&(isolatedUser||!k.startsWith(userCoursePrefix)&&!k.startsWith(testPrefix)&&!k.startsWith('3b:test3b:')&&!k.startsWith('3b:u-space:')&&!k.startsWith('3b:herstelcursus-v1:')));
    return Object.freeze({
      get length(){return keys().length;},
      key(i){return keys()[i]?.slice(prefix.length)??null;},
      getItem(k){return native.getItem(prefix+String(k));},
      setItem(k,v){native.setItem(prefix+String(k),String(v));},
      removeItem(k){native.removeItem(prefix+String(k));},
      clear(){for(const k of keys())native.removeItem(k);}
    });
  }
  let preview=null;
  if(new URLSearchParams(location.search).get('desktopMobile')==='1'&&parent!==window){try{preview=parent.ThreeBDesktopMobilePreview?.snapshot||null;}catch(_){} }
  function memory(seed={}){const values=new Map(Object.entries(seed));return Object.freeze({get length(){return values.size;},key(i){return [...values.keys()][i]??null;},getItem(k){return values.get(String(k))??null;},setItem(k,v){values.set(String(k),String(v));},removeItem(k){values.delete(String(k));},clear(){values.clear();}});}
  // A preview never reads or writes native storage, and always starts as User.
  if(preview){document.addEventListener('click',e=>{if(e.target.closest?.('a[href]')){e.preventDefault();e.stopImmediatePropagation();}},true);document.addEventListener('submit',e=>e.preventDefault(),true);window.THREEB_DESKTOP_MOBILE_PREVIEW=true;const state=JSON.parse(JSON.stringify(preview.state));state.basis={id:'desktop-mobile-preview',label:'Tijdelijke telefoonweergave',config:preview.config,values:preview.values};state.ui.explanationOpen=false;Object.defineProperty(window,'localStorage',{value:memory({...Object.fromEntries(Object.entries(preview.courseProgress||{}).filter(([key])=>/^3b-vijf-course-progress-v2(?::(?:VIJF|VIER|ZES|ZEVEN|ACHT))?$/.test(key))),'3b-canonical-west-v2':JSON.stringify(state)}),configurable:false});Object.defineProperty(window,'sessionStorage',{value:memory(),configurable:false});}
  else {
    // Share only the U login across the ordinary table and the isolated U course.
    // The course never receives raw access to Kruin's native browser storage.
    const nativeLocal=window.localStorage,nativeTab=window.sessionStorage;
    const scope=new URL('.',location.href).pathname;
    const allowed=k=>/^3b-account-(?:session-v[12]|storage-v2):https:\/\/[a-z0-9]+\.supabase\.co:/.test(k)&&
      (k.endsWith(':'+scope)||k.endsWith(':'+scope+'index.html'));
    const authOnly=native=>Object.freeze({
      getItem(k){if(!allowed(String(k)))throw Error('Alleen aanmeldopslag is hier beschikbaar.');return native.getItem((testUser?testPrefix+'auth:':'')+String(k));},
      setItem(k,v){if(!allowed(String(k)))throw Error('Alleen aanmeldopslag is hier beschikbaar.');native.setItem((testUser?testPrefix+'auth:':'')+String(k),String(v));},
      removeItem(k){if(!allowed(String(k)))throw Error('Alleen aanmeldopslag is hier beschikbaar.');native.removeItem((testUser?testPrefix+'auth:':'')+String(k));}
    });
    window.addEventListener?.('storage',event=>{if(!spaceId||event.key!==sessionKey)return;const who=raw=>{try{return JSON.parse(raw)?.user?.id;}catch(_){return null;}};if(who(event.oldValue)!==who(event.newValue))location.reload();});
    window.addEventListener?.('threeb-course-signed-out',()=>{if(spaceId)location.reload();});
    window.THREEB_ACCOUNT_STORAGE=Object.freeze({device:authOnly(nativeLocal),tab:authOnly(nativeTab)});
    for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{value:spaceLocked?memory():isolated(window[name],name),configurable:false});
  }
})();
