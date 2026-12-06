/* Read-only placement on the existing VIJF geometry. No new measurement or reflection model. */
(() => {
 'use strict';
 const active=new URLSearchParams(location.search).get('bandstoot')==='VIJF',ns='http://www.w3.org/2000/svg';
 function install(adapter){
  if(!active)return;
  const ready=()=>{
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());
   const host=document.createElement('section');host.id='vijfBandstoot';host.setAttribute('aria-label','VIJF · bandstoot');
   host.innerHTML='<header><div><strong>VIJF · Klein · Kruins meetbasis</strong><p>K op Noord → uitloop L op Oost</p></div><a id="vijfBack">← Patronen / Vrij spel</a></header><h1>SPEEL NAAR: Kop A <span id="vijfAim"></span> · Noord</h1><div class="vijf-layout"><svg id="vijfBandTable" role="img" aria-label="VIJF met Kop A, Kop R, Nek V, speelbal B1 en doelbal B2"></svg><div><p>Match B1 met de Koplijn en doelbal B2 met de uitloop. De aankomstrichting blijft die van VIJF.</p><label>Positie B1 op de Koplijn <input id="vijfB1" type="range" min="15" max="80" value="55"></label><label>Doel B2 op de uitloop <input id="vijfB2" type="range" min="20" max="80" value="55"></label><p id="vijfValues"></p><p id="vijfBasis"></p><p>Dit doel ligt met zijn middelpunt op de looplijn: een volle raak op B2. De schets voorspelt geen complete carambole.</p><p>Eerst deze opstelling. Daarna volgen de parallellen.</p><details id="vijfCompare"><summary>Verkorte vierbander al gezien? Vergelijk de start</summary><p>Dezelfde aanpak: beginnen op de Koplijn, B1 en doel B2 matchen en naar Kop A spelen.</p><p>Hier volgt één band op Noord en daarna de uitloop naar B2. Die uitloop telt niet als extra band zolang B2 vóór de volgende band wordt geraakt. Bij de verkorte vierbander volgt na de start vanaf de Koplijn een langer vervolg over de banden.</p></details><details><summary>Meetuitleg</summary><a href="doc/kop-a.html#wat-meet-kop-a" target="_blank" rel="noopener">Kop A en aankomstrichting</a></details><small id="vijfVersion"></small></div></div>';
   document.body.append(host);document.body.classList.add('vijf-bandstoot-active');
   const $=id=>host.querySelector('#'+id),svg=$('vijfBandTable'),data=adapter.read('VIJF'),g=data.geometry,kop=data.journey.find(p=>p.key==='kop'),nek=data.journey.find(p=>p.key==='nek'),aim=SpoorGeometry.point(data.route.kop.to,g),v=SpoorGeometry.point(data.route.nek.from,g),release=window.THREEB_RELEASE?.version||'v208-r185';
   $('vijfBack').href='doc/patronen-vrij-spel.html?v='+release;$('vijfVersion').textContent=release;
   const av=data.route.kop.to.value,nv=data.route.nek.from.value;
   $('vijfAim').textContent=String(av);
   $('vijfValues').textContent='Kop A '+av+' · Noord. Nek V '+Number(nv.toFixed(1))+' · Noord. Kop R is het raakpunt aan de band.';
   $('vijfBasis').textContent='Kop A '+av+': gemeten door Kruin. Kop R en Nek V: afgeleid met de bestaande geometrie uit de meetbasis; geen nieuwe zelfstandige metingen. B1 en B2: gekozen oefenposities.';
   if(!kop||!nek||![aim.x,aim.y,v.x,v.y].every(Number.isFinite)){$('vijfBasis').textContent='Onvoldoende meetbasis voor deze opstelling.';return;}
   const add=(tag,attrs,text)=>{const el=document.createElementNS(ns,tag);for(const [k,val]of Object.entries(attrs))el.setAttribute(k,val);if(text!==undefined)el.textContent=text;svg.append(el);return el;};
   const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
   function draw(){svg.replaceChildren();const scale=ThreeBTableMarks.frame(svg,g,12),box=svg.viewBox.baseVal;add('rect',{x:box.x,y:box.y,width:box.width,height:box.height,fill:'#76512b'});add('rect',{x:0,y:0,width:g.widthCm,height:g.heightCm,fill:'#176548',stroke:'#efdaa4','stroke-width':1});ThreeBTableMarks.draw(svg,g,{pixels:12,zero:true});
    const line=(a,b,color,key)=>add('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:color,'stroke-width':1.4,'data-vijf-line':key});
    line(kop.from,aim,'#83dcf0','kop');line(v,nek.to,'#f4c16a','nek');
    const label=(p,text,color,dy,dx=5,anchor="start")=>{add('circle',{cx:p.x,cy:p.y,r:1.7,fill:color});add('text',{x:p.x+dx/scale,y:p.y+dy/scale,'text-anchor':anchor,'font-size':12/scale,fill:color,stroke:'#173b30','stroke-width':3/scale,'paint-order':'stroke'},text);};
    label(aim,'Kop A '+av,'#83dcf0',12);label(kop.to,'Kop R','#fff5d0',24);label(v,'Nek V '+Number(nv.toFixed(1)),'#f4c16a',12,-8,'end');
    for(const [id,part,t,color]of [['B1',kop,Number($('vijfB1').value)/100,'#fffdf2'],['B2',nek,Number($('vijfB2').value)/100,'#f7c94d']]){const p=lerp(part.from,part.to,t);add('circle',{cx:p.x,cy:p.y,r:data.radiusCm,fill:color,stroke:'#173b30','stroke-width':.5,'data-vijf-ball':id});add('text',{x:p.x+6/scale,y:p.y+17/scale,'font-size':13/scale,fill:color,stroke:'#176548','stroke-width':3/scale,'paint-order':'stroke'},id);}
    svg.dataset.track='VIJF';svg.dataset.kopA=av;svg.dataset.nekV=nv;
   }
   for(const id of ['vijfB1','vijfB2'])$(id).addEventListener('input',draw);window.addEventListener('resize',draw);draw();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
 }
 const style=document.createElement('style');style.textContent='body.vijf-bandstoot-active{overflow:auto!important}body.vijf-bandstoot-active>*:not(#vijfBandstoot){display:none!important}#vijfBandstoot{box-sizing:border-box;max-width:1050px;margin:auto;padding:18px;color:#173b30;background:#faf8ef;font:17px/1.5 system-ui;min-height:100vh}#vijfBandstoot header{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}#vijfBandstoot header p{margin:4px 0}#vijfBandstoot h1{font-size:27px;line-height:1.25}.vijf-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px}#vijfBandTable{width:100%;height:610px;max-height:75vh}#vijfBandstoot label{display:block;margin:20px 0}#vijfBandstoot input{display:block;width:100%;min-height:44px}#vijfBandstoot a{color:#176f4f;min-height:44px;display:inline-flex;align-items:center}#vijfBandstoot small{display:block;margin-top:20px}@media(max-width:700px){.vijf-layout{grid-template-columns:minmax(0,1fr)}#vijfBandTable{height:470px;max-height:none}#vijfBandstoot{padding:12px}}';document.head.append(style);
 window.ThreeBVijfBandstoot={install};
})();
