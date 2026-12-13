'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert');
const {chromium}=require('playwright');
const executablePath=process.env.CHROMIUM_PATH||chromium.executablePath();
if(!fs.existsSync(executablePath))throw Error('Chromium ontbreekt.');
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html',file=path.resolve(__dirname,name);
 if(!file.startsWith(__dirname+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.html')?'text/html':'application/octet-stream');
 res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const viewport of [{width:1280,height:900},{width:390,height:844}])for(const configured of [false,true]){
   const context=await browser.newContext({viewport}),page=await context.newPage(),errors=[],held=[];let requestCount=0;
   page.on('pageerror',error=>errors.push(error.message));
   await page.route(/\/config-v208\.js(?:\?|$)/,route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'config-v208.js'),'utf8')+`\nwindow.THREEB_START_CONFIG.userAccess.supabase.url=${JSON.stringify(configured?'https://example.invalid':'')};window.THREEB_START_CONFIG.userAccess.supabase.anonKey=${JSON.stringify(configured?'test':'')};`}));
   await page.route('https://cdn.jsdelivr.net/**',route=>{requestCount++;held.push(route);});
   // Table startup is public; owner=kruin deliberately requires a private database.
   await page.goto(`http://127.0.0.1:${server.address().port}/?entry=table#owner=user`);
   await page.waitForSelector('.table-svg',{timeout:12000});
   assert.equal(requestCount,0,'Optional services load on demand, not during startup');
   assert.equal(await page.locator('#personalAccount[open]').count(),0);
   assert.deepStrictEqual(errors,[]);
   await page.reload();await page.waitForSelector('.table-svg',{timeout:12000});
   assert.equal(requestCount,0,'Reload also works without the optional service');
   assert.deepStrictEqual(errors,[]);
   for(const route of held)await route.abort().catch(()=>{});
   await context.close();
  }
  console.log('OPSTARTCONTROLE OK: HTTP, public table entry and ordinary reload on desktop/mobile, with/without provider config; optional services do not block startup.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
