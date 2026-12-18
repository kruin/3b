/* 3B · proefmodel na het eerste balcontact. Eenheden cm en s. */
(()=>{
'use strict';
const add=(a,b,k=1)=>({x:a.x+k*b.x,y:a.y+k*b.y});
const sub=(a,b)=>add(a,b,-1),len=a=>Math.hypot(a.x,a.y);
const dot=(a,b)=>a.x*b.x+a.y*b.y,scale=(a,k)=>({x:k*a.x,y:k*a.y});
const dist=(a,b)=>len(sub(a,b)),unit=a=>scale(a,1/len(a));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function leg(p,u,v,a,L,time){
 const endSpeed=Math.sqrt(Math.max(0,v*v-2*a*L)),s=Math.min(L,v*v/(2*a));
 const dt=2*s/(v+endSpeed);
 return {p,q:add(p,u,s),t:time,end:time+dt,v,a,u,endSpeed};
}
function at(path,t){
 const m=path.find(m=>m.end>=t);
 if(!m)return path.at(-1).q;
 const dt=Math.max(0,t-m.t);
 return add(m.p,m.u,dt*(m.v-.5*m.a*dt));
}
function flight(p,u,speed,options,bounds,route){
 const path=[];let time=0;
 const {lo,xmax,ymax}=bounds,{drag,retention}=options;
 for(let j=0;j<90&&speed>.01&&time<30;j++){
  let L,dx,dy;
  if(route){
   if(!route[j])break;
   const v=sub(route[j],p);L=len(v);if(L<1e-6)continue;u=unit(v);
  }else{
   const edge=(x,d,max)=>Math.abs(d)<1e-10?Infinity:((d>0?max:lo)-x)/d;
   dx=edge(p.x,u.x,xmax);dy=edge(p.y,u.y,ymax);L=Math.max(0,Math.min(dx,dy));
  }
  const m=leg(p,u,speed,drag,L,time);
  path.push(m);p=m.q;time=m.end;speed=m.endSpeed;
  if(!speed)break;
  if(route)speed*=retention;
  else{
   const bounce={x:u.x*(dx<=dy+1e-7?-retention:1),y:u.y*(dy<=dx+1e-7?-retention:1)};
   speed*=len(bounce);u=unit(bounce);
  }
 }
 return path;
}
// Segmenttest binnen elke tijdstap, inclusief de momenten van bandcontact.
function hit(a,b,D){
 const u=sub(b,a),c=dot(a,a)-D*D,d=dot(a,u),s=dot(u,u);
 if(c<=1e-8)return 0;
 if(d>=0||s===0||d*d<s*c)return Infinity;
 const t=c/(-d+Math.sqrt(Math.max(0,d*d-s*c)));
 return t<=1?t:Infinity;
}
function scan(p1,p2,red,D,limit,first=false){
 const steps=[0,limit,...p1.concat(p2).map(p=>p.end).filter(t=>t<limit)];
 for(let i=1;i<limit*200;i++)steps.push(i/200);
 steps.sort((a,b)=>a-b);
 let t=0,b1=at(p1,0),b2=at(p2,0),apart=first;
 for(const next of steps){
  if(next<=t)continue;
  const n1=at(p1,next),n2=at(p2,next);
  const hits=[apart?hit(sub(b1,b2),sub(n1,n2),D):Infinity,hit(sub(b1,red),sub(n1,red),D),hit(sub(b2,red),sub(n2,red),D)];
  const f=Math.min(...hits);
  if(f<=1)return {time:t+(next-t)*f,event:[first?'eerste':'klos','doel','rood'][hits.indexOf(f)]};
  if(dist(n1,n2)>D+1e-6)apart=true;
  t=next;b1=n1;b2=n2;
 }
 return {time:limit,event:p1.at(-1).endSpeed>0?'einde':'stil'};
}
function run(src,red,opt){
 const {widthCm:w,heightCm:h,inset}=src.geometry,r=src.radiusCm,D=2*r;
 const parts=src.journey.filter(p=>p.key!=='uitloop');
 if(!parts.length||parts[0].key!=='neus')throw Error('Geen aaneengesloten Neus voor dit spoor.');
 const bounds={lo:inset,xmax:w-inset,ymax:h-inset};
 const inside=p=>p.x>=inset-1e-5&&p.x<=bounds.xmax+1e-5&&p.y>=inset-1e-5&&p.y<=bounds.ymax+1e-5;
 const nose=parts[0],along=sub(nose.to,nose.from);
 if(!len(along)||!Number.isFinite(r)||!Number.isFinite(inset))throw Error('Onvolledige tafelgegevens.');
 if(opt.los){
  const pos=parts.find(p=>p.key===opt.part);
  if(!pos)throw Error('Kies een beschikbare lijn na de Neus.');
  const white=nose.from,yellow=add(pos.from,sub(pos.to,pos.from),opt.position/100);
  if(!inside(white)||!inside(yellow))throw Error('De gekozen ligging valt buiten het speelvlak.');
  if(Math.min(dist(white,red),dist(yellow,red),dist(white,yellow))<=D)throw Error('Verplaats B2 of kies een andere lijn. De ballen raken elkaar al.');
  const one=flight(white,unit(along),opt.speed,opt,bounds,parts.map(p=>p.to));
  const two=[{p:yellow,q:yellow,u:{x:0,y:0},v:0,a:0,t:0,end:one.at(-1).end}];
  const result=scan(one,two,red,D,two[0].end,true);
  const bandTime=one[0].endSpeed>0?one[0].end:Infinity;
  return {...result,one,two,red,v1:opt.speed,v2:0,r,plan:[white,...parts.map(p=>p.to)],los:true,bandTime,split:Math.min(bandTime,result.time)};
 }
 const dir=unit(along),normal=scale({x:-dir.y,y:dir.x},opt.side);
 const white=add(nose.from,along,opt.start/100),yellow=add(white,normal,D);
 if(!inside(white)||!inside(yellow))throw Error('B1 of B2 ligt buiten het speelvlak. Verplaats het contact langs de Neus of wissel van kant.');
 if(Math.min(dist(white,red),dist(yellow,red))<D)throw Error('Een bal overlapt B3. Verplaats het contact of kies de andere kant.');
 if(parts.some((p,j)=>!inside(p.to)||j&&dist(parts[j-1].to,p.from)>.001))throw Error('Het opgeslagen spoor is niet aaneengesloten.');
 // Ideale elastische botsing van gelijke massa’s, B2 lag stil.
 const tangent=1-opt.thick/100,v1=opt.speed*tangent,v2=opt.speed*Math.sqrt(1-tangent*tangent);
 const one=flight(white,dir,v1,opt,bounds,parts.map(p=>p.to));
 const two=flight(yellow,normal,v2,opt,bounds);
 if(!one.length||!two.length)throw Error('Geen bruikbaar spoor.');
 const limit=one.at(-1).end;
 const result=scan(one,two,red,D,limit);
 // Korte aanloop tot het contact, langs de som van beide uitgaande snelheden.
 const incoming=unit(add(scale(dir,v1),normal,v2));
 let length=30;
 while(length>.02){
  const p=add(white,incoming,-length);
  if(inside(p)&&dist(add(white,incoming,clamp(dot(sub(red,white),incoming),-length,0)),red)>D)break;
  length*=.7;
 }
 if(length<=.02)length=0;
 const pre=leg(add(white,incoming,-length),incoming,Math.sqrt(opt.speed**2+2*opt.drag*length),opt.drag,length,0);
 const split=pre.end;
 for(const m of one.concat(two)){m.t+=split;m.end+=split}
 one.unshift(pre);two.unshift({p:yellow,q:yellow,t:0,end:split,v:0,a:0,u:{x:0,y:0}});
 return {...result,time:result.time+split,split,one,two,red,v1,v2,r,plan:[white,...parts.map(p=>p.to)]};
}
const api={run,at,hit,scan};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else window.ThreeBKlos=api;
})();