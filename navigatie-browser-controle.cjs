'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=__dirname;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.readFile(file,(err,data)=>{if(err)return res.writeHead(404).end();res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({args:['--no-sandbox']});
 try{
  for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390});
   await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(20000);
   await page.goto(base);
   await page.waitForURL('**/omgeving.html?deel=kaarten');
   let frame=page.frameLocator('#work');
   await frame.locator('#guidedDemo').waitFor({state:'visible'});
   assert.equal(await frame.locator('#demoHeading').textContent(),'0 · het benedenacquit');
   for(const label of ['Demo','Cursus','Meten'])assert.ok(await page.getByRole('link',{name:label,exact:true}).isVisible(),label);
   if(width===390){
    const box=await frame.locator('#demoFigure').boundingBox();
    assert.ok(box&&box.width>120,'Swipe zone is visible');
    const cdp=await context.newCDPSession(page),x=Math.min(width-35,box.x+box.width*.8),y=Math.round(box.y+box.height*.5);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.max(30,x-100),y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
   }else await frame.locator('#demoNext').click();
   await frame.locator('#demoHeading').filter({hasText:'Waaier'}).waitFor({state:'visible'});
   assert.match(await frame.locator('#demoHeading').textContent(),/Waaier/);
   await frame.locator('#demoExit').click();
   await page.waitForURL('**/omgeving.html?deel=cursus&van=demo#owner=user');
   await page.waitForFunction(()=>document.querySelector('#work')?.getAttribute('src')?.includes('cursus=waaier')&&document.querySelector('#work')?.getAttribute('src')?.includes('van=demo'));
   assert.equal(await page.getByRole('link',{name:'Cursus',exact:true}).getAttribute('aria-current'),'page');
   await page.getByRole('link',{name:'Meten',exact:true}).click();
   await page.waitForURL('**/omgeving.html?deel=tafel#owner=user');
   await page.waitForFunction(()=>document.querySelector('#work')?.getAttribute('src')?.includes('entry=table&studio=1'));
   await page.frameLocator('#work').locator('#svgMount').waitFor({state:'attached'});
   assert.equal(await page.getByRole('link',{name:'Meten',exact:true}).getAttribute('aria-current'),'page');
   const desk=page.frameLocator('#work').locator('.sDesk[open]');
   await desk.waitFor({state:'visible'});
   assert.equal(await desk.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(250, 248, 239)');
   await desk.locator('.sEdit').waitFor({state:'visible'});
   await desk.locator('.sAccount').waitFor({state:'visible'});
   await desk.locator('.sAccount').click();
   await page.frameLocator('#work').locator('#personalAccount[open]').waitFor({state:'visible'});
   await page.getByRole('link',{name:'Demo',exact:true}).click();
   await page.frameLocator('#work').locator('#guidedDemo').waitFor({state:'visible'});
   await page.reload();
   await page.frameLocator('#work').locator('#guidedDemo').waitFor({state:'visible'});
   await page.goto(base+'3b-demo.html#owner=user');
   await page.locator('#board').waitFor({state:'visible'});
   assert.ok(await page.getByRole('link',{name:'Demo',exact:true}).isVisible());
   assert.deepEqual(errors,[],'Geen JavaScript-paginafouten');
   console.log(width+'px: echte browser – Demo/Cursus/Meten, herladen, oude sporendemonstrator OK; alle externe requests geblokkeerd.');
   await context.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
