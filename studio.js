(()=>{
'use strict';
const params=new URLSearchParams(location.search);
if(params.has('demo')||params.has('online'))return;
const css=document.createElement('link');css.rel='stylesheet';css.href='studio.css?v=aca403cb77dd';document.head.append(css);
const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
const titles={neus:'Neus',kop:'Kop',nek:'Nek',romp:'Romp',kruis:'Kruis',been:'Been'};
const bands={west:'West',noord:'Noord',oost:'Oost',zuid:'Zuid'};
const keys=['VIER','VIJF','ZES','ZEVEN','ACHT'],fmt=n=>Number.isFinite(n)?n.toLocaleString('nl-NL',{maximumFractionDigits:2}):'—';
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const q=(n,s)=>n.querySelector(s),id=k=>document.getElementById(k);
const rows=(node,sel,handler)=>node.querySelectorAll(sel).forEach(b=>b.onclick=()=>handler(b));
const tableSwitch='<div class="sPair"><button data-size="klein">Klein</button><button data-size="groot">Groot</button></div>';
const selectSize=(node,t)=>node.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.size===t));
const controls='<div class="sPlayer"><button class="sPlay">Afspelen</button><input aria-label="Positie van de bal" type="range" min="0" max="1000" value="0"><select aria-label="Tempo"><option value="6">Zeer traag</option><option value="3.6" selected>Langzaam</option><option value="1.8">Normaal</option></select></div>';
let directPhases=params.get('fasen')==='1';
function openRequested(button){
 if(!directPhases)return;
 directPhases=false;
 requestAnimationFrame(()=>{if(button.closest('dialog[open]')&&!document.querySelector('#personalAccount[open]'))button.click()});
}
let adapter,course,lessonHandle=0,auto=false,waiting=null;
function convert(data){
 const g=data.geometry,points={};
 for(const [k,p] of Object.entries(data.route)){
  const mark=v=>{if(!Number.isFinite(v?.value))return null;return {...v,xy:SpoorGeometry.point(v,g)}};
  points[k]={a:mark(p.to),v:mark(p.from)};
 }
 const parts=data.journey.length?[...data.journey]:data.neusPart?[data.neusPart]:[];
 if(data.rompPart&&!parts.some(p=>p.key==='romp'))parts.push({...data.rompPart,separate:true});
 if(parts[0]?.from.y>g.heightCm-g.inset){
  const p=parts[0],f=(p.from.y-g.heightCm+g.inset+.5)/(p.from.y-p.to.y);
  parts[0]={...p,from:{x:p.from.x+(p.to.x-p.from.x)*f,y:g.heightCm-g.inset-.5}};
 }
 return Zuid3B.display({points,parts});
}
function paint(node,data,t,options={}){
 const geom=data.geometry,g={w:geom.widthCm,h:geom.heightCm,d:geom.dotOffsetCm,r:data.radiusCm,profile:data.tableLabel,tracks:options.refs||{}};
 const board=q(node,'svg'),cue=q(node,'.sCue'),settings={board,cue,stips:{checked:true},aMarks:{checked:true},names:{checked:true},other:{checked:!!options.refs},halves:{checked:!!options.half}};
 const view=window.paint3B({south:Zuid3B.role(options.focus,t.points[options.focus]?.a?.band),$:k=>settings[k]||{checked:false},track:()=>t,key:()=>data.track,model:()=>g,mode:options.mode||'P',series:()=>Object.keys(g.tracks),parallel:()=>[],mainKeys:[],titles,bands,label:k=>k,fmt,distance:dist,focused:options.focus||'',isEstimate:(r,k)=>[r.points[k]?.a,r.points[k]?.v].some(p=>p?.source==='estimate'),pointIn:p=>p&&p.x>=-g.d&&p.x<=g.w+g.d&&p.y>=-g.d&&p.y<=g.h+g.d,visiblePart:(r,k)=>r.parts.find(p=>p.key===k)});
 if(!view)return;
 cue.hidden=!view.anim.length;
 return (part,f)=>{
  const current=options.focus||t.parts[part]?.key;
  view.showSouth(Zuid3B.role(current,t.points[current]?.a?.band));
  const p=view.anim[part];if(!p)return;
  cue.style.transform='translate3d('+(p.from.x+(p.to.x-p.from.x)*f)+'px,'+(p.from.y+(p.to.y-p.from.y)*f)+'px,0) translate(-50%,-50%)';
 };
}
const field='<svg role="img"></svg><i class="sCue"></i>';
function stopCourse(){cancelAnimationFrame(lessonHandle);clearTimeout(waiting);waiting=null}
function lesson(c){
 stopCourse();course=c;
 const {d,stage,info,data,index,active}=c;
 d.classList.toggle('sLesson',active);
 if(!active){auto=false;return}
 const p=data.journey[index];if(!p)return;
 let board=q(stage,'.sBoard'),tools=q(info,'.sTools');
 if(!board){
  board=el('div','sBoard',field);stage.append(board);
  tools=el('div','sTools','<div class="sTop"><strong></strong>'+tableSwitch+'</div><div class="sSteps"></div>'+controls+'<label class="sAuto"><input type="checkbox"> Lijnen automatisch doorlopen</label><div class="sRead"></div>');
  tools.append(el('button','openPhases','Plan en resultaat'));
  info.append(tools);
  new ResizeObserver(()=>{if(course.active&&d.open)course.repaint?.()}).observe(board);
 }
 const phases=q(tools,'.openPhases');
 phases.onclick=()=>{
  auto=false;stopCourse();if(c.state().running)c.toggle();
  lesson(c);openPlan3B(data,p.key,'Cursus');
 };
 openRequested(phases);
 const t=convert(data);t.parts=t.parts.slice(0,index+1);
 q(tools,'strong').textContent='Lijn '+(index+1)+' van '+data.journey.length;
 selectSize(tools,data.table);rows(tools,'[data-size]',b=>{if(data.table!==b.dataset.size)c.change(b.dataset.size)});
 q(tools,'.sSteps').innerHTML=data.journey.map((v,i)=>'<button data-step="'+i+'" aria-pressed="'+(i===index)+'">'+titles[v.key]+'</button>').join('');
 rows(tools,'[data-step]',b=>c.go(+b.dataset.step));
 const {a,v}=t.points[p.key],measured=a?.measurement&&a.source!=='estimate';
 const point=x=>x?bands[x.band]+' '+fmt(x.value):'—';
 q(tools,'.sRead').innerHTML='<div>Vertrek · V<b>'+(p.key==='neus'?'Acquit':point(v))+'</b></div><div>'+(p.runOut?'Uitloop':'Aankomst · A')+'<b>'+(p.runOut?fmt(p.fraction*100)+'%':point(a))+'</b></div><small>'+(p.runOut?'De bal stopt vóór de band.':!a?'A ontbreekt':a.source==='estimate'?'A · Schatting':measured?'A · Kruinmeting':a.status==='calculated'?'A · Berekend':'A · Basiswaarde')+'</small>';
 const play=q(tools,'.sPlay'),slider=q(tools,'input[type=range]'),check=q(tools,'input[type=checkbox]');
 check.checked=auto;check.onchange=()=>{auto=check.checked;if(!auto){clearTimeout(waiting);waiting=null}};
 play.onclick=()=>{if(waiting!==null){check.checked=auto=false;clearTimeout(waiting);waiting=null}else c.toggle()};
 slider.oninput=()=>{check.checked=auto=false;clearTimeout(waiting);waiting=null;c.seek(+slider.value/1000)};
 q(tools,'select').onchange=()=>{if(c.state().running){c.toggle();c.toggle()}};
 c.repaint=()=>{c.place=paint(board,data,t,{focus:p.key});c.place?.(index,c.state().progress)};
 c.repaint();
 function sync(){
  if(c!==course||!d.open||!d.classList.contains('sLesson'))return;
  const {running,progress}=c.state();
  c.place?.(index,progress);
  slider.value=Math.round(progress*1000);
  if(auto&&!running&&progress===1&&waiting===null){
   waiting=setTimeout(()=>{waiting=null;if(c===course&&d.open&&auto&&!document.hidden&&!document.querySelector('dialog[open]:not(#lklLesson1)'))c.go((index+1)%data.journey.length)},1600);
  }
  const title=running||waiting!==null?'Pauze':progress>=1?'Opnieuw':progress?'Hervatten':'Afspelen';
  if(play.textContent!==title)play.textContent=title;
  lessonHandle=requestAnimationFrame(sync);
 }
 lessonHandle=requestAnimationFrame(sync);
}
function mount(){
 const root=el('dialog','sDesk',`<div class="sLeft"><div class="sTop"><h1></h1>${tableSwitch}</div><div class="sBoard">${field}</div>
 <div class="sLegend"><span></span><label><input type="checkbox" class="sHalf"> Halve stippen</label></div>
 ${controls}<div class="sNav"><button class="sPrev">Vorige</button><label><input type="checkbox" class="sCycle"> Automatisch</label><button class="sNext">Volgende</button></div></div>
 <section class="sRight"><div class="sPair"><button data-series="P">Parallel (P)</button><button data-series="W">Waaier (W)</button></div>
 <div class="sTop"><label for="sBase">Basisspoor</label><select id="sBase"></select></div><div class="sSteps"></div>
 <div class="sTop"><h2>Mijn metingen</h2><b class="sCount"></b></div>
 <button class="sEdit">Mijn spoor bewerken</button><div class="sMeasure"></div><p class="sHint"></p><button class="sAccount">Mijn tafels · bewaren en versies</button>
 <details class="sSecondary"><summary>Meer</summary><button class="openPhases">Plan en resultaat</button><button class="sNative">Volledige werktafel</button></details></section>`);
 document.body.append(root);root.setAttribute('aria-label','Eigen tafel · LKL');
 const back=el('button','sBack','Sporenoverzicht');document.body.append(back);
 const get=s=>q(root,s),board=get('.sBoard'),slider=get('input[type=range]'),play=get('.sPlay'),cycle=get('.sCycle'),baseSelect=get('#sBase');
 let sel=adapter.courseSelection(),size=sel.table,track=sel.track,mode='P',base,ref,display,own,part,focus='',fraction=0,frame,playing=false,last,delay=0,mover,cache=new Map(),ownView=false;
 const read=k=>{const key=size+k;if(!cache.has(key))cache.set(key,adapter.lesson1Data(k,size));return cache.get(key)};
 const family=k=>k.replace(/[+-]\d+$/,'');
 const series=()=>mode==='P'?adapter.editorTracks().filter(k=>family(k)===base).sort((a,b)=>Number(a.slice(base.length))-Number(b.slice(base.length))):keys;
 const format=k=>k.replace('-','−');
 function update(){
  let path=display.parts.filter(p=>!p.separate);
  const lengths=path.map(p=>dist(p.from,p.to));let left=fraction*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<path.length;i++){if(left<=lengths[i]||i===path.length-1){mover?.(i,Math.min(1,left/(lengths[i]||1)));part=path[i].key;break}left-=lengths[i]}
  slider.value=Math.round(fraction*1000);
  for(const b of root.querySelectorAll('[data-line]'))b.classList.toggle('current',b.dataset.line===(focus||part));
 }
 function draw(){
  if(!root.open||!ref)return;
  const refs=Object.fromEntries(series().filter(k=>k!==track).map(k=>[k,convert(read(k))]));
  mover=paint(board,ref,display,{refs,mode,focus,half:get('.sHalf').checked});update();
 }
 function stop(){cancelAnimationFrame(frame);playing=false;play.textContent=fraction>0&&fraction<1?'Hervatten':'Afspelen'}
 function run(){
  if(playing){stop();return}
  if(fraction>=1)fraction=0;
  if(focus){focus='';draw()}
  playing=true;play.textContent='Pauze';last=performance.now();
  function tick(now){
   if(!root.open){stop();return}
   const dt=Math.min(200,now-last);last=now;
   fraction=Math.min(1,fraction+dt/(+get('.sPlayer select').value*3000));update();
   if(fraction===1){
    if(!cycle.checked){stop();return}
    delay+=dt;if(delay>=1400){step(1);return}
   }
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function refresh(){
  const was=playing;stop();fraction=delay=0;focus='';if(mode==='P')base=family(track);
  ref=read(track);own=adapter.courseMeasurementStatus(track,size);
  const personal=own.complete?adapter.personalLessonData(track,size):null;
  const usable=!!personal?.journey.length;
  display=convert(ownView&&usable?personal:ref);
  const choices=series();
  get('h1').textContent='Spoor '+format(track);Kaart3B.spoor(get('h1'),'T',size,mode,track);
  selectSize(root,size);
  root.querySelectorAll('[data-series]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.series===mode));
  baseSelect.innerHTML=[...keys,'NEGEN'].map(k=>'<option>'+k+'</option>').join('');baseSelect.value=mode==='P'?base:track;baseSelect.disabled=mode==='W';
  get('.sSteps').innerHTML=choices.map(k=>'<button data-track="'+k+'" aria-pressed="'+(track===k)+'">'+(mode==='P'?format(k.slice(base.length)||'0'):k)+'</button>').join('');
  rows(root,'[data-track]',b=>{track=b.dataset.track;refresh()});
  const total=Object.values(own.checks).filter(Boolean).length;
  get('.sCount').textContent=total+' / 3 lijnen';
  get('.sLegend span').textContent=(ownView&&usable?'Mijn spoor':'Kruins voorbeeld')+' · '+(size==='klein'?'Klein':'Groot')+' · LKL';
  const val=p=>Number.isFinite(p?.value)?(p.source==='estimate'?'≈ ':'')+fmt(p.value):'—';
  const refRoute=ref.route;
  get('.sMeasure').innerHTML='<div><span>Stiplijn</span><span>Kruin</span><span>Eigen</span></div>'+[['neus','to'],['kop','to'],['romp','from'],['romp','to']].map(([k,side])=>{
   const p=own.route[k]?.[side],manual=p&&ThreeBValueOrigin.kind(p)==='manual'&&(adapter.inputOwner()==='kruin'||p.inputOwner==='user'||p.editOwner==='user'||p.source==='user')&&Number.isFinite(p.value);
   return '<button data-line="'+k+'"><span>'+titles[k]+(side==='from'?' V':' A')+'<small>'+(bands[refRoute[k]?.[side]?.band]||'')+'</small></span><b>'+val(Zuid3B.read(refRoute[k]?.[side],k,side==='from'))+'</b><b>'+(manual?((p.band!==refRoute[k]?.[side]?.band?bands[p.band]+' ':'')+val(Zuid3B.read(p,k,side==='from'))):'—')+'</b></button>';
  }).join('')+(usable?'<button class="sSwap">'+(ownView?'Toon Kruins voorbeeld':'Toon mijn spoor')+'</button>':'');
  if(usable)get('.sSwap').onclick=()=>{ownView=!ownView;refresh()};
  rows(root,'[data-line]',b=>{stop();focus=focus===b.dataset.line?'':b.dataset.line;draw()});
  get('.sHint').textContent=(usable?'Wissel tussen je eigen spoor en Kruins voorbeeld.':!own.checks.romp?'Meet eerst Romp V en A.':!own.checks.kop?'Meet nu Kop A.':!own.checks.neus?'Leg nu Neus A vast.':'Je metingen vormen nog geen aaneengesloten baan.')+(ref.excluded||ref.unavailable?' Bij Kruin ontbreekt een deel van het spoor.':'')+(track==='NEGEN'?' ≈ is een schatting.':'');
  draw();if(was)run();
 }
 function step(dir){const a=series();track=a[(a.indexOf(track)+dir+a.length)%a.length];refresh()}
 let destination=Kaart3B.selection();function show(){
  if(document.querySelector('dialog[open]'))return;
  sel=adapter.courseSelection();size=sel.table;track=adapter.editorTracks().includes(sel.track)?sel.track:'VIJF';mode='P';cache.clear();ownView=true;
  if(destination&&adapter.editorTracks().includes(destination.track)&&(destination.mode==='P'||keys.includes(destination.track))){size=destination.size;mode=destination.mode;track=destination.track;base=family(track);ownView=false}destination=null;
  root.showModal();refresh();if(directPhases)get('.sSecondary').open=true;openRequested(get('.openPhases'));
 }
 function exit(edit){
  stop();root.close();adapter.selectEditorTable(size);adapter.selectEditorTrack(track);
  if(edit)window.openThreeBSpoorScreen({own:true,table:size,track,line:focus||'romp',recenter:true});
 }
 rows(root,'[data-size]',b=>{size=b.dataset.size;refresh()});
 rows(root,'[data-series]',b=>{if(mode===b.dataset.series)return;mode=b.dataset.series;const aim=ref.route.neus.to.value;track=series().find(k=>read(k).route.neus.to.value===aim)||(mode==='W'?'VIJF':base);refresh()});
 baseSelect.onchange=()=>{track=baseSelect.value;refresh()};
 get('.openPhases').onclick=()=>{
  stop();const personal=ownView&&own.complete?adapter.personalLessonData(track,size):null;
  openPlan3B(personal?.journey.length?personal:ref,focus||part,'Eigen tafel');
 };
 get('.sNext').onclick=()=>step(1);get('.sPrev').onclick=()=>step(-1);
 get('.sHalf').onchange=draw;play.onclick=run;
 slider.oninput=()=>{fraction=+slider.value/1000;delay=0;stop();update()};
 get('.sEdit').onclick=()=>exit(true);get('.sNative').onclick=()=>exit(false);const account=get('.sAccount');account.hidden=adapter.inputOwner()==='kruin'||!window.openThreeBPersonalAccount;account.onclick=()=>{exit(false);window.openThreeBPersonalAccount?.()};
 root.oncancel=e=>{e.preventDefault();exit(false)};
 back.onclick=show;
 root.onkeydown=e=>{if(e.target.matches('input,select'))return;if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}};
 let start;
 board.onpointerdown=e=>{start=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId)};
 board.onpointerup=e=>{if(start&&Math.abs(e.clientX-start[0])>40&&Math.abs(e.clientY-start[1])<Math.abs(e.clientX-start[0]))step(e.clientX<start[0]?1:-1);start=null};
 new ResizeObserver(draw).observe(board);
 if(sel.pattern==='lkl'&&sel.mode!=='beide'&&sel.direction==='west')show();
}
window.studio3B={lesson,bind(a){adapter=a;if(params.has('studio'))queueMicrotask(mount)},duration(d){return d.classList.contains('sLesson')?Number(q(d,'.sTools select')?.value||3.6)*1000:1800}};
})();
