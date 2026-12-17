(()=>{
'use strict';
const params=new URLSearchParams(location.search);
const tracks=['VIER','VIJF','ZES','ZEVEN','ACHT','NEGEN'];
const short=t=>String(t).replace(/VIER|VIJF|ZES|ZEVEN|ACHT|NEGEN/g,x=>String(tracks.indexOf(x)+4)).replace('HALF','H');
const codes=['D01','D02','D03','D04','D05','D06','D07','D08','D09','D10','D11','D12','D13','D14'];
const style=document.createElement('style');
style.textContent='body :is(#guidedDemo,#lklLesson1,#meetsysteemIntro,#explanationCarousel,dialog.sDesk,.title) button.kaartID,body button.kaartID.kaartID{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;max-width:100%!important;min-width:0!important;min-height:26px!important;height:auto!important;margin:0 0 0 5px!important;padding:4px 7px!important;border-radius:6px!important;border:1px solid #508b83!important;background:#123b39!important;color:#bcfff0!important;font:600 13px/1.2 monospace!important;vertical-align:middle!important;white-space:nowrap!important;cursor:copy!important;letter-spacing:0!important}body .kaartMelding{position:fixed;inset:auto 50% 14% auto;transform:translateX(50%);width:max-content;max-width:90vw;padding:10px 14px;border-radius:9px;color:white;background:#143c37;font:600 15px system-ui;pointer-events:none;z-index:99999}';
document.head.append(style);
function mark(parent,code,path,parts={},before=false){
 if(!parent)return;
 const b=parent.querySelector('.kaartID')||document.createElement('button');
 b.type='button';b.onpointerdown=e=>e.stopPropagation();b.onpointerup=e=>e.stopPropagation();b.className='kaartID';b.textContent=code;b.dataset.kaart=code;
 b.title='Kopieer kaart-ID'+(path?' en link':'')+' · '+code;b.setAttribute('aria-label',b.title);
 if(!b.parentNode)before?parent.prepend(b):parent.append(b);
 b.onclick=async e=>{
  e.stopPropagation();e.preventDefault();
  const u=new URL(path||'./',location.href);
  u.search=new URLSearchParams({...parts,kaart:code});u.hash='';
  const message='3B v208-r214 · '+code+(path?'\n'+u.href:'');
  try{await navigator.clipboard.writeText(message)}catch{window.prompt('Kopieer deze kaartverwijzing',message);return}
  const box=b.closest('dialog[open]')||document.fullscreenElement||document.body;
  box.querySelector('.kaartMelding')?.remove();
  const note=document.createElement('div');note.className='kaartMelding';note.setAttribute('role','status');note.textContent=code+(path?' · Link gekopieerd':' · ID gekopieerd');box.append(note);setTimeout(()=>note.remove(),1950)
 };
}
function spoor(parent,type,size,mode,track){
 const code=type+'-'+(size==='groot'?'G':'K')+'-'+mode+short(track);
 mark(parent,code,type==='S'?'3b-demo.html':'./',{...(type==='T'?{entry:'table',studio:1}:{}),maat:size,reeks:mode,spoor:track})
}
function selection(){
 if(!params.has('kaart'))return;
 const size=params.get('maat'),mode=params.get('reeks'),track=params.get('spoor')||'';
 if(['klein','groot'].includes(size)&&['P','W'].includes(mode)&&/^(HALF)?(VIER|VIJF|ZES|ZEVEN|ACHT|NEGEN)([+-][123])?$/.test(track))return {size,mode,track}
}
function lesson(parent,course,l,i,part,size){
 const id='C'+short(course)+'-'+String(l).padStart(2,'0')+'-'+(part?short(part).toUpperCase():String(i+1).padStart(2,'0'))+(size==='groot'?'-G':'-K');
 mark(parent,id,'./',{cursus:'les',leerspoor:course,les:l,stap:i,maat:size,uCourse:1})
}
window.Kaart3B={mark,codes,spoor,selection,lesson};
})();