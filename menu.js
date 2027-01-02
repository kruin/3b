(()=>{
const frame=document.getElementById('work'),host=document.getElementById('sections');
const owner=new URLSearchParams(location.hash.slice(1)).get('owner')==='kruin'?'kruin':'user',suffix='#owner='+owner;
const course=(owner==='user'?'&uCourse=1':'')+(new URLSearchParams(location.search).get('van')==='demo'?'&van=demo':'')+suffix;
const pages=[
 ['kaarten','Demo','?demo=1'+suffix],
 ['cursus','Cursus','?cursus=waaier'+course],
 ['tafel','Meten','?entry=table&studio=1'+suffix],
 ['inhoud','Lessen','?cursus=inhoud'+course],
 ['namen','Begrippen','?cursus=namen'+course],
 ['online','Mijn tafels online','?online=1'+suffix],
 ['demo','Sporendemonstrator',''],
 ['uitleg','Documentatie','doc/index.html']
];
if(frame)pages.splice(3,0,['b0','B0 · Nulband','nulband.html?v=b0gelijk'+suffix],['correctie','Correctie','?h3=correctie'+course]);
const selected=frame?(pages.find(p=>p[0]===new URLSearchParams(location.search).get('deel'))||pages[1]):pages.find(p=>p[0]==='demo');
const href=k=>k==='demo'?'3b-demo.html'+suffix:'omgeving.html?deel='+k+suffix;
const build=([id,title])=>{
 const a=document.createElement('a');a.href=href(id);a.textContent=title;
 if(id===selected[0])a.setAttribute('aria-current','page');
 a.onclick=e=>{if(frame?.contentWindow?.hasThreeBSpoorChanges?.()&&!confirm('Je hebt nog onbewaarde wijzigingen. Dit onderdeel verlaten?'))e.preventDefault()};
 return a;
};
document.querySelector(".brand")?.setAttribute("href",href("kaarten"));
host.append(...pages.slice(0,3).map(build));
const more=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('div');
summary.textContent='Meer';list.append(...pages.slice(3).map(build));const version=document.createElement('small');version.textContent='3B v208-r214';version.style.cssText='display:block;padding:10px 14px;color:#ffbf58';list.append(version);more.append(summary,list);host.append(more);
if(pages.indexOf(selected)>2)summary.classList.add('chosen');
window.addEventListener('blur',()=>more.open=false);
document.addEventListener('click',e=>{if(!more.contains(e.target))more.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')more.open=false});
if(frame){
 document.title='3B v208-r214 · '+selected[1];frame.title=selected[1];
 frame.src='./'+selected[2];
}
})();
