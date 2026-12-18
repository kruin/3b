(()=>{
'use strict';
const bands={west:'West',noord:'Noord',oost:'Oost',zuid:'Zuid'};
const fmt=(v,n=2)=>v.toLocaleString('nl-NL',{maximumFractionDigits:n});
const svgTag=(tag,attrs)=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>';
const range=(key,title,min,max,step,v)=>`<label class="kr">${title}<output></output><input aria-label="${title}" id="k${key}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
window.openKlos3B=({sources,reference,red,targets,kind,mode})=>{
 if(document.querySelector('#klos3b'))return;
 const d=document.createElement('dialog');d.id='klos3b';d.setAttribute('aria-label','Klosproef');
 d.innerHTML=`
 <div class="khead"><div><strong>Fysieke sporen</strong> <small>H3 · Proefmodel</small></div><button id="kclose">Sluiten</button></div>
 <div class="klegend"><div class="kmode"><button id="klos">Losbander</button><button id="kvia">Via B2</button></div><b>B1 · Wit</b><b>B2 · Geel</b><b>B3 · Rood</b><label class="konly"><input id="kshow" type="checkbox" checked> Spoor B2</label></div>
 <div class="kboard"><svg role="img"></svg></div>
 <div class="kpanel">
  <div class="ktop"><label>Spoor B1<select id="ktrack" aria-label="Spoor B1"></select></label><span id="ksize"></span></div>
  <div class="kresult" role="status"><strong></strong><div></div></div>
  <div class="kforlos"><label>B2 op <select id="kpart"></select></label>${range('position','Plaats B2 op de lijn',5,95,1,50)}</div><div class="konly"><div class="ksides"><button data-side="-1">B2 links</button><button data-side="1">B2 rechts</button></div>
  ${range('thick','Aanspeeldikte',5,95,1,35)}
  ${range('start','Contact op de Neus',0,95,1,15)}
  </div><small id="kspeeds"></small>
  <details><summary>Config · fysische aannames</summary>
   ${range('speed','Snelheid vóór contact',100,600,10,300)}
   ${range('drag','Afremming op laken',5,40,1,12)}
   ${range('retention','Snelheidsbehoud band',50,100,1,84)}
   <button id="kreset">Herstel proefinstellingen</button>
   <p>Dit zijn instelbare proefwaarden zonder kalibratie. 50% dikte betekent halfvol. Beide ballen hebben dezelfde massa. Bij de botsing ligt B2 stil. Het model veronderstelt een elastische botsing zonder effect. Bij Via B2 vertrekt Geel haaks op de Neus.</p>
   <p>B1 volgt de opgeslagen lijnstukken. Aan de band behoudt B1 het ingestelde percentage van zijn snelheid. Bij B2 geldt dat percentage voor de snelheid loodrecht op de band. Beide ballen remmen gelijkmatig af.</p>
  </details>
  <details><summary>Hoe lees ik deze proef?</summary><p class="kforlos">B1 volgt het referentiespoor tot de eerste aanraking met B2 of B3. B2 blijft liggen. Een eerste contact met B2 telt niet als klos.</p><p class="konly">De korte aanloop toont de richting vlak vóór het aanspelen van B2. De ligging van Rood komt uit Correctie. Kies het contact op het referentiespoor van B1 vanaf het begin van de Neus (0%) richting de eerste band. Dit vervangt voor deze proef de ligging van Wit. Links en rechts gelden in de looprichting van B1.</p>
   <p>De blauwe stippellijn is het gekozen plan. De gekleurde lijnen tonen de simulatie tot het eerste volgende balcontact of het einde van het beschikbare spoor. Alleen gelijktijdige aanraking van B1 en B2 telt als klos. Een andere spoorkeuze verandert ook de startopstelling.</p>
  </details>
 </div>
 <div class="kfoot"><div id="ksteps"></div><div><input aria-label="Tijdstip" id="ktime" type="range" min="0" max="1000" value="0"><output id="kstamp"></output></div><div><button id="khome" aria-label="Naar begin">↤</button><button id="kplay">Afspelen</button><button id="kend">Volgende</button><select id="krate" aria-label="Tempo"><option value=".125">⅛×</option><option value=".25" selected>¼×</option><option value=".5">½×</option><option value="1">1×</option></select></div></div>`;
 document.body.append(d);
 const q=s=>d.querySelector(s),board=q('svg'),play=q('#kplay'),timeline=q('#ktime'),track=q('#ktrack');
 const choices=Array.from(new Map([reference,...sources].filter(Boolean).map(s=>[s.track,s])).values());
 for(const s of choices){
  const fit=targets.some(o=>o.track===s.track);
  track.add(new Option(s.track+(fit&&kind==='past'?' · past bij Rood':fit&&kind==='correctie'?' · correctie':''),s.track));
 }
 if(!choices.length){d.remove();alert('Voor dit patroon ontbreken nog de sporen.');return}
 if(mode){
  const example=new URLSearchParams(location.search).get('b1');
  if(choices.some(s=>s.track===example))track.value=example;
 }
 let southNow;
 let source,model,side=1,time=0,frame=0,last,project,radius,los=mode==='losbander',phase=0;
 const result=q('.kresult'),title=q('.kresult strong'),desc=q('.kresult div');
 const {run,at}=ThreeBKlos;
 const controls=['thick','start','speed','drag','retention','position'];
 const units=['%','%',' cm/s',' cm/s²','%','%'];
 function stop(){cancelAnimationFrame(frame);frame=0;play.textContent=time>=model?.time?'Opnieuw':time?'Hervatten':'Afspelen'}
 function circle(p,r,c){const a=project(p);return svgTag('circle',{cx:a.x,cy:a.y,r,fill:c,stroke:'#101820','stroke-width':1})}
 function line(points,c,width,dash=false){
  return svgTag('polyline',{points:points.map(p=>{const a=project(p);return a.x+','+a.y}).join(' '),fill:'none',stroke:c,'stroke-linecap':'round','stroke-linejoin':'round','stroke-width':width,style:'stroke-dasharray:'+(dash?'6 6':'none')+'!important'});
 }
 function update(){
  if(!model||!project)return;
  const offset=los?0:1;
  const romp=source.journey.findIndex(p=>p.key==='romp'&&source.route.romp?.to?.band==='zuid');
  const leg=romp>=0?model.one[romp+offset]:null;
  southNow?.(leg&&time>=leg.t&&time<=leg.end?'B4':'B0');
  const path=p=>[p[0].p,...p.filter(m=>m.end<time).map(m=>m.q),at(p,time)];
  q('.ktrail').innerHTML=line(path(model.one),'#fff9e6',2.4)+(!los&&q('#kshow').checked?line(path(model.two),'#ffbc32',2.6):'');
  const p=at(model.one,time),b=at(model.two,time);
  const mark=phase===3&&time>=model.time&&model.event==='klos'?circle({x:(p.x+b.x)/2,y:(p.y+b.y)/2},radius*2.6,'#fa625566'):'';
  q('.kballs').innerHTML=mark+circle(red,radius,'#ef4646')+circle(b,radius,'#ffc635')+circle(p,radius,'#fff9e6');
  timeline.value=Math.round(1000*time/model.time)||0;
  q('#kstamp').textContent=fmt(time)+' / '+fmt(model.time)+' s';
 }
 function draw(){
  if(!d.open)return;
  const geo=source.geometry,dom={board,cue:{style:{}},stips:{checked:true}};
  const view=paint3B({south:"B0",$:id=>dom[id]||{checked:false},model:()=>({w:geo.widthCm,h:geo.heightCm,d:geo.dotOffsetCm,r:source.radiusCm,profile:source.tableLabel}),track:()=>({parts:[],points:{}}),key:()=>source.track,mode:'P',focused:'',mainKeys:[],titles:{},bands,label:k=>k});
  if(!view)return;
  southNow=view.showSouth;project=view.at;radius=parseFloat(dom.cue.style.width)/2;
  board.setAttribute('aria-label','Klosproef · '+source.track+' · '+q('.kresult strong').textContent);
  if(!model){board.insertAdjacentHTML('beforeend',circle(red,radius,'#ef4646'));return}

  board.insertAdjacentHTML('beforeend',line(model.plan,'#74c5ff',4,true)+'<g class="ktrail"></g><g class="kballs"></g>');
  update();
 }
 function rebuild(){
  time=0;stop();source=choices[track.selectedIndex];
  phase=0;
  const lineChoice=q('#kpart'),lastPart=lineChoice.value||'romp';
  lineChoice.replaceChildren(...source.journey.filter(p=>!['neus','uitloop'].includes(p.key)).map(p=>new Option(p.key[0].toUpperCase()+p.key.slice(1),p.key)));
  if(Array.from(lineChoice.options).some(o=>o.value===lastPart))lineChoice.value=lastPart;
  const options={side,los,part:lineChoice.value};
  d.classList.toggle('isLos',los);
  q('#klos').setAttribute('aria-pressed',String(los));q('#kvia').setAttribute('aria-pressed',String(!los));
  q('#kspeed').closest('label').firstChild.textContent=los?'Vertreksnelheid':'Snelheid vóór contact';
  controls.forEach((k,i)=>{const input=q('#k'+k);options[k]=+input.value;input.previousElementSibling.textContent=input.value+units[i]});
  options.retention/=100;
  for(const b of d.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(+b.dataset.side===side));
  q('#ksize').textContent=source.table==='klein'?'Klein':'Groot';

  try{
   model=run(source,red,options);
   q('#kspeeds').textContent=(los?'Start':'Na contact')+' · B1 '+fmt(model.v1,0)+' en B2 '+fmt(model.v2,0)+' cm/s · ongekalibreerd';
   showStep(0);
  }catch(e){
   q('#ksteps').replaceChildren();q('#kend').textContent='Volgende';model=null;title.textContent='Opstelling aanpassen';desc.textContent=e.message;result.dataset.event='onbekend';q('#kspeeds').textContent='';q('#kstamp').textContent='—';timeline.value=0;
  }
  for(const b of d.querySelectorAll('.kfoot button,.kfoot input'))b.disabled=!model;
  stop();draw();
 }
 function showStep(n){
  phase=n;
  const labels=['Ligging',los?'Eerste band':'Contact','Loop','Resultaat'];
  const {event,bandTime}=model,early=los&&model.time<bandTime;
  const endTitle={klos:'Klos in het model',eerste:'B1 raakt B2',doel:'B1 raakt Rood',rood:'B2 raakt Rood eerst',stil:'B1 komt stil',einde:'Einde referentiespoor'}[event];
  const endText=los?(early?'Eerste band niet bereikt.':event==='eerste'?'Eerste contact met B2 na de band. Hier eindigt de proef.':event==='doel'?'Rood geraakt vóór B2.':'Geen balcontact tot hier.'):
    {klos:'B1 en B2 raken elkaar opnieuw.',doel:'Geen klos vóór dit contact.',rood:'De proef stopt bij dit balcontact.',stil:'Tot stilstand geen klos. B2 kan nog bewegen.',einde:'Tot hier geen klos. Het vervolg is onbekend.'}[event];
  result.dataset.event=n===3?event:'';
  title.textContent=n===3?endTitle+' · '+fmt(model.time)+' s':(n+1)+' / 4 · '+labels[n];
  desc.textContent=[los?'Je staat bij de nulband (B0). B1 gaat eerst naar de band.':'Je staat bij de nulband (B0). B1 speelt eerst B2 aan.',los?'B1 bereikt de eerste band.':'Eerste contact. Wit en Geel gaan nu uiteen.',los?'Volg B1 na de eerste band.':'Volg B1 en B2 tegelijk.',endText][n];
  q('#kend').textContent=n===3?'Naar begin':'Volgende';
  q('#ksteps').replaceChildren(...labels.map((text,j)=>{
   const b=document.createElement('button');b.textContent=text;b.disabled=early&&(j===1||j===2);b.setAttribute('aria-pressed',String(j===n));b.onclick=()=>jump(j);return b
  }));
  board.setAttribute('aria-label','Klosproef · '+source.track+' · '+title.textContent);
 }
 function jump(n){
  if(los&&model.time<model.bandTime&&n>0)n=3;
  time=n===0?0:n===3?model.time:model.split;
  stop();showStep(n);update();if(n===2)startPlay(true);
 }
 let manual=false;
 function tick(now){
  time=Math.min(model.time,time+Math.max(0,now-last)/1000*(+q('#krate').value));last=now;
  if(time>=model.time){showStep(3);stop()}
  else if(time>=model.split&&phase===0&&manual){time=model.split;showStep(1);stop()}
  else if(time>=model.split&&phase!==2)showStep(2);
  update();if(frame)frame=requestAnimationFrame(tick);
 }
 function startPlay(step){
  if(frame)return stop();
  if(time>=model.time)jump(0);
  manual=step;last=performance.now();play.textContent='Pauze';frame=requestAnimationFrame(tick);
 }
 play.onclick=()=>startPlay(false);
 timeline.oninput=()=>{time=model.time*timeline.value/1000;stop();showStep(time>=model.time?3:time<model.split?0:2);update()};
 q('#khome').onclick=()=>jump(0);
 q('#kend').onclick=()=>{if(phase===0&&!frame)startPlay(true);else jump((phase+1)%4)};
 q('#klos').onclick=()=>{los=true;rebuild()};q('#kvia').onclick=()=>{los=false;rebuild()};
 q('#kpart').onchange=rebuild;
 track.onchange=rebuild;q('#kshow').onchange=draw;
 for(const k of controls)q('#k'+k).oninput=rebuild;
 for(const b of d.querySelectorAll('[data-side]'))b.onclick=()=>{side=+b.dataset.side;rebuild()};
 q('#kreset').onclick=()=>{if(los&&source.journey.some(p=>p.key==="romp"))q("#kpart").value="romp";for(const k of controls){const el=q('#k'+k);el.value=el.defaultValue}side=1;rebuild()};
 d.onkeydown=e=>e.stopPropagation();
 const obs=new ResizeObserver(draw),hide=()=>{if(document.hidden)stop()};
 document.addEventListener('visibilitychange',hide);
 q('#kclose').onclick=()=>d.close();
 d.onclose=()=>{stop();obs.disconnect();document.removeEventListener('visibilitychange',hide);d.remove()};
 d.showModal();rebuild();obs.observe(board);
};
})();