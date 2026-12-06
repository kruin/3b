/* Same track, two views. Uses existing geometry and provenance; never writes measurements or settings. */
(() => {
 'use strict';
 const ns='http://www.w3.org/2000/svg',names={neus:'Neus',kop:'Kop',nek:'Nek',romp:'Romp',kruis:'Kruis',been:'Half Been'},colors={neus:'#59bdec',kop:'#edb55b',nek:'#ad9be5',romp:'#37d3b2',kruis:'#ed88b6',been:'#d2dd68'};
 function mount({svg,host}){
  host.classList.add('meetbeeld-controls');host.hidden=true;
  host.innerHTML='<p data-meetbeeld-source></p><nav aria-label="Hetzelfde spoor met metingen en berekening"><button type="button" data-meetbeeld-mode="measurements">Mijn metingen</button><button type="button" data-meetbeeld-mode="model">Toon rekenmodel</button></nav><p data-meetbeeld-status role="status"></p><p data-meetbeeld-order><strong>Straks in de cursus:</strong> eerst Romp V en A meten, daarna Kop A en de rest controleren.</p><details open><summary>Lijnen lezen</summary><p><strong>Neus:</strong> vaste referentielijn. <strong>Andere volle lijnen:</strong> gemeten. <strong>Onderbroken:</strong> onbevestigde invoer, afgeleid of berekend.</p></details>';
  let referenceRow=null,row=null,own=false,model=false,context='';const get=s=>host.querySelector(s);
  function draw(){
   if(!row||host.hidden)return;const g=row.geometry;svg.replaceChildren();const unit=window.ThreeBTableMarks.frame(svg,g,13),box=svg.viewBox.baseVal;
   const add=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;svg.append(n);return n;};
   add('rect',{x:box.x,y:box.y,width:box.width,height:box.height,fill:'#76512b'});add('rect',{x:0,y:0,width:g.widthCm,height:g.heightCm,fill:'#176548',stroke:'#efdba5','stroke-width':1});window.ThreeBTableMarks.draw(svg,g,{pixels:13,zero:true});
   const parts=new Map((row.measurementParts||row.journey||[]).map(p=>[p.key,p]));for(const key of ['neus','romp','kruis','been'])if(row[key+'Part'])parts.set(key,row[key+'Part']);if(!parts.has('neus')&&referenceRow?.track===row.track&&referenceRow?.table===row.table&&referenceRow.neusPart)parts.set('neus',referenceRow.neusPart);let count=0;
   for(const key of Object.keys(names)){const p=parts.get(key);if(!p)continue;const basis=key==='neus'?{enough:true,model:false,kind:'configuration',dash:'none'}:window.ThreeBLineBasis.drawing(row.route,key);if(!basis.enough||(!model&&basis.model))continue;const line=add('line',{x1:p.from.x,y1:p.from.y,x2:p.to.x,y2:p.to.y,stroke:colors[key],'stroke-width':1.4,'stroke-dasharray':basis.dash,'data-meetbeeld-line':key,'data-basis':basis.kind});line.dataset.track=row.track;count++;add('text',{x:(p.from.x+p.to.x)/2+3/unit,y:(p.from.y+p.to.y)/2+(key==='been'?11:-6)/unit,'font-size':13/unit,fill:colors[key],stroke:'#176548','stroke-width':2/unit,'paint-order':'stroke'},key==='neus'?'Neus · vast':names[key]);}
   svg.dataset.meetbeeldTrack=row.track;svg.dataset.meetbeeldMode=model?'model':'measurements';svg.setAttribute('aria-label',row.track+' · '+(own?'eigen metingen':'Kruins voorbeeld')+' · '+(model?'met berekende lijnen':'metingen en afleidbare lijnen'));
   get('[data-meetbeeld-source]').textContent=(own?(Object.values(row.route).some(pair=>pair?.from?.measurement===true||pair?.to?.measurement===true)?'Eigen metingen':'Eigen invoer · meetstatus nog niet bevestigd'):'Kruins voorbeeld')+' · '+row.track+' · '+(row.tableLabel||row.table);
   get('[data-meetbeeld-status]').textContent=!count?'Nog geen lijn met voldoende meetwaarden. Ontbrekende waarden blijven open.':model?'Berekende lijnen op hetzelfde spoor: controleer ze aan tafel.':own?'Eigen invoer; ontbrekende meetwaarden blijven open.':'Kruins voorbeeld; je eigen metingen volgen in de cursus.';
   for(const button of host.querySelectorAll('[data-meetbeeld-mode]'))button.setAttribute('aria-pressed',String((button.dataset.meetbeeldMode==='model')===model));
  }
  for(const button of host.querySelectorAll('[data-meetbeeld-mode]'))button.onclick=()=>{model=button.dataset.meetbeeldMode==='model';draw();};
  window.addEventListener('resize',()=>{if(!host.hidden)requestAnimationFrame(draw);});
  return {show(reference,personal=null){referenceRow=reference;row=personal||reference;own=Boolean(personal);const key=row.table+':'+row.track+':'+own;if(key!==context){model=false;context=key;}host.hidden=false;draw();},hide(){host.hidden=true;},draw};
 }
 const style=document.createElement('style');style.textContent='.meetbeeld-controls{font:15px/1.4 system-ui;color:#173b30}.meetbeeld-controls[hidden]{display:none!important}.meetbeeld-controls p{margin:6px 0!important}.meetbeeld-controls>p:first-child{font-weight:700}.meetbeeld-controls nav{display:flex;gap:6px;flex-wrap:wrap}.meetbeeld-controls button{font:inherit;min-height:44px;padding:8px 10px;border:1px solid #78988b;border-radius:7px;background:white;color:#173b30}.meetbeeld-controls [aria-pressed=true]{background:#176f4f;color:white}.meetbeeld-controls summary{min-height:40px;display:flex;align-items:center;cursor:pointer}.meetbeeld-controls details{margin-top:4px}';document.head.append(style);
 window.ThreeBMeetbeeld=Object.freeze({mount});
})();
