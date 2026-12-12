/* Shared annotations. Positions use the application's geometry; glyph sizes use pixels. */
(() => {
  'use strict';
  const halfVisibilityKey='3b-halven-zichtbaar';
  const halfColorKey='3b-zuid-halven-kleuren';
  const halves=[
    {name:'HALFZES',neus:55,klein:34,groot:32,color:'#05735f'},
    {name:'HALFZEVEN',neus:65,klein:25,groot:25,color:'#3256a2'},
    {name:'HALFACHT',neus:75,klein:19.5,groot:20,color:'#a3422b'}
  ];
  const extraNoses=['HALFEEN','HALFTWEE','HALFDRIE','HALFVIER','HALFVIJF'];
  function syncHalves(){
    let visibility={},palette={};
    try{({visibility={},palette={}}=window.ThreeBHalfPreferences?.read()||{});}catch(_){}
    const root=document.documentElement;
    for(const line of ['neus','romp'])root.classList.toggle('hide-half-'+line,visibility[line]===false);
    const size=Number(visibility.size);
    root.style.setProperty('--half-size',size>=30&&size<=75?size/100:.55);
    halves.forEach((half,i)=>root.style.setProperty('--3b-half-color-'+i,
      /^#[0-9a-f]{6}$/i.test(palette[i]||'')?palette[i]:half.color));
  }
  const halfStyle=document.createElement('style');
  halfStyle.textContent='.hide-half-neus [data-half-mark="neus"],.hide-half-romp [data-half-mark="romp"]{display:none}circle[data-half-mark]{transform-box:fill-box;transform-origin:center;scale:var(--half-size,.55)}';
  document.head.append(halfStyle);
  syncHalves();
  window.addEventListener('pageshow',syncHalves);
  window.addEventListener('storage',event=>{
    if(event.key===null||event.key===halfVisibilityKey||event.key===halfColorKey)syncHalves();
  });
  function halfSvg(table,position,radius){
    function dot(line,band,value,name,color,title=name){
      const {x,y}=position(band,value);
      return '<circle data-half-mark="'+line+'" data-half="'+name+'" cx="'+x+'" cy="'+y+
        '" r="'+radius+'" fill="'+color+'" stroke="#fff5d0" stroke-width="'+radius*.24+
        '"><title>'+name+'</title></circle>';
    }
    const west=extraNoses.map((name,i)=>dot('neus','west',5+10*i,name,'#74988a'));
    const south=[5,15,25,35].map(value=>dot('romp','zuid',value,'Halve stiplijn Zuid '+value,'#a5a08a'));
    return [...west,...south,...halves.flatMap((half,i)=>{
      const color='var(--3b-half-color-'+i+', '+half.color+')';
      return [dot('neus','west',half.neus,half.name,color,half.name+' · Neus A '+half.neus),
        dot('romp','zuid',half[table],half.name,color,half.name+' · Romp A '+String(half[table]).replace('.',','))];
    })].join('');
  }
  function drawHalves(svg,g,table=g.table){
    svg.insertAdjacentHTML('beforeend',halfSvg(table==='groot'?'groot':'klein',
      (band,value)=>SpoorGeometry.point({band,value},g),1.55));
  }
  function frame(svg,g,pixels=14){let margin=(g.dotOffsetCm||9.5)+12,unit=1;const width=svg.clientWidth||320,height=Math.max(1,svg.clientHeight||360);for(let i=0;i<8;i++){unit=Math.min(width/(g.widthCm+2*margin),height/(g.heightCm+2*margin));margin=Math.max(18,(g.dotOffsetCm||9.5)+(pixels*1.5+4)/Math.max(.05,unit));}svg.setAttribute('viewBox',[-margin,-margin,g.widthCm+2*margin,g.heightCm+2*margin].join(' '));return Math.min(width/(g.widthCm+2*margin),height/(g.heightCm+2*margin));}
  function draw(svg,g,{diamonds=true,acquits=true,zero=false,pixels=14,numbers='all'}={}){const ns='http://www.w3.org/2000/svg',matrix=svg.getScreenCTM(),box=svg.viewBox.baseVal,unit=matrix?Math.hypot(matrix.a,matrix.b):Math.min((svg.clientWidth||320)/box.width,(svg.clientHeight||360)/box.height),scale=Math.max(.05,unit),group=document.createElementNS(ns,'g');group.dataset.tableMarks='true';svg.querySelector('[data-table-marks]')?.remove();svg.append(group);const add=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;group.append(n);return n;};
    if(diamonds)for(const band of ['west','noord','oost','zuid'])for(let value=0;value<=(['west','oost'].includes(band)?80:40);value+=10){const p=SpoorGeometry.point({band,value},g);add('circle',{cx:p.x,cy:p.y,r:2.3/scale,fill:'#fff5d0',stroke:'#352719','stroke-width':.6/scale,'data-table-diamond-band':band,'data-table-diamond-value':value});const side=band==='west'||band==='oost',pos={x:p.x+(band==='west'?-4/scale:band==='oost'?4/scale:0),y:p.y+(side?pixels*.34/scale:band==='noord'?-5/scale:(pixels+4)/scale),'text-anchor':band==='west'?'end':band==='oost'?'start':'middle'};if(numbers==='all'||numbers==='zero'&&value===0)add('text',{...pos,'font-size':pixels/scale,'font-family':'system-ui','font-weight':700,fill:'#fff5d0',stroke:'#593c21','stroke-width':2/scale,'paint-order':'stroke','data-table-number-band':band,'data-table-number-value':value},value);}
    if(acquits)for(const [name,offset]of [['boven',4],['midden',2],['beneden',0]]){const p=SpoorGeometry.point({kind:'acquit',offset},g),arm=3.5/scale,path='M '+(p.x-arm)+' '+p.y+' H '+(p.x+arm)+' M '+p.x+' '+(p.y-arm)+' V '+(p.y+arm);add('path',{d:path,fill:'none',stroke:'#15392a','stroke-width':4/scale});const mark=add('path',{d:path,fill:'none',stroke:'#fff5d0','stroke-width':1.5/scale,'data-table-acquit':name,'data-acquit-offset':offset,'data-x':p.x,'data-y':p.y});const title=document.createElementNS(ns,'title');title.textContent=name+'acquit';mark.append(title);if(zero&&offset===0)add('text',{x:p.x+8/scale,y:p.y+pixels*.35/scale,'font-size':pixels/scale,fill:'#fff5d0',stroke:'#176548','stroke-width':2/scale,'paint-order':'stroke'},'0');}
  }
  window.ThreeBTableMarks={frame,draw,drawHalves,halfSvg};
})();
