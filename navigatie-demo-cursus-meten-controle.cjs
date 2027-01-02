const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const dir=process.argv[2]||__dirname, read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const menu=read('menu.js'),index=read('index.html'),demo=read('demo-v208.js');
function el(){return {children:[],attrs:{},style:{},classList:{add(k){this[k]=true}},append(...c){this.children.push(...c)},setAttribute(k,v){this.attrs[k]=v}};}
function nav(deel,hash='#owner=user',dirty=false){
 const host=el(),brand=el(),frame=deel===null?null:{contentWindow:{hasThreeBSpoorChanges:()=>dirty}},doc={getElementById:id=>id==='work'?frame:host,createElement:el,querySelector:()=>brand,addEventListener(){}};
 vm.runInNewContext(menu,{document:doc,location:{search:deel===null?'':'?deel='+deel,hash},URLSearchParams,window:{addEventListener(){}},confirm:()=>false});
 return {host,frame,brand,doc};
}
for(const owner of ['user','kruin']){
 const hash='#owner='+owner;
 for(const [deel,label,src] of [['kaarten','Demo','./?demo=1'+hash],['cursus','Cursus','./?cursus=waaier'+(owner==='user'?'&uCourse=1':'')+hash],['tafel','Meten','./?entry=table&studio=1'+hash]]){
 const n=nav(deel,hash);assert.deepEqual(n.host.children.slice(0,3).map(x=>x.textContent),['Demo','Cursus','Meten']);
 assert.equal(n.frame.src,src);assert.equal(n.host.children.find(x=>x.textContent===label).attrs['aria-current'],'page');assert.equal(n.brand.attrs.href,'omgeving.html?deel=kaarten'+hash);
 assert.ok(n.host.children[3].children[1].children.some(e=>e.textContent==='Sporendemonstrator'&&e.href==='3b-demo.html'+hash));
 }
}
const legacy=nav(null);assert.equal(legacy.host.children[3].children[1].children.find(x=>x.textContent==='Sporendemonstrator').attrs['aria-current'],'page');
let prevented=false;nav('tafel','#owner=user',true).host.children[0].onclick({preventDefault(){prevented=true}});assert.ok(prevented);
const redirect=index.match(/<head><script>\s*([\s\S]*?)<\/script>/)[1];
function route(search,hash,embedded=false){let got;const win={};win.self=win;win.top=embedded?{}:win;vm.runInNewContext(redirect,{window:win,URLSearchParams,location:{search,hash,replace:x=>got=x}});return got;}
assert.equal(route('',''),'omgeving.html?deel=kaarten');assert.equal(route('?v=x','#owner=kruin'),'omgeving.html?deel=kaarten&v=x#owner=kruin');
for(const search of ['?demo=1','?entry=table&studio=1','?online=1','?editor=1','?cursus=waaier'])assert.equal(route(search,'#owner=user'),undefined);
assert.equal(route('','',true),undefined);assert.equal(route('','#other=1'),undefined);
for(const [asset,htmls] of [['menu.js',['3b-demo.html','omgeving.html']],['demo-v208.js',['index.html']]]){
 const hash=crypto.createHash('sha256').update(read(asset)).digest('hex').slice(0,12);for(const f of htmls)assert.ok(read(f).includes(asset+'?v='+hash),f+' asset hash');
}
assert.ok(demo.includes("if(phase===13){goCourse();return;}"));assert.ok(demo.includes("goCourse();};$('demoPrevious')"));assert.ok(demo.includes("Terug naar mijn werk"));
console.log('Navigatie Demo/Cursus/Meten: routes, oude ingang, waarschuwing, doorverwijzing en cache-ID OK (fixtures; geen echte browser).');
