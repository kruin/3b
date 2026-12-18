(()=>{
'use strict';
const names=['Plan','Uitvoering','Resultaat','Vergelijking'];

const titles={neus:'Neus',kop:'Kop',nek:'Nek',romp:'Romp',kruis:'Kruis'};
const bands={west:'West',noord:'Noord',oost:'Oost',zuid:'Zuid'};
const fmt=x=>x.toLocaleString('nl-NL',{maximumFractionDigits:2});
const delta=x=>(x>.005?'+':'')+fmt(Math.abs(x)<.005?0:x);
const memory=new Map();
const tag=(name,attrs)=>'<'+name+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>';
function open(data,initial,scope){
 const geo=data.geometry,w=geo.widthCm,h=geo.heightCm,i=geo.inset;
 const parts=data.journey.filter(p=>titles[p.key]&&!p.runOut&&Number.isFinite(data.route[p.key]?.to?.value));
 if(!parts.length){alert('Voor dit spoor is nog geen volledige lijn beschikbaar.');return}
 const d=document.createElement('dialog');
 d.id='plan3b';d.setAttribute('aria-label','Plan en resultaat');
 d.innerHTML=`
 <div class="phTop"><strong>Plan en resultaat</strong><button id="phCfg">Config</button><button id="phClose">Sluiten</button></div>
 <div class="phSub"><span></span><select aria-label="Lijn"></select></div>
 <div class="phBoard"><svg role="img"></svg></div>
 <div class="phSide">
 <div class="phSteps"></div>
 <div class="phRead" aria-live="polite"></div>
 <form hidden><select hidden aria-label="Meting" id="phKind"><option value="A">A gemeten</option><option value="R">R gemeten</option></select><label><span></span><input aria-label="Stipwaarde" inputmode="decimal" autocomplete="off" maxlength="12" required></label>
 <button type="submit">Toepassen</button><button type="button" id="phUndo">Herstel</button><small role="alert"></small></form>
 <small id="phNote"></small>
 </div>
 <div class="phNav"><button id="phBack">Vorige</button><button id="phPlay">Afspelen</button><button id="phNext">Volgende</button></div>
 <dialog id="phSettings" aria-label="Config Fasen"><h2>Config · Fasen</h2><p></p><div></div><small>Schakel fasen in of uit en kies de duur in seconden.</small><button>Gereed</button></dialog>`;
 document.body.append(d);
 const q=s=>d.querySelector(s),board=q('svg'),sel=q('select'),conf=q('#phSettings'),play=q('#phPlay'),input=q('form input'),form=q('form');
 const kind=q('#phKind');
 kind.onchange=()=>{stop();render()};
 const sk='3b.fasen.1.'+scope+'.'+(location.hash==='#owner=kruin'?'kruin':'user');
 let cfg=[3,6,4,5].map(sec=>({on:true,sec}));
 try{const x=JSON.parse(localStorage.getItem(sk));if(x?.length===4&&x.some(t=>t.on)&&x.every(t=>typeof t.on==='boolean'&&Number.isInteger(t.sec)&&t.sec>=1&&t.sec<=60))cfg=x}catch{}
 const active=()=>cfg.flatMap((t,n)=>t.on?[n]:[]);
 let automatic=true,phase=active()[0],part,a,band,limit,state,elapsed=0,frame=0,last,playing=false,progress=0;
 const name=data.track+' · '+(data.table==='groot'?'Groot':'Klein');
 q('.phSub span').textContent=name;
 for(const p of parts)sel.add(new Option(titles[p.key],p.key));
 sel.value=parts.some(p=>p.key===initial)?initial:parts[0].key;
 const vertical=()=>band==='west'||band==='oost';
 const rValue=p=>({west:(1-p.y/h)*80,oost:p.y/h*80,noord:p.x/w*40,zuid:(1-p.x/w)*40})[band];
 const role=()=>Zuid3B.role(part.key,band);
 const scale=n=>Zuid3B.number(n,role());
 function target(value,asR=false){
  value=scale(value);
  const pt=asR?{band,value}:null;
  if(asR)value=SpoorGeometry.arrivalFromBall(part.from,pt,geo).value;
  if(!Number.isFinite(value)||value<0||value>limit)throw Error('A valt buiten de stiplijn.');
  const aim=SpoorGeometry.point({band,value},geo),axis=vertical()?'x':'y',f=part.from;
  const edge={west:i,oost:w-i,noord:i,zuid:h-i}[band];
  const u=(edge-f[axis])/(aim[axis]-f[axis]);
  const to={x:f.x+(aim.x-f.x)*u,y:f.y+(aim.y-f.y)*u};
  if(!(u>0&&u<1)||to.x<i-1e-5||to.y<i-1e-5||to.x>w-i+1e-5||to.y>h-i+1e-5)throw Error('Deze lijn bereikt eerst een andere band.');
  const from=data.route[part.key].from;
  let v;
  if(part.key!=='neus'&&bands[from?.band]){
   v=SpoorGeometry.departureFromBall(f,{band,value},from.band,geo);
   if(v.value<0||v.value>(['west','oost'].includes(v.band)?80:40))throw Error('V valt buiten de stiplijn.');
  }
  return {value,aim,to,r:rValue(to),v};
 }
 function choose(){
  part=parts.find(p=>p.key===sel.value);a=data.route[part.key].to;band=a.band;limit=vertical()?80:40;
  const key=JSON.stringify([scope,location.hash,data.table,data.measurementTable,data.track,part.key,part.from,part.to,a.value]);
  if(!memory.has(key)){
   const orig={value:a.value,aim:SpoorGeometry.point(a,geo),to:part.to,r:rValue(part.to)};
   memory.set(key,{orig,plan:orig});
  }
  state=memory.get(key);kind.value=state.measured?.kind||"A";go(active()[0]);
 }
 let place;
 function draw(){
  if(!d.open)return;
  const {plan,measured}=state,out=measured||plan;
  const dom={board,cue:{style:{}},stips:{checked:true}};
  const view=paint3B({south:role(),$:id=>dom[id]||{checked:false},model:()=>({w,h,d:geo.dotOffsetCm,r:data.radiusCm,profile:name}),track:()=>({parts:[],points:{}}),key:()=>data.track,mode:'P',focused:'',mainKeys:[],titles,bands,label:k=>k});
  if(!view)return;
  const at=view.at,F=at(part.from),blue='#8bcaff',green='#76f1bd';
  let html='';
  function line(f,t,c,dash=false){
   html+=tag('line',{x1:f.x,y1:f.y,x2:t.x,y2:t.y,stroke:c,'stroke-width':dash?3:2.6,style:'stroke-dasharray:'+(dash?'6 6':'none')+'!important'});
  }
  function dot(p,c,r=5){html+=tag('circle',{cx:p.x,cy:p.y,r,fill:c,stroke:'#092b32','stroke-width':1.4})}
  function path(o,c,dash,marks){
   const aim=at(o.aim);
   line(F,aim,c,dash);dot(aim,c);
   if(marks){
    const nose=at({...o.to,[vertical()?'x':'y']:{west:0,oost:w,noord:0,zuid:h}[band]});
    dot(nose,c,4);
   }
  }
  if(phase===0||phase===1){
   const v=plan.v||data.route[part.key].from;
   if(v?.band&&Number.isFinite(v.value)&&bands[v.band]){
    const V=at(SpoorGeometry.point(v,geo));line(V,F,blue,true);dot(V,blue);
   }
   path(plan,blue,true,false);
  }else if(phase===2)path(out,green,false,true);
  else if(phase===3){path(out,green,false,true);path(plan,blue,true,false)}
  const T=at(phase===1?plan.to:out.to),f=phase===1?progress:phase===2?1:0;
  dot({x:F.x+(T.x-F.x)*f,y:F.y+(T.y-F.y)*f},'#fff8d6',Math.max(4,Number.parseFloat(dom.cue.style.width)/2));
  board.insertAdjacentHTML('beforeend',html);
  const ball=board.lastElementChild;
  place=()=>{ball.setAttribute('cx',F.x+(T.x-F.x)*progress);ball.setAttribute('cy',F.y+(T.y-F.y)*progress)};
  board.setAttribute('aria-label',name+' · '+titles[part.key]+' · '+names[phase]);
 }
 function render(){
  const {plan,measured}=state,out=measured||plan,v=plan.v||data.route[part.key].from;
  const start=part.key==='neus'?'S · Start':Number.isFinite(v?.value)&&bands[v.band]?'V · '+bands[v.band]+' '+fmt(Zuid3B.read(v,part.key,true).value):'Vertrek op tafel';
  const dest=o=>bands[band]+' '+fmt(scale(o.value));
  const src=measured?(measured.kind==='R'?'R gemeten · A afgeleid':'A gemeten · R afgeleid'):'Berekend · geen meting';
  const lines=[
   [start,'A · '+dest(plan),plan===state.orig?(a.source==='estimate'?'Schatting uit het spoor':'Uitgangspunt van het gekozen spoor'):'Aangepast plan vanaf dezelfde balpositie'],
   ['Simulatie','Naar '+dest(plan),'De bal volgt het gekozen plan.'],
   [src,'R '+fmt(scale(out.r))+' · A '+dest(out),'Kies A of R en vul je meting in. De andere waarde volgt uit de vertrekpositie.'],
   ['Plan A '+fmt(scale(plan.value))+' · '+(measured?(measured.kind==='A'?'gemeten':'afgeleid'):'berekend')+' A '+fmt(scale(out.value)),measured?'Verschil '+delta(scale(out.value)-scale(plan.value))+' stip':'Geen meting om te vergelijken','Blauw gestippeld is het plan. Groen is het '+(measured?'uit je meting afgeleide':'berekende')+' resultaat.'],
  ][phase];
  q('.phRead').innerHTML='<small>'+lines[0]+'</small><b>'+lines[1]+'</b><p>'+lines[2]+'</p>';
  q('.phSteps').replaceChildren(...active().map(n=>{
   const b=document.createElement('button');b.textContent=names[n];b.setAttribute('aria-pressed',String(n===phase));b.onclick=()=>go(n);return b
  }));
   kind.hidden=phase!==2;
  form.hidden=phase===1||phase===3;
  q('form label span').textContent=(phase===2?'Gemeten '+kind.value:'Plan A')+' · '+bands[band];
  input.value=phase===2?(measured?.kind===kind.value?fmt(scale(kind.value==='R'?measured.r:measured.value)):''):fmt(scale(plan.value));
  input.placeholder='0–'+limit;
  q('form small').textContent='';
  q('#phNote').textContent=form.hidden?'':'Alleen voor deze sessie. De basiswaarden blijven behouden.';
  q('#phNext').textContent=phase===active().at(-1)?'Naar begin':'Volgende';
  q('#phBack').disabled=phase===active()[0];
  const btn=q('.phSteps [aria-pressed=true]');
  if(btn)btn.parentElement.scrollLeft=btn.offsetLeft-btn.parentElement.offsetLeft-6;
  draw();
 }
 function stop(){playing=false;cancelAnimationFrame(frame);play.textContent=elapsed?'Hervatten':'Afspelen'}
 function go(n,run=false){
  stop();phase=n;elapsed=0;progress=0;play.textContent='Afspelen';render();
  if(run||phase===1)start(run);
 }
 function move(dir,run=false){
  const seq=active(),next=seq[seq.indexOf(phase)+dir];
  if(next===undefined&&run){stop();elapsed=0;play.textContent='Opnieuw';return}
  go(next??seq[0],run);
 }
 function start(auto=true){
  automatic=auto;playing=true;last=performance.now();play.textContent='Pauze';
  function tick(now){
   if(!playing||!d.open)return;
   elapsed+=document.hidden?0:Math.max(0,now-last);last=now;
   progress=Math.min(1,elapsed/(1000*cfg[phase].sec));
   if(phase===1)place?.();
   if(progress<1)frame=requestAnimationFrame(tick);
   else if(auto)move(1,true);
   else{stop();elapsed=0;play.textContent='Afspelen'}
  }
  frame=requestAnimationFrame(tick);
 }
 play.onclick=()=>{if(playing)stop();else if(play.textContent==='Opnieuw')go(active()[0],true);else start(elapsed?automatic:true)};
 q('#phBack').onclick=()=>move(-1);q('#phNext').onclick=()=>move(1);
 sel.onchange=choose;
 sel.onfocus=stop;kind.onfocus=stop;
 input.onfocus=stop;
 form.onsubmit=e=>{
  e.preventDefault();stop();
  try{
   const raw=input.value.trim().replace(',','.');
   if(!/^\d+(\.\d+)?$/.test(raw)||+raw>limit)throw Error('Vul een stipwaarde tussen 0 en '+limit+' in.');
   const result=target(+raw,phase===2&&kind.value==="R");
   if(phase===2)state.measured={...result,kind:kind.value};
   else{state.plan=result;state.measured=null}
   render();
  }catch(err){q('form small').textContent=err.message}
 };
 q('#phUndo').onclick=()=>{stop();if(phase===2)state.measured=null;else{state.plan=state.orig;state.measured=null}render()};
 q('#phCfg').onclick=()=>{
  stop();conf.querySelector('p').textContent=scope+' · '+name;
  conf.querySelector('div').innerHTML=cfg.map((t,n)=>'<label><input type="checkbox" '+(t.on?'checked':'')+'>'+names[n]+'<input type="number" aria-label="Seconden '+names[n]+'" min="1" max="60" value="'+t.sec+'"> s</label>').join('');
  conf.showModal();
 };
 conf.querySelector('button').onclick=()=>{
  const next=Array.from(conf.querySelectorAll('label'),l=>({on:l.firstChild.checked,sec:l.querySelector('input[type=number]').valueAsNumber}));
  if(!next.some(t=>t.on)||next.some(t=>!Number.isInteger(t.sec)||t.sec<1||t.sec>60)){conf.querySelector('p').textContent='Kies minstens één fase en 1 tot 60 hele seconden per fase.';return}
  cfg=next;try{localStorage.setItem(sk,JSON.stringify(cfg))}catch{}
  conf.close();go(cfg[phase].on?phase:active()[0]);
 };
 const hide=()=>{if(document.hidden&&playing)stop()};
 document.addEventListener('visibilitychange',hide);
 const obs=new ResizeObserver(draw);
 q('#phClose').onclick=()=>d.close();
 d.onclose=()=>{stop();obs.disconnect();document.removeEventListener('visibilitychange',hide);d.remove()};
 d.onkeydown=e=>e.stopPropagation();
 d.showModal();choose();obs.observe(board);
}
window.openPlan3B=open;
})();