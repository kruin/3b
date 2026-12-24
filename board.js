(()=>{
const rect=(x,y,w,h,r,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+extra+'/>';
const circle=(p,r,fill,extra='')=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
const line=(p,q,color,width,extra='')=>'<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" '+extra+'/>';
const textAt=(p,s,fs,c,extra='')=>'<text x="'+p.x+'" y="'+p.y+'" fill="'+c+'" font-size="'+fs+'" text-anchor="middle" dominant-baseline="central" font-weight="600" '+extra+'>'+s+'</text>';
const styleDefs=`<defs>
 <linearGradient id="frameG" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#89644b"/><stop offset=".08" stop-color="#5e3e30"/><stop offset=".39" stop-color="#40281f"/><stop offset=".7" stop-color="#664432"/><stop offset=".95" stop-color="#513327"/><stop offset="1" stop-color="#79523b"/></linearGradient>
 <linearGradient id="cushion" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2ea396"/><stop offset=".16" stop-color="#227d73"/><stop offset=".8" stop-color="#155e57"/><stop offset="1" stop-color="#0b3836"/></linearGradient>
 <radialGradient id="cloth" r=".74" cx=".48" cy=".41"><stop stop-color="#168679"/><stop offset=".65" stop-color="#0d7368"/><stop offset="1" stop-color="#09584f"/></radialGradient>
 <radialGradient id="ballG" cx=".31" cy=".23" r=".76"><stop stop-color="#fff"/><stop offset=".54" stop-color="#fffef6"/><stop offset=".8" stop-color="#e1ded1"/><stop offset="1" stop-color="#b6b8b5"/></radialGradient>
 <linearGradient id="inlay" x2=".6" y2="1"><stop stop-color="#ac9381"/><stop offset=".24" stop-color="#645144"/><stop offset=".65" stop-color="#392c26"/><stop offset=".98" stop-color="#886d57"/></linearGradient>
 <filter id="feltNoise" x="0" y="0" width="100%" height="100%"><feTurbulence baseFrequency=".78" numOctaves="3" stitchTiles="stitch" seed="92"/><feColorMatrix type="saturate" values="0"/></filter>
 <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence baseFrequency=".016 .74" numOctaves="3" seed="19"/><feColorMatrix type="saturate" values="0"/></filter>
 <filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
 <filter id="ballShadow" x="-60%" y="-60%" width="240%" height="240%"><feGaussianBlur stdDeviation="2"/></filter>
</defs>`;

// Geometrie bewaart Zuid vanaf Oost. Alleen bij contra vanaf West lezen.
window.Zuid3B={
 role(k,band){return band==='zuid'&&k==='kruis'?'B5':band==='zuid'&&k==='romp'?'B4':'B0'},
 number(n,role){return role==='B5'&&Number.isFinite(n)?40-n:n},
 read(p,k,departure=false){
  if(p?.band!=='zuid'||(departure?k!=='been':k!=='kruis'))return p;
  return {...p,value:this.number(p.value,'B5')};
 },
 display(t){
  if(t.points.kruis?.a?.band!=='zuid')return t;
  const points={...t.points};
  for(const k of ['kruis','been']){
   const p=points[k];if(!p)continue;
   points[k]={...p,v:this.read(p.v,k,true),a:this.read(p.a,k),R:this.read(p.R,k)};
  }
  return {...t,points};
 }
};
window.paint3B=function({$,model,track,key,mode,focused,parallel,series,mainKeys,titles,bands,label,fmt,distance,isEstimate,pointIn,visiblePart,south,playerView=false,showBenedenacquit=false}){
 let anim,pathLength;

 const svg=$('board'),width=svg.clientWidth,height=svg.clientHeight;
 if(!width||!height)return;
 const g=model(),t=track(),landscape=!south&&!playerView&&width>=height;
 const major=landscape?width:height,minor=landscape?height:width;
 const small=Math.min(major,minor*1.8)<580;
 const fs=Math.max(south&&height<265?9:11,Math.min(15,major*.0185,minor*.037)),outer=small?20:27;
 const labelSpace=small?17:24;
 const s=Math.min((major-2*(labelSpace+outer))/(g.h+2*g.d),(minor-2*(labelSpace+outer))/(g.w+2*g.d));
 const X=width/2,Y=height/2,W=(landscape?g.h:g.w)*s,H=(landscape?g.w:g.h)*s;
 const origin={x:X-W/2,y:Y-H/2},x=origin.x,y=origin.y,r=g.r*s;
 const at=p=>landscape?{x:x+(g.h-p.y)*s,y:y+p.x*s}:{x:x+p.x*s,y:y+p.y*s};
 svg.setAttribute('viewBox','0 0 '+width+' '+height);
 svg.setAttribute('aria-label',g.profile+' · '+label(key())+' · '+(mode==='P'?'Parallel':'Waaier')+' · '+t.parts.map(p=>titles[p.key]).join(', ')+(showBenedenacquit?' · Benedenacquit 0, altijd vlakbij':''));
 const d=g.d*s,b=d+outer,cr=Math.min(b*.42,17);
 const box=(gap,rad,paint,extra='')=>rect(x-gap,y-gap,W+gap*2,H+gap*2,rad,paint,extra);
 let h=styleDefs;
 h+=rect(x-b,y-b+6,W+b*2,H+b*2,cr,'#010406','filter="url(#soft)" opacity=".78"');
 h+=box(b,cr,'#2c201d','stroke="#906951" stroke-width="1"')+box(b-2,cr-2,'url(#frameG)','stroke="#332219" stroke-width="1.5"');
 h+=box(b-3,cr-3,'white','filter="url(#grain)" opacity=".27" style="mix-blend-mode:soft-light"');
 h+=box(b-4,cr-4,'none','stroke="#ffdb9e" stroke-opacity=".21"');
 for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
  const w=.52*b;
  h+='<g transform="translate('+(X+i*(W/2+b))+' '+(Y+j*(H/2+b))+') scale('+(-i)+' '+(-j)+')"><path d="M 1 '+w+' V '+cr+' Q 1 1 '+cr+' 1 H '+w+' L 1 '+w+'Z" fill="url(#inlay)" stroke="#34291f" stroke-width="1"/></g>';
 }
 const c=Math.min(d*.57,15);
 h+=box(c+2,2,'#10201e')+box(c,1,'#1e8c80');
 for(const [i,a] of [0,90,180,270].entries()){
  const w=i%2?H:W,z=i%2?W:H;
  h+='<g transform="translate('+X+' '+Y+') rotate('+a+') translate(0 '+(-z/2)+')"><path d="M '+(-w/2)+' 0 l '+(-c)+' '+(-c)+' h '+(w+2*c)+' l '+(-c)+' '+c+'Z" fill="url(#cushion)" stroke="#123d38" stroke-width=".6"/></g>';
 }
 h+=box(0,0,'url(#cloth)')+box(0,0,'white','filter="url(#feltNoise)" opacity=".21" style="mix-blend-mode:overlay"');
 for(let l=1;l<9;l++)h+=box(-l*.65,0,'none','stroke="#051e1c" stroke-width="1.5" opacity="'+(.105*(1-l/10))+'"');
 h+=box(0,0,'none','stroke="#6ab6a1" stroke-width="1" opacity=".57"');
 const rails={
  west:[{x:-g.d,y:g.h},{x:-g.d,y:0},80],
  noord:[{x:0,y:-g.d},{x:g.w,y:-g.d},40],
  oost:[{x:g.w+g.d,y:0},{x:g.w+g.d,y:g.h},80],
  zuid:[{x:g.w,y:g.h+g.d},{x:0,y:g.h+g.d},40]
 };
 for(const [name,[v,a,max]] of Object.entries(rails)){
  const p=at(v),q=at(a),mx=(p.x+q.x)/2,my=(p.y+q.y)/2,dx=Math.round((mx-X)/(W/2+d)),dy=Math.round((my-Y)/(H/2+d));
  if(name==='zuid'&&south){
   const blue='#9cdcff',amber='#ffbf64';
   const style='stroke="#121c26" stroke-width="3" paint-order="stroke" stroke-linejoin="round"';
   if($('stips').checked){
    h+=line(p,q,'#f8eaca',1.25);
    for(let j=0;j<=40;j+=5){
     const n={x:p.x+(q.x-p.x)*j/40,y:p.y+(q.y-p.y)*j/40};
     if(j%10){if($('halves').checked)h+=circle(n,fs*.116,'#f8e3bf');continue}
     h+=circle(n,fs*.235,'#fff2d8','stroke="#2c1d14" stroke-width=".7"');
     for(const [role,sign,value,color] of [['B0',-1,j,blue],['B4',1,j,amber],['B5',1,40-j,amber]]){
      const offset=sign*(fs*.68+4);
      h+=textAt({x:n.x+dx*offset,y:n.y+dy*offset},value,fs,color,'data-south="'+role+'" '+style);
     }
    }
   }
   const pos={x:mx+dx*(outer+labelSpace*.54),y:my+dy*(outer+labelSpace*.54)};
   for(const [role,caption,color] of [['B0','B0 · ZUID',blue],['B4','B4 · ZUID',amber],['B5','B5 · CONTRA',amber],['both','B0 / B4 · ZUID','#e5eff9']]){
    h+=textAt(pos,caption,Math.max(10,Math.min(fs,Math.hypot(p.x-q.x,p.y-q.y)/8)),color,'data-caption="'+role+'" transform="rotate('+(dx?90*dx:0)+' '+pos.x+' '+pos.y+')"');
   }
   continue;
  }
  if($('stips').checked){
   h+=line(p,q,'#dec8ac',1,'opacity=".57"');
   for(let j=0;j<=max;j+=5){
    const n={x:p.x+(q.x-p.x)*j/max,y:p.y+(q.y-p.y)*j/max};
    if(j%10){if($('halves').checked)h+=circle(n,fs*.116,'#f8e3bf');continue}
    h+=circle(n,fs*.235,'#fff2d8','stroke="#2c1d14" stroke-width=".7"');
    const pos={x:n.x+dx*outer*.59,y:n.y+dy*outer*.51};
    h+=textAt(pos,j,fs,'#fff3dd','style="font-variant-numeric:tabular-nums"');
   }
  }
  const pos={x:mx+dx*(outer+labelSpace*.62),y:my+dy*(outer+labelSpace*.62)};
  h+=textAt(pos,bands[name].toUpperCase(),Math.max(10.5,fs*.84),'#b0b8c3','letter-spacing="2" transform="rotate('+(dx?90*dx:0)+' '+pos.x+' '+pos.y+')"');
 }
 for(const n of [0,2,4]){
  const pos=at({x:g.w/2,y:g.h*(.75-n/8)}),l=Math.max(3,fs*.26);
  h+=line({x:pos.x-l,y:pos.y},{x:pos.x+l,y:pos.y},'#c6eadc',1.3,'opacity=".68"')+line({x:pos.x,y:pos.y-l},{x:pos.x,y:pos.y+l},'#c6eadc',1.3,'opacity=".68"');
 }
 const cmp=$('compare').checked,compKeys=mode==='P'?mainKeys:parallel();
 function reference(k,secondary){
  if(k===key())return '';
  const tr=g.tracks[k],p=tr.parts[0];if(!p)return '';
  const from=at(p.from),to=at(p.to),color=secondary?'#e1afff':'#cbede5';
  const alpha=secondary?.94:cmp?.66:.5;
  return '<g opacity="'+alpha+'">'+line(from,to,color,secondary?2.3:1.6,'stroke-dasharray="'+(secondary?'7 4':'5 5')+'"')+circle(from,Math.min(r*.49,5.2),'#135d59','stroke="'+color+'" stroke-width="1.6"')+circle(to,2.7,color)+'</g>';
 }
 if($('other').checked||cmp)h+=series().map(k=>reference(k,false)).join('');
 if(cmp)h+=compKeys.map(k=>reference(k,true)).join('');
 const segments=t.parts.map(p=>({...p,from:at(p.from),to:at(p.to)}));
 const obstacles=[],markers=[];
 const amber='#ffc35b',aqua=south?'#ffbf64':'#6df5e3';
 for(const p of segments){
  const {from:F,to:T,key:k}=p,L=distance(F,T),on=!focused||focused===k;
  const vx=(T.x-F.x)/L,vy=(T.y-F.y)/L;
  const clr=isEstimate(t,k)?'#ddadff':amber;
  h+='<g opacity="'+(on?1:.26)+'">';
  h+=line(F,T,'#073832',small?3.5:4.8,'opacity=".45"')+line(F,T,clr,small?2.35:3.2);
  if(L>fs*3.2){
   const f=.56,P={x:F.x+f*(T.x-F.x),y:F.y+f*(T.y-F.y)},a=small?6:8;
   h+='<path transform="translate('+P.x+' '+P.y+') rotate('+Math.atan2(vy,vx)*180/Math.PI+')" d="M '+a+' 0 L '+(-a*.68)+' '+(-a*.63)+' v '+(a*1.26)+'Z" fill="'+clr+'"/>';
   obstacles.push([P.x,P.y,7,7]);
  }
  if(p.fraction===1){
   const aim=t.points[k].a?.xy;
   if($('aMarks').checked&&pointIn(aim,g)){
    const A=at(aim);
    h+=line(T,A,aqua,small?1.5:2,'stroke-dasharray="3 3"');
    markers.push({A,k});
   }
   h+=circle(T,small?3.15:4.2,south?'#76e5be':'#fffbea','stroke="#624c24" stroke-width="1.2"');
  }else h+=circle(T,3.2,clr);
  if(focused===k&&t.points[k]?.v&&pointIn(t.points[k].v.xy,g)){
   const V=at(t.points[k].v.xy);h+=line(V,F,'#fff6e7',2,'stroke-dasharray="4 3"')+circle(V,4,south?'#9cdcff':'#fff6e7');
  }
  h+='</g>';
  obstacles.push([F.x,F.y,r,r],[T.x,T.y,6,6]);
 }
 for(const {A,k} of markers){
  h+='<g opacity="'+(focused&&focused!==k?.37:1)+'"><title>'+titles[k]+' A · '+fmt(t.points[k].a.value)+'</title>'+circle(A,small?4.6:6,'#103e3e','stroke="'+aqua+'" stroke-width="2.3"')+circle(A,1.55,'#bcfff1')+'</g>';
 }
 if(focused&&!visiblePart(t,focused)&&pointIn(t.points[focused].a?.xy,g))h+=circle(at(t.points[focused].a.xy),6,'#103e3e','stroke="'+aqua+'" stroke-width="2.3"');
 if(showBenedenacquit){
  // Vast lakenpunt (0), onafhankelijk van het actieve vertrek en de speelbal.
  const pos=at({x:g.w/2,y:g.h*.75}),ring=Math.max(r+4,9);
  const font=Math.max(11,Math.min(14,fs)),caption={x:pos.x,y:pos.y+ring+font*.9+3};
  h+='<g data-benedenacquit="0" pointer-events="none"><title>Benedenacquit 0 · altijd vlakbij</title>'+
   circle(pos,ring,'none','stroke="#123840" stroke-width="5"')+
   circle(pos,ring,'none','stroke="#a8e6ff" stroke-width="2.5"')+
   textAt(caption,'Benedenacquit · 0',font,'#e1f7ff','stroke="#103e40" stroke-width="4" paint-order="stroke" stroke-linejoin="round"')+'</g>';
  obstacles.push([pos.x,pos.y,ring+3,ring+3],[caption.x,caption.y,9*font,font]);
 }
 if($('names').checked){
  const font=Math.min(16,Math.max(12,fs*1.07));
  for(const p of segments){
   if(focused&&focused!==p.key)continue;
   const F=p.from,T=p.to,L=distance(F,T),tx=titles[p.key]+(isEstimate(t,p.key)?' ≈':''),tw=tx.length*font*.55+6,th=font+4;
   const nx=(T.y-F.y)/L,ny=(F.x-T.x)/L;
   let best=Infinity,pos;
   for(const q of [.45,.6,.32,.72,.16,.84])for(const side of [-1,1])for(const n of [1,1.55,2.1]){
    const D=(Math.abs(nx)*tw*.49+Math.abs(ny)*th*.5+6)*side*n;
    const P={x:F.x+(T.x-F.x)*q+nx*D,y:F.y+(T.y-F.y)*q+ny*D};
    if(P.x-tw/2<x+2||P.x+tw/2>x+W-2||P.y-th/2<y+2||P.y+th/2>y+H-2)continue;
    let cost=Math.abs(.5-q)*15+n*8;
    for(const [ax,ay,aw,ah] of obstacles)if(Math.abs(P.x-ax)<tw/2+aw&&Math.abs(P.y-ay)<th/2+ah)cost+=100;
    for(const z of segments){
     const u=z.to.x-z.from.x,v=z.to.y-z.from.y;
     const f=Math.max(0,Math.min(1,((P.x-z.from.x)*u+(P.y-z.from.y)*v)/(u*u+v*v)));
     if(Math.abs(P.x-z.from.x-f*u)<tw/2&&Math.abs(P.y-z.from.y-f*v)<th/2)cost+=50;
    }
    if(cost<best){best=cost;pos=P}
   }
   if(pos&&(best<60||focused)){
    obstacles.push([pos.x,pos.y,tw/2,th/2]);
    h+=textAt(pos,tx,font,'#f9fffc','stroke="#0b6058" stroke-width="3" paint-order="stroke" stroke-linejoin="round"');
   }
  }
 }
 const initial=segments[0]?.from||at({x:g.w/2,y:g.h*.75});
 h+=circle(initial,r*.92,'#ffffff0d','stroke="#eafff5" stroke-width="1.3" opacity=".7"');
 $('cue').style.width=$('cue').style.height=(2*r)+'px';
 svg.innerHTML=h;
 anim=segments.filter(p=>!p.separate);pathLength=anim.reduce((sum,p)=>sum+distance(p.from,p.to),0);
 let current;
 function showSouth(role){
  if(!south||role===current)return;
  current=role;
  svg.querySelectorAll('[data-south]').forEach(n=>n.style.display=n.dataset.south===(role==='both'?'B0':role)?'':'none');
  svg.querySelectorAll('[data-caption]').forEach(n=>n.style.display=n.dataset.caption===role?'':'none');
 }
 showSouth(south);
 return {anim,pathLength,at,showSouth};
}
})();
