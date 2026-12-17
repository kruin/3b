'use strict';
const $=id=>document.getElementById(id);
const $$=selector=>Array.from(document.querySelectorAll(selector));
const titles={neus:'Neus',kop:'Kop',nek:'Nek',romp:'Romp',kruis:'Kruis',been:'Been'};
const bands={west:'West',noord:'Noord',oost:'Oost',zuid:'Zuid'};
const mainKeys=['VIER','VIJF','ZES','ZEVEN','ACHT'],baseKeys=[...mainKeys,'NEGEN'];
const names={measured:'Kruinmeting',basis:'Basiswaarde',calculated:'Berekend',estimate:'Schatting'};
const fmt=n=>Number.isFinite(n)?n.toLocaleString('nl-NL',{maximumFractionDigits:2}):'—';
const signed=n=>n>0?'+'+n:(n+'').replace('-','−');
const label=k=>k.replace('-','−').replace('HALF','HALF ');
const keyOf=(base,n)=>base+(n?(n>0?'+':'')+n:'');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let size='klein',mode='P',base='VIJF',offset=0,fan='VIJF',playing=false,progress=0,focused='',frame=0,lastTime=0,section='',resumeDialog=false,hold=0;
let anim=[],pathLength=0;
const model=()=>DATA[size],key=()=>mode==='P'?keyOf(base,offset):fan,track=()=>model().tracks[key()];
const variants=()=>[-2,-1,0,1,2,3].filter(n=>model().tracks[keyOf(base,n)]);
const parallel=()=>variants().map(n=>keyOf(base,n));
const series=()=>mode==='P'?parallel():mainKeys;
const halfKeys=()=>Object.keys(model().tracks).filter(k=>k.startsWith('HALF')).sort((a,b)=>model().tracks[a].points.neus.a.value-model().tracks[b].points.neus.a.value);
const isEstimate=(t,k)=>[t.points[k]?.v,t.points[k]?.a].some(p=>p?.kind==='estimate');
const visiblePart=(t,k)=>t.parts.find(p=>p.key===k);
const currentTarget=()=>track().points.neus.a.value;
const pointIn=(p,g)=>p&&p.x>=-g.d-.01&&p.x<=g.w+g.d+.01&&p.y>=-g.d-.01&&p.y<=g.h+g.d+.01;

let phased=true,phase=0;
function advancePhase(i){
 const count=track().parts.length;
 phase=(i+count)%count;
 refresh();
}
$('meerFasen').onclick=()=>{
 const open=document.body.classList.toggle('detailsOpen');
 $('meerFasen').setAttribute('aria-expanded',String(open));
 $('meerFasen').textContent=open?'Overzicht sluiten':'Alle fasen en waarden';
};
function oefen(open){
 $('opdracht').hidden=!open;
 $('zelf').setAttribute('aria-expanded',String(open));
 $('zelf').textContent=open?'Terug naar de uitleg':'Zelf proberen';
 if(!open)return;
 playback(false);
 if(document.body.classList.contains('detailsOpen'))$('meerFasen').click();
 const next=track().parts[phase+1];
 $('vraag').textContent='Op welke band komt de '+titles[next.key]+' aan?';
}
$('zelf').onclick=()=>oefen($('opdracht').hidden);
$('opdracht').onclick=e=>{
 const b=e.target.closest('[data-band]');
 if(!b||!phased||$('opdracht').hidden)return;
 const k=track().parts[phase+1].key;
 const a=track().points[k].a;
 const goed=b.dataset.band===a.band;
 advancePhase(phase+1);
 $('kijk').textContent=(goed?'Goed gezien! ':'Je koos '+bands[b.dataset.band]+'. ')+
 'De '+titles[k]+' komt aan op '+bands[a.band]+' '+fmt(a.value)+'. Volg de nieuwe lijn op tafel.';
 ($('zelf').hidden?$('next'):$('zelf')).focus({preventScroll:true});
};
function showPhase(t){
 oefen(false);
 $('zelf').hidden=!t.parts[phase+1]||t.parts[phase+1].key==='been';
 phase=Math.min(phase,t.parts.length-1);
 const part=t.parts[phase],k=part.key,point=t.points[k],a=point.a;
 const code='V5-'+(size==='klein'?'K':'G')+(phase+1);
 Kaart3B.mark(document.querySelector('.title'),code,'3b-demo.html',{maat:size,fase:k});
 const end=k==='been'?'Uitloop '+fmt(part.fraction*100)+'%':bands[a.band]+' '+fmt(a.value);
 const start=k==='neus'?'S · Benedenacquit':'V · '+(point.v?bands[point.v.band]+' '+fmt(point.v.value):'—');
 $('lesTitel').textContent=titles[k];
 $('kijk').textContent={
 neus:'Begin bij de speelbal. Volg de Neus vanaf het benedenacquit naar de lange band.',
 kop:'Volg de Kop naar de korte band. Waar komt de lijn op de stiplijn uit?',
 nek:'Volg de Nek naar de andere lange band. Je hebt nu lang, kort, lang gezien.',
 romp:'Schat eerst waar de Romp op Zuid uitkomt. Kijk dan naar de aankomst op de stiplijn.',
 kruis:'Volg het Kruis vanaf Zuid. Welk deel van het spoor kruist deze lijn?',
 been:'Volg het laatste stukje van het spoor. De tekening toont een deel van het Been.'
 }[k];
 $('uitkomst').textContent=(k==='been'?'':'Aankomst (A) · ')+end;
 $('naarLes').href='omgeving.html?deel=cursus#owner='+(new URLSearchParams(location.hash.slice(1)).get('owner')==='kruin'?'kruin':'user');
 $('naarLes').hidden=phase!==t.parts.length-1;
 $('phaseCount').innerHTML='Stap '+(phase+1)+' / '+t.parts.length;
 const offsets=$('offsets'),hasFocus=offsets.contains(document.activeElement);
 offsets.style.setProperty('--n',t.parts.length);
 offsets.classList.remove('words');offsets.setAttribute('aria-label','Fasen van VIJF');
 offsets.innerHTML=t.parts.map((p,i)=>'<button data-phase="'+i+'" class="'+(i<phase?'past':'')+'" aria-label="Fase '+(i+1)+' · '+titles[p.key]+'" aria-pressed="'+(i===phase)+'">'+titles[p.key].slice(0,3)+'<span>'+titles[p.key].slice(3)+'</span></button>').join('');
 if(hasFocus)offsets.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 $('refs').hidden=$('comparekey').hidden=true;
 $('akey').hidden=!$('aMarks').checked;
 $('lines').innerHTML=t.parts.map((p,i)=>{
  const x=t.points[p.key].a,run=p.key==='been';
  return '<button class="row '+(i<phase?'past':'')+'" '+(i>phase?'data-future':'')+' data-phase="'+i+'" aria-pressed="'+(i===phase)+'"><span>'+titles[p.key]+'</span><span class="band">'+(i>phase?'':run?'Uitloop':bands[x.band])+'</span><b>'+(i>phase?'…':run?fmt(100*p.fraction)+'%':fmt(x.value))+'</b></button>';
 }).join('');
 const stop=phase===t.parts.length-1&&k==='kruis'?' · Been ontbreekt op Groot.':'';
 if(stop)$('uitkomst').textContent+=stop;
 $('note').textContent=start+' · '+(k==='been'?'':'A · ')+end+stop;
 $('mobileState').textContent=titles[k]+' · '+end+stop;
 draw();
}
function refresh(reset=true){
 if(reset){progress=0;focused='';hold=0;lastTime=performance.now()}
 const t=track();
 $('track').textContent=label(key());if(!phased)Kaart3B.spoor(document.querySelector('.title'),'S',size,mode,key());
 document.querySelector('.title').classList.toggle('long',key().length>6);
 $$('[data-size]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.size===size));
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===(phased?'V':mode)));
 document.body.classList.toggle('phased',phased);$('next').title=phased?'Volgende fase':'Volgend spoor';$('prev').title=phased?'Vorige fase':'Vorig spoor';
 if(phased){$('source').textContent='VIJF · '+model().profile+' · 3B '+DATA.version;return showPhase(t)}
 $('offsets').setAttribute('aria-label','Stand');
 const P=mode==='P';
 $('description').textContent=P?'Het vertrekpunt verschuift. De richting van de Neus blijft gelijk.':'Het vertrekpunt blijft gelijk. De Neus draait om het benedenacquit.';
 $('baseLabel').textContent=P?'Basisspoor':'Waaierstand';
 $('base').setAttribute('aria-label',$('baseLabel').textContent);
 const opt=k=>'<option value="'+k+'">'+label(k)+'</option>';
 const choices=baseKeys.map(opt).join('')+(P?'':'<optgroup label="Halve sporen">'+halfKeys().map(opt).join('')+'</optgroup>');
 if($('base').innerHTML!==choices)$('base').innerHTML=choices;
 $('base').value=P?base:fan;
 const keys=P?parallel():mainKeys,offsets=$('offsets');
 offsets.style.setProperty('--n',keys.length);
 offsets.classList.toggle('words',!P);
 const prevFocus=offsets.contains(document.activeElement);
 offsets.innerHTML=keys.map((k,i)=>'<button data-key="'+k+'" title="'+label(k)+'" aria-pressed="'+(k===key())+'">'+(P?signed(variants()[i]):k)+'</button>').join('');
 if(prevFocus)offsets.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 $('refname').textContent=$('compare').checked?(P?'Parallel':'Waaier'):'Overige sporen';
 $('othername').textContent=P?'Waaier':'Parallel';
 $('refs').hidden=!($('other').checked||$('compare').checked);
 $('comparekey').hidden=!$('compare').checked;$('akey').hidden=!$('aMarks').checked;
 $('lines').innerHTML=Object.keys(titles).slice(0,5).map(k=>{
  const p=t.points[k].a,part=visiblePart(t,k);
  const hint=p?names[p.kind]+(part?'':' · alleen stiplijn'):'Geen waarde';
  return '<button class="row '+(p?'':'missing')+'" data-line="'+k+'" title="'+hint+'" aria-pressed="'+(k===focused)+'"><span>'+titles[k]+'</span><span class="band">'+(p?bands[p.band]:'—')+'</span><b>'+(p?.kind==='estimate'?'≈ ':'')+fmt(p?.value)+'</b></button>';
 }).join('');
 let notice='';
 if(focused){
  const {v,a,R}=t.points[focused];
  notice=visiblePart(t,focused)?(focused==='neus'?'Start '+signed(t.offset||0):'V '+fmt(v?.value))+' · A '+fmt(a?.value)+' · R '+fmt(R?.value)+'<br>'+titles[focused]+' A · '+(a?names[a.kind]:'onbekend'):
  titles[focused]+(a?' A is bekend. De lijn is onvolledig.':' is nog niet bepaald.');
 }else if(t.excluded||t.unavailable&&t.unavailable!=='been'){
  const last=t.parts.filter(p=>!p.separate).at(-1);
  notice='Baan tot '+titles[last.key]+'. '+(t.parts.some(p=>p.separate)?'Romp apart getekend.':'Vervolg onvolledig.');
 }else if(t.unavailable==='been')notice='Baan tot Kruis. Been ontbreekt.';
 if(t.parts.some(p=>isEstimate(t,p.key)))notice+=' ≈ Rekenvoorstel.';
 if(!focused&&t.points.neus.a.value>80)notice+=' West '+fmt(t.points.neus.a.value)+' ligt op het verlengde van de stiplijn.';
 if(t.clipped&&focused==='neus')notice+=' Start op het speelbare deel van de lijn.';
 $('note').innerHTML=notice;
 $('mobileState').textContent=focused?'':notice;
 $('source').innerHTML='<a href="https://github.com/kruin/3b/tree/1ef511ce4c3282055d82b11c8c1925c7e789a436" rel="noopener noreferrer" target="_blank">3B '+DATA.version+'</a> · 14 december 2026. De demonstratie gebruikt de gepubliceerde cursusberekeningen voor '+DATA.klein.profile+' en '+DATA.groot.profile+'.';
 draw();
}

function choose(k){
 if(mode==='P')offset=Number(k.slice(base.length)||0);
 else fan=k;
 refresh();
}
function next(delta){
 const seq=series(),i=seq.indexOf(key());
 let j=i+delta;
 if(i===-1){
  const aim=currentTarget();
  const exact=seq.findIndex(k=>model().tracks[k].points.neus.a.value>aim);
  j=(exact<0?seq.length:exact)+(delta<0?-1:0);
 }
 choose(seq[(j+seq.length)%seq.length]);
}
function selectMode(value){
 if(value===mode)return;
 // Keep the same aim on West when that target is in the other series.
 const aim=currentTarget(),find=seq=>seq.find(k=>model().tracks[k].points.neus.a.value===aim);
 if(value==='W')fan=find(baseKeys)||base;
 else {
  let match=find(parallel());
  if(!match){base=fan.startsWith('HALF')?'VIJF':fan;offset=0}
  else offset=Number(match.slice(base.length)||0);
 }
 mode=value;refresh();
}
function showValues(){
 const t=track();
 const value=p=>p?'<span class="'+p.kind+'">'+bands[p.band]+' '+fmt(p.value)+'</span><small>'+names[p.kind]+'</small>':'—';
 $('valuesTitle').textContent=label(key())+' · '+(size==='klein'?'Klein':'Groot');
 $('measurements').innerHTML='<p>'+model().profile+' · '+DATA.version+'</p><table><thead><tr><th>Lijn</th><th>V</th><th>A</th><th>R</th></tr></thead><tbody>'+
 Object.keys(titles).map(k=>{
  const {a,v,R}=t.points[k];
  return '<tr><th>'+titles[k]+'</th><td>'+(k==='neus'?'S '+signed(t.offset||0):value(v))+'</td><td>'+value(a)+'</td><td>'+fmt(R?.value)+'</td></tr>';
 }).join('')+'</tbody></table><p class="note">V en A liggen op de stiplijn. R is het berekende raakpunt op de aankomstband. De waarden zijn afgerond op maximaal twee decimalen. Een streepje betekent dat er geen bruikbare waarde is.</p><p class="note">Een basiswaarde is een openbare 3B-referentie zonder meetbevestiging. Alleen bevestigde metingen heten Kruinmeting. Schattingen komen uit de openbare berekening.</p>'+
 (t.parts.some(p=>p.key==='been')?'<p class="note">De uitloop op het Been volgt de cursusinstelling van '+fmt(100*visiblePart(t,'been').fraction)+'%. De bal bereikt de volgende band dus niet.</p>':'')+
 (t.clipped?'<p class="note">De nominale start ligt op de band. De animatie begint op het eerste speelbare deel van dezelfde Neus.</p>':'');
}

// Coordinates are stored in centimetres in the canonical 3B orientation.
function draw(){
 const t=track(),part=t.parts[phase];
 const view=window.paint3B({$:id=>phased&&['other','compare'].includes(id)?{checked:false}:$(id),model,track:phased?()=>({...t,parts:t.parts.slice(0,phase+1)}):track,key,mode,focused:phased?part.key:focused,parallel,series,mainKeys,titles,bands,label,fmt,distance,isEstimate,pointIn,visiblePart});
 if(view){({anim,pathLength}=view);if(phased){anim=anim.slice(-1);pathLength=distance(anim[0].from,anim[0].to);$('board').setAttribute('aria-label','VIJF · '+titles[part.key]+' · '+size)}section='';placeBall()}
}
function placeBall(){
 if(!anim.length)return;
 let length=progress*pathLength;
 for(const p of anim){
  const len=distance(p.from,p.to);
  if(length<=len||p===anim.at(-1)){
   const q=Math.min(1,length/len),x=p.from.x+(p.to.x-p.from.x)*q,y=p.from.y+(p.to.y-p.from.y)*q;
   $('cue').style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
   const curr=progress>0?p.key:'';
   if(section!==curr){
    if(!phased&&!focused&&curr){
     const aim=track().points[curr].a;
     $('mobileState').textContent=curr==='been'?'Uitloop · Been':titles[curr]+' A · '+bands[aim.band]+' '+fmt(aim.value);
    }else if(!phased&&!focused)$('mobileState').textContent=$('note').textContent;

    section=curr;
    $$('[data-line]').forEach(b=>b.classList.toggle('now',!focused&&b.dataset.line===curr));
   }
   $('progress').setAttribute('aria-valuetext',titles[p.key]+' · '+Math.round(100*progress)+'%');
   break;
  }
  length-=len;
 }
 $('progress').value=Math.round(progress*1000);
 $('progress').style.setProperty('--pos',progress*100+'%');
}
function tick(now){
 if(!playing)return;
 const dt=Math.max(0,Math.min(now-lastTime,350));lastTime=now;
 if(progress===1){
  hold+=dt;if(hold>=1400){if(phased)advancePhase(phase+1);else next(1)}
 }else{
  progress=Math.min(1,progress+dt/(Number($('tempo').value)*(phased?360:1000)));
  placeBall();
 }
 frame=requestAnimationFrame(tick);
}
function playback(yes){
 cancelAnimationFrame(frame);playing=yes;
 if(yes){
  oefen(false);
  if(focused){focused='';refresh(false)}
  if(progress===1&&hold===0)progress=0;
  lastTime=performance.now();frame=requestAnimationFrame(tick);
 }
 $('start').querySelector('use').setAttribute('href',yes?'#pause':'#play');
 $('start').querySelector('span').textContent=yes?'Pauze':progress>0&&progress<1?'Hervatten':'Afspelen';
}
function step(delta){if(phased)advancePhase(phase+delta);else next(delta);playback(playing)}
$('start').onclick=()=>playback(!playing);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('progress').oninput=e=>{
 progress=Number(e.target.value)/1000;hold=0;playback(false);
 if(focused){focused='';refresh(false)}else placeBall();
};
$('sizes').onclick=e=>{
 const b=e.target.closest('[data-size]');if(!b||b.dataset.size===size)return;
 size=b.dataset.size;refresh();playback(playing);
};
$('modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;const v=b.dataset.mode;if(v==='V'){phased=true;mode='P';base=fan='VIJF';offset=phase=0;refresh()}else if(phased){phased=false;mode=v;refresh()}else selectMode(v);playback(playing)};
$('base').onchange=e=>{if(mode==='P'){base=e.target.value;offset=0}else fan=e.target.value;refresh();playback(playing)};
$('offsets').onclick=e=>{if(phased)return jumpPhase(e);const b=e.target.closest('[data-key]');if(b){choose(b.dataset.key);playback(playing)}};
function jumpPhase(e){const b=e.target.closest('[data-phase]');if(!b)return;advancePhase(+b.dataset.phase);playback(false);if(e.currentTarget===$('lines'))$('lines').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
$('lines').onclick=e=>{
 if(phased)return jumpPhase(e);
 const b=e.target.closest('[data-line]');if(!b)return;
 playback(false);focused=focused===b.dataset.line?'':b.dataset.line;refresh(false);
 $('lines').querySelector('[data-line="'+b.dataset.line+'"]').focus({preventScroll:true});
};
$('compare').onchange=()=>refresh(false);
$('prefs').onchange=()=>refresh(false);
$$('[data-modal]').forEach(b=>b.onclick=()=>{
 resumeDialog=playing;playback(false);
 const d=$(b.dataset.modal);if(d.id==='values')showValues();d.showModal();
});
$$('dialog').forEach(d=>{
 d.querySelector('.dismiss').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const rect=d.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()}});
 d.onclose=()=>{if(resumeDialog)playback(true);resumeDialog=false};
});
function setFocus(on){
 document.body.classList.toggle('focus',on);
 $('full').setAttribute('title',on?'Sluit volledig scherm':'Volledig scherm');
 $('full').setAttribute('aria-label',$('full').title);
 $('full').querySelector('use').setAttribute('href',on?'#shrink':'#expand');
 window.scrollTo(0,0);
}
$('full').onclick=async()=>{
 const on=!document.body.classList.contains('focus');setFocus(on);
 try{if(on)await document.documentElement.requestFullscreen?.();else if(document.fullscreenElement)await document.exitFullscreen()}catch{} // Embedded views retain the page-filling fallback.
};
document.addEventListener('fullscreenchange',()=>setFocus(!!document.fullscreenElement));
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape'&&document.body.classList.contains('focus')){setFocus(false);return}
 if(e.target.matches('select,input'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
 if(e.code==='Space'&&!e.repeat&&(!e.target.closest('button')||e.target.closest('#start'))){e.preventDefault();playback(!playing)}
});
let startTouch=null;
$('stage').addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 startTouch={id:e.pointerId,x:e.clientX,y:e.clientY};$('stage').setPointerCapture(e.pointerId);
});
$('stage').addEventListener('pointercancel',()=>startTouch=null);
$('stage').addEventListener('pointerup',e=>{
 if(startTouch?.id!==e.pointerId)return;
 const dx=e.clientX-startTouch.x,dy=e.clientY-startTouch.y;startTouch=null;
 if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3)step(dx<0?1:-1);
 else if(Math.hypot(dx,dy)<9&&focused){focused='';refresh(false)}
});
document.addEventListener('visibilitychange',()=>{lastTime=performance.now()});
new ResizeObserver(draw).observe($('stage'));
const targetCard=Kaart3B.selection();
const params5=new URLSearchParams(location.search);
if(params5.has('fase')){
 size=params5.get('maat')==='groot'?'groot':'klein';
 phase=Math.max(0,track().parts.findIndex(p=>p.key===params5.get('fase')));
}
if(targetCard&&DATA[targetCard.size].tracks[targetCard.track]){
 phased=false;
 const k=targetCard.track,root=k.replace(/[+-]\d+$/,'');
 if(targetCard.mode==='W'&&root===k){size=targetCard.size;mode='W';fan=k}
 else if(targetCard.mode==='P'&&baseKeys.includes(root)){size=targetCard.size;base=root;offset=Number(k.slice(root.length)||0)}
}
refresh();
