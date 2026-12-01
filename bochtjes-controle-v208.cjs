'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const server=http.createServer((req,res)=>{const f=path.join(__dirname,new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'text/css');res.end(b);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=process.env.LIVE_URL||'http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
for(const role of ['user','kruin'])for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'?entry=table&v=v208-r147#owner='+role);
 if(role==='kruin'){if(!process.env.KRUIN_TEST_DB)throw Error('Set KRUIN_TEST_DB to a disposable fixture');await p.waitForFunction(()=>typeof window.ThreeBDatabaseWorkspace?.open==='function');await p.evaluate(async bytes=>window.ThreeBDatabaseWorkspace.open(new File([new Uint8Array(bytes)],'bochtjes-disposable.sqlite3'),{startInPlace:true}),Array.from(fs.readFileSync(process.env.KRUIN_TEST_DB)));}
 await p.waitForFunction(()=>typeof window.openThreeBReferenceContents==='function');await p.evaluate(()=>window.openThreeBReferenceContents());await p.waitForSelector('#referenceContentsDialog[open]');
 const topics=p.locator('#referenceTopics');assert.equal(await topics.locator('button').textContent(),'Patronen');
 assert.equal(await topics.locator('a').count(),role==='kruin'?1:0);
 const before=await p.evaluate(()=>({table:localStorage.getItem('3b-canonical-west-v2'),source:JSON.stringify(window.THREEB_KRUIN_VALUES)}));
 if(role==='kruin'){
  assert.equal(new URL(await topics.locator('a').getAttribute('href'),base).searchParams.get('owner'),'kruin');
  const popup=p.waitForEvent('popup');await topics.locator('a').click();const d=await popup;await d.waitForLoadState('domcontentloaded');assert(await d.locator('h1').isVisible());assert((await d.locator('#jaspers').textContent()).includes('Referentie nog toevoegen'));assert.equal(new URL(d.url()).searchParams.get('owner'),'kruin');assert.equal(new URL(await d.locator('[data-kruin-app-link]').getAttribute('href'),d.url()).hash,'#owner=kruin');
  const link=d.locator('#via-b2 a[href*="kop-a"]');assert.equal(new URL(await link.getAttribute('href'),d.url()).searchParams.get('owner'),'kruin');await link.click();await d.waitForURL(/kop-a\.html/);assert.equal(new URL(d.url()).searchParams.get('owner'),'kruin');assert(await d.locator('[data-kruin-topic=bochtjes]').isVisible());await d.close();
 }else assert.equal(await p.locator('a[href*="bochtjes.html"]').count(),0,'U has no Bochtjes app entry');
 assert.deepEqual(await p.evaluate(()=>({table:localStorage.getItem('3b-canonical-west-v2'),source:JSON.stringify(window.THREEB_KRUIN_VALUES)})),before,'topic scope preserves current table and reference');
 await topics.locator('button').click();await p.waitForSelector('#courseContentsDialog[open]');assert.equal(await p.locator('[data-bochtjes-entry=course]').count(),role==='kruin'?1:0);await p.locator('#closeCourseContents').click();await p.evaluate(()=>window.openThreeBLaterViaTwo());await p.waitForSelector('#lklLesson1[open][data-line="via-bal-2"]');assert.equal(await p.locator('#viaBallTwoIntro a[href*="bochtjes"]').count(),role==='kruin'?1:0);
 await p.evaluate(()=>window.ThreeBEditorEntry.open({track:'VIJF',table:'klein',line:'kop'}));await p.waitForSelector('#spoorScreen[open]');assert((await p.locator('#editorTaskInstruction').textContent()).includes('vlak vóór Noord, na herstel vanaf West'));const kopPopup=p.waitForEvent('popup');await p.locator('#editorKopExplanation').click();const kopDoc=await kopPopup;await kopDoc.waitForLoadState('domcontentloaded');assert.equal(new URL(kopDoc.url()).searchParams.get('v'),'v208-r147');assert.equal(await kopDoc.locator('a[href*="bochtjes.html"]').count(),role==='kruin'?1:0);await kopDoc.close();
 const d=await p.context().newPage(),owner=role==='kruin'?'&owner=kruin':'';
 for(const name of ['index.html','kop-a.html']){await d.goto(base+'doc/'+name+'?v=v208-r147'+owner);await d.waitForFunction(()=>document.readyState==='complete');assert.equal(await d.locator('a[href*="bochtjes.html"]').count(),role==='kruin'?1:0);}
 await d.goto(base+'doc/bochtjes.html?v='+(role==='user'?'v208-r146':'v208-r147')+owner);
 if(role==='user'){
  await d.waitForURL(url=>!url.pathname.includes('/doc/')&&url.searchParams.get('les')==='6');await d.waitForSelector('#lklLesson1[open][data-line="aankomsten-zuid"]');assert.equal(new URL(d.url()).hash,'#owner=user');assert.equal(await d.locator('a[href*="bochtjes.html"]').count(),0);await d.screenshot({path:'/workspace/bochtjes-user-meetresultaten-'+width+'.png'});
  for(const name of ['HANDLEIDING-GEBRUIKER.md','doc/patrooncursussen.md']){const text=await p.evaluate(async url=>(await fetch(url)).text(),base+name);assert(!/bochtjes/i.test(text),'shared user document does not promote Bochtjes');}
 }else{assert(await d.locator('h1').isVisible());assert(new URL(d.url()).pathname.endsWith('/doc/bochtjes.html'));assert((await d.locator('main').textContent()).includes('KLK · trekbal'));await d.screenshot({path:'/workspace/bochtjes-kruin-'+width+'-r147.png',fullPage:true});}
 assert.deepEqual(errors,[]);await d.close();await context.close();console.log(role,width,'topic scope across app/course/docs, retained Kop A, explicit Kruin role, legacy U link redirects to results; table unchanged');
}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
