'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const project='https://kxeifjlsvzhseddfhucd.supabase.co';
const server=http.createServer((req,res)=>{const file=path.join(__dirname,new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));fs.readFile(file,(error,body)=>{if(error)return res.writeHead(404).end();res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(body);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),page=await context.newPage(),errors=[];page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
 await context.route(project+'/**',route=>{const url=new URL(route.request().url());let data={};if(url.pathname.endsWith('/verify'))data={access_token:'test-access',refresh_token:'test-refresh',expires_in:3600,user:{id:'test-user',email:'test@example.invalid'}};else if(url.pathname.endsWith('/user'))data={id:'test-user',email:'test@example.invalid'};else if(url.pathname==='/rest/v1/waaier_tables')data=[];return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});});
 await page.goto(base+'?cursus=waaier#owner=user');await page.waitForSelector('#personalAccount[open]');
 await page.locator('#personalAccount [name=email]').fill('test@example.invalid');await page.locator('#personalAccount [data-email-form] button').click();await page.locator('#personalAccount [name=code]').fill('123456');await page.locator('#personalAccount [data-code-form] button').click();
 await page.waitForSelector('#courseExplanation[open]');assert.equal(await page.locator('#lklLesson1[open]').count(),0,'explanation precedes first lesson');
 assert.equal(await page.locator('#courseExplanation .course-approach-body').count(),1);
 assert.equal(await page.locator('#courseContentsDialog .course-approach-body,#meetbasisIntro .course-approach-body').count(),0,'contents and foundation refer to the explanation');
 const tableBefore=await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2'));
 if(width===390){
  assert(await page.locator('#courseExplanation .card-swipe-hint').isVisible());
  const swipe=async(dx,dy)=>page.locator('#courseExplanationBody .course-approach-goal').evaluate((el,{dx,dy})=>{const b=el.getBoundingClientRect(),x=Math.min(innerWidth-50,b.left+180),y=b.top+12;el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[new Touch({identifier:1,target:el,clientX:x,clientY:y})]}));el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[new Touch({identifier:1,target:el,clientX:x+dx,clientY:y+dy})]}));},{dx,dy});
  await swipe(-10,90);assert(await page.locator('#courseExplanation').isVisible(),'vertical scrolling does not advance');
  await page.screenshot({path:'/workspace/cursus-uitleg-390.png'});
  await swipe(-100,4);
 }else{await page.screenshot({path:'/workspace/cursus-uitleg-1280.png'});await page.locator('#courseExplanationNext').focus();await page.keyboard.press('Enter');}
 await page.waitForSelector('#lklLesson1[open]');assert.equal(await page.locator('#courseExplanation[open]').count(),0);
 const position=await page.evaluate(()=>window.ThreeBCoursePosition.get());
 const checkpoint=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.includes('herstelcursus'))));
 await page.evaluate(()=>window.ThreeBCourseExplanation.open());await page.waitForSelector('#courseExplanation[open]');
 assert.equal(await page.locator('#courseExplanation .course-approach-body').count(),1);
 await page.locator('#courseExplanationNext').evaluate(b=>b.click());await page.waitForSelector('#lklLesson1[open]');
 assert.deepEqual(await page.evaluate(()=>window.ThreeBCoursePosition.get()),position,'reading explanation preserves course position');
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.includes('herstelcursus')))),checkpoint,'reading explanation preserves checkpoint');
 assert.equal(await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2')),tableBefore,'explanation does not change table data');
 await page.reload();await page.waitForSelector('#lklLesson1[open]');assert.equal(await page.locator('#courseExplanation[open]').count(),0,'returning student resumes without repeated explanation');
 await page.goto(base+'?cursus=waaier&van=demo#owner=user');await page.waitForSelector('#lklLesson1[open]');assert.equal(await page.locator('#courseExplanation[open]').count(),0,'demo entry does not repeat explanation');assert.equal(await page.locator('#lklLesson1').getAttribute('data-lesson'),'6');
 assert.deepEqual(errors,[]);await context.close();console.log('PASS Uitleg first, one source, navigation, resume, demo entry, no data change: '+width);
}}finally{await browser.close();server.close();}})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
