'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const project='https://kxeifjlsvzhseddfhucd.supabase.co';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://local'),file=path.join(__dirname,url.pathname.replace(/\/$/,'/index.html'));
  fs.readFile(file,(e,raw)=>{if(e)return res.writeHead(404).end();let content=raw;
    if(file.endsWith('account-config-v208.js')&&url.searchParams.has('qa'))content=raw.toString().replace(/enabled:(true|false)/,'enabled:'+String(url.searchParams.get('qa')!=='off'));
    // All account service calls are intercepted below. This test never sends real email.
    if(file.endsWith('index.html'))content=raw.toString().replace(/account-config-v208.js\?v=v208-r\d+/,'account-config-v208.js?qa='+(url.searchParams.has('guest')?'off':'1'));
    if(file.endsWith('app-v208.js'))content=raw.toString().replace('window.ThreeBAccount?.install({payload:tableFilePayload,restore:restorePersonalTable,download:downloadTableFile});','window.__accountQa={payload:tableFilePayload,restore:restorePersonalTable,download:downloadTableFile};window.ThreeBAccount?.install(window.__accountQa);');
    res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'application/octet-stream');res.end(content);
  });
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    for(const width of [390,1280]){
      const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),errors=[],calls=[];
      page.on('pageerror',e=>errors.push(e.message));
      const docs=new Map(),versions=new Map();let activeEmail='',offline=false,saveCalls=0;
      await page.route(project+'/**',async route=>{
        const req=route.request(),url=new URL(req.url()),body=req.postDataJSON?.();calls.push({path:url.pathname,method:req.method()});
        if(offline)return route.abort('failed');
        const reply=(value,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)});
        if(url.pathname==='/auth/v1/otp'){activeEmail=body.email;return reply({});}
        if(url.pathname==='/auth/v1/verify'){
          if(body.token!=='123456')return reply({code:'otp_expired'},403);
          return reply({access_token:'fake-access',refresh_token:'fake-refresh',expires_in:3600,user:{id:activeEmail,email:activeEmail}});
        }
        if(url.pathname==='/auth/v1/user')return reply({id:activeEmail,email:activeEmail});
        if(url.pathname==='/auth/v1/logout')return reply({});
        assert.equal(req.headers().authorization,'Bearer fake-access');
        if(url.pathname==='/rest/v1/rpc/save_waaier_table'){
          saveCalls++;let id=body.p_id||'00000000-0000-0000-0000-000000000001',old=docs.get(id);
          if(old&&old.revision!==body.p_expected_revision)return reply({code:'40001'},409);
          const doc={id,owner:activeEmail,name:body.p_payload.tableName,revision:(old?.revision||0)+1,payload:body.p_payload,updated_at:new Date().toISOString()};
          docs.set(id,doc);versions.set(id+':'+doc.revision,{...doc,table_id:id,saved_at:doc.updated_at});return reply(doc);
        }
        if(url.pathname==='/rest/v1/waaier_tables'){
          const id=url.searchParams.get('id')?.slice(3);return reply(id?(docs.has(id)&&docs.get(id).owner===activeEmail?[docs.get(id)]:[]):[...docs.values()].filter(d=>d.owner===activeEmail).map(({payload,...d})=>d));
        }
        if(url.pathname==='/rest/v1/waaier_table_versions'){
          const id=url.searchParams.get('table_id').slice(3),rev=url.searchParams.get('revision')?.slice(3);
          return reply(rev?[versions.get(id+':'+rev)].filter(Boolean):[...versions.values()].filter(d=>d.id===id));
        }
        throw Error('Unexpected service call: '+url.pathname);
      });
      page.on('dialog',d=>d.accept());
      await page.goto(base+'?editor=1#owner=user');await page.waitForSelector('#spoorScreen[open]');
      await page.locator('#closeSpoorScreen').click();assert.equal(calls.length,0,'no requests before opening account');
      const source=await page.evaluate(()=>JSON.stringify(window.THREEB_KRUIN_VALUES));
      await page.evaluate(()=>window.openThreeBPersonalAccount());await page.waitForSelector('#personalAccount[open]');
      const dialog=page.locator('#personalAccount'),email=dialog.locator('[name=email]'),code=dialog.locator('[name=code]');
      await email.fill('table@example.invalid');await dialog.locator('[data-email-form] button').click();await code.waitFor({state:'visible'});
      assert(await dialog.locator('[data-email-form] button').isDisabled());
      await code.fill('000000');await dialog.locator('[data-code-form] button').click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('ongeldig'));
      assert.equal(await dialog.locator('[data-signed-in]').isVisible(),false);
      await code.fill('123456');await dialog.locator('[data-code-form] button').click();await dialog.locator('[data-signed-in]').waitFor({state:'visible'});
      assert.equal(saveCalls,0,'login does not upload');
      await dialog.locator('[data-table-name]').fill('Club · tafel 7 · vanaf bar');await dialog.locator('[data-save]').click();
      await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('Online bewaard'));
      assert.equal(saveCalls,1);const [id]=docs.keys();
      const saved=docs.get(id).payload;assert.equal(saved.integrity.algorithm,'SHA-256');assert(!JSON.stringify(saved).includes('fake-access'));assert(!JSON.stringify(saved).includes('table@example.invalid'));
      assert.equal(await page.evaluate(p=>window.ThreeBVersionSafety.verify(p).then(()=>true),saved),true);
      await dialog.locator('[data-close]').click();await page.evaluate(()=>window.openThreeBPersonalAccount());await page.waitForFunction(()=>document.querySelector('#personalAccount [data-binding]').textContent.includes('revisie 1'));
      docs.get(id).revision=2;await dialog.locator('[data-save]').click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('Nieuwere online versie'));
      assert.equal(saveCalls,1,'stale document must not upload');docs.get(id).revision=1;
      offline=true;await dialog.locator('[data-save]').click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('Geen verbinding'));offline=false;
      await dialog.getByRole('button',{name:'Reservekopieën',exact:true}).click();await dialog.getByRole('button',{name:/Download revisie 1/}).waitFor();
      const downloadPromise=page.waitForEvent('download');await dialog.getByRole('button',{name:/Download revisie 1/}).click();
      const dl=await downloadPromise;assert.match(dl.suggestedFilename(),/Club-tafel-7-vanaf-bar.*_NL.*online-revisie-1\.json$/);
      const previous=await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2'));
      const bad=structuredClone(saved);bad.state.tableName='Corrupt';docs.get(id).payload=bad;
      await dialog.getByRole('button',{name:'Open deze tafel',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('beschadigd'));
      assert.equal(await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2')),previous);
      const future=await page.evaluate(async p=>{p.appVersion='v208-r999999';delete p.integrity;return window.ThreeBVersionSafety.verify(p);},saved);
      docs.get(id).payload=future;await dialog.getByRole('button',{name:'Open deze tafel',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('nieuwste productieversie'));
      assert.equal(await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2')),previous);
      docs.get(id).payload=saved;await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),dialog.getByRole('button',{name:'Open deze tafel',exact:true}).click()]);
      await page.waitForFunction(()=>window.ThreeBVersionSafety?.list);await page.waitForFunction(async()=> (await window.ThreeBVersionSafety.list()).length>0);
      const backups=await page.evaluate(()=>window.ThreeBVersionSafety.list());assert(backups[0].name.includes('_NL_'));assert(backups[0].name.includes('voor-online-terugladen'));
      assert.equal(await page.evaluate(()=>JSON.stringify(window.THREEB_KRUIN_VALUES)),source);
      await page.evaluate(()=>window.openThreeBPersonalAccount());await dialog.locator('[data-signed-in]').waitFor({state:'visible'});
      await page.waitForFunction(()=>document.querySelector('#personalAccount [data-binding]').textContent.includes('revisie 1'));
      await page.screenshot({path:'/workspace/online-tafel-'+width+'.png'});
      const localBeforeLogout=await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2'));await dialog.locator('[data-more] summary').click();
      const currentDownload=p=>p.waitForEvent('download');const currentDownloadPromise=currentDownload(page);
      await dialog.locator('[data-more] [data-download]').click();const currentFile=await currentDownloadPromise;
      const currentJson=fs.readFileSync(await currentFile.path(),'utf8');assert(!currentJson.includes('fake-access'));assert(!currentJson.includes('fake-refresh'));assert(currentFile.suggestedFilename().endsWith('.json'));
      await dialog.locator('[data-logout]').click();await dialog.locator('[data-login]').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2')),localBeforeLogout);
      assert.equal(await page.evaluate(()=>Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)).some(k=>k.startsWith('3b-account-session-v1:')&&sessionStorage.getItem(k))),false);
      // A different account must not inherit the previous account's remote binding.
      await email.fill('second@example.invalid');
      // Reload removes the resend timer; no real mails are sent by this fixture.
      await page.reload();await page.waitForFunction(()=>window.openThreeBPersonalAccount);await page.evaluate(()=>window.openThreeBPersonalAccount());
      await email.fill('second@example.invalid');await dialog.locator('[data-email-form] button').click();await code.waitFor({state:'visible'});
      await code.fill('123456');await dialog.locator('[data-code-form] button').click();await dialog.locator('[data-signed-in]').waitFor({state:'visible'});
      await page.waitForFunction(()=>document.querySelector('#personalAccount [data-tables]').textContent.includes('Nog geen online tafels'));
      assert((await dialog.locator('[data-binding]').textContent()).includes('nog niet'));
      assert.equal(saveCalls,1,'changing accounts never uploads the old local table');
      assert.deepEqual(errors,[]);console.log(width,'OTP, local-first, sealed JSON, named backup on load, persisted binding, revisions, conflicts, corruption, newer version, offline, logout checked.');await page.close();
    }
    for(const width of [320,390,1280]){
      const p=await browser.newPage({viewport:{width,height:844}}),net=[];
      await p.route(project+'/**',r=>{net.push(r.request().url());return r.abort();});
      await p.goto(base+'?online=1#owner=user');await p.waitForSelector('#personalAccount[open]');
      assert.equal(net.length,0);await p.locator('#personalAccount [data-close]').click();
      const main=p.locator('#openPersonalAccountMain');await main.waitFor({state:'visible'});
      for(const id of ['openPersonalAccountMain','openSpoorEditorMain']){
        const box=await p.locator('#'+id).boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=844);
      }
      await p.screenshot({path:'/workspace/mijn-tafels-main-'+width+'.png'});
      await main.click();await p.waitForSelector('#personalAccount[open]');await p.locator('#personalAccount [data-close]').click();
      await p.evaluate(()=>{window.__oldDirty=window.hasThreeBSpoorChanges;window.hasThreeBSpoorChanges=()=>true;window.openThreeBPersonalAccount();});
      assert.equal(await p.locator('#personalAccount').evaluate(n=>n.open),false);assert(await p.locator('#userFileVersionNotice').isVisible());
      await p.evaluate(()=>window.hasThreeBSpoorChanges=window.__oldDirty);await p.close();
    }
    for(const suffix of ['#owner=kruin','test3b/#owner=user','?guest=1#owner=user']){
      const p=await browser.newPage();await p.goto(base+suffix);await p.waitForFunction(()=>window.ThreeBAccount);assert.equal(await p.locator('#openPersonalAccount').count(),0);await p.close();
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
