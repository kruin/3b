/* Startup recovery keeps the original table snapshot; no authentication data is exported. */
(() => {
 'use strict';
 const version='v208-r198',params=new URLSearchParams(location.search),owner=new URLSearchParams(location.hash.slice(1)).get('owner'),key='3b-canonical-west-v2';
 if(owner==='kruin')return;
 let snapshot=null;try{snapshot=localStorage.getItem(key);}catch(_){}
 let ready=false,failed=false,problem='',timer,dialog;
 const stamp=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date()).replace(/[ :]/g,'-');
 const context=()=>{try{return JSON.parse(snapshot)?.ui?.pattern||'alle-sporen';}catch(_){return 'onleesbare-kopie';}};
 const reserveName='3b-reserve-'+stamp()+'-browsertafel-'+context()+'-'+version+'-voor-opstartherstel';
 const route=course=>{const u=new URL(window.THREEB_TEST_ENVIRONMENT?'https://kruin.github.io/3b/':'./',location.href);u.searchParams.set('v',version);u.hash='owner=user';if(course){u.searchParams.set('cursus','waaier');u.searchParams.set('uCourse','1');u.searchParams.set('herstel','cursus');if(window.ThreeBUserSpace?.id)u.searchParams.set('ruimte',window.ThreeBUserSpace.id);}else u.searchParams.set('demo','1');return u.href;};
 function show(error){
  if(ready||failed||owner==='kruin')return;window.ThreeBWorkingCopy?.presented();failed=true;clearTimeout(timer);problem=error?.message||String(error||'Het opstarten is niet voltooid.');
  if(snapshot!==null)try{localStorage.setItem(reserveName,snapshot);}catch(_){}
  const mount=()=>{if(ready||dialog)return;dialog=document.createElement('dialog');dialog.id='startupRecovery';dialog.setAttribute('aria-labelledby','startupRecoveryTitle');dialog.innerHTML='<h1 id="startupRecoveryTitle">De Waaier kon niet starten</h1><p>Je bestaande tafel wordt niet gewist. Je kunt de demo openen of de cursus in een aparte herstelkopie starten.</p><nav><a data-demo>Open demo</a><a data-course>Start cursus · herstelkopie</a><button type="button" data-retry>Opnieuw laden</button></nav><p data-backup-note></p><button type="button" data-download>Download browserreservekopie</button><details><summary>Technische melding</summary><pre></pre></details><small>'+version+'</small>';
   dialog.querySelector('[data-demo]').href=route(false);dialog.querySelector('[data-course]').href=route(true);dialog.querySelector('pre').textContent=problem;
   dialog.querySelector('[data-backup-note]').textContent=snapshot===null?'Er was in deze browserweergave geen tafelkopie om te bewaren.':'De oorspronkelijke browserkopie is apart gehouden. De herstelcursus vervangt je tafels en eerdere lesvoortgang niet.';
   dialog.querySelector('[data-download]').hidden=snapshot===null;dialog.querySelector('[data-download]').onclick=()=>{const blob=new Blob([snapshot],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=reserveName+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
   dialog.querySelector('[data-retry]').onclick=()=>{const u=new URL(location.href);u.searchParams.set('v',version);u.searchParams.set('herstart',Date.now().toString());location.replace(u.href);};
   document.body.append(dialog);dialog.addEventListener('cancel',e=>e.preventDefault());dialog.showModal();
  };if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
 window.ThreeBStartup=Object.freeze({capture(){if(!failed)try{snapshot=localStorage.getItem(key);}catch(_){}},ready(){ready=true;window.ThreeBWorkingCopy?.presented();clearTimeout(timer);dialog?.close();},failed:show});
 window.addEventListener('unhandledrejection',e=>show(e.reason));
 window.addEventListener('error',e=>{if(e.error)show(e.error);else if(e.target?.tagName==='SCRIPT')show(new Error('Een appbestand kon niet laden: '+new URL(e.target.src).pathname.split('/').pop()));},true);
 function watch(){timer=setTimeout(()=>{if(!ready)show(new Error('De app heeft het opstarten niet binnen 12 seconden voltooid.'));},12000);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
 const style=document.createElement('style');style.textContent='body #startupRecovery[open]{display:block!important;box-sizing:border-box;width:min(620px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;padding:20px;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;font:17px/1.5 system-ui}#startupRecovery::backdrop{background:#0007}#startupRecovery h1{font-size:25px;line-height:1.2}#startupRecovery nav{display:flex;flex-wrap:wrap;gap:8px}#startupRecovery a,#startupRecovery button{min-height:44px;display:inline-flex;align-items:center;font:inherit;padding:8px 12px;color:#173b30;background:white;border:1px solid #78988b;border-radius:7px;text-decoration:none}#startupRecovery a[data-course]{background:#176f4f;color:white}#startupRecovery pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}#startupRecovery summary{min-height:44px;cursor:pointer}#startupRecovery [hidden]{display:none!important}';document.head.append(style);
})();
