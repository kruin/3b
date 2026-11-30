'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const project='https://kxeifjlsvzhseddfhucd.supabase.co';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://local'),file=path.join(__dirname,url.pathname.replace(/\/$/,'/index.html'));
  fs.readFile(file,(e,raw)=>{if(e)return res.writeHead(404).end();let content=raw;
    if(file.endsWith('account-config-v208.js')&&url.searchParams.has('qa'))content=raw.toString().replace(/enabled:(true|false)/,'enabled:'+String(url.searchParams.get('qa')!=='off'));
    // All account service calls are intercepted below. This test never sends real email.
    if(file.endsWith('index.html'))content=raw.toString().replace(/account-config-v208.js\?v=v208-r\d+/,'account-config-v208.js?qa='+(url.searchParams.has('guest')?'off':'1'));
    if(file.endsWith('app-v208.js'))content=raw.toString().replace('window.ThreeBAccount?.install({payload:tableFilePayload,restore:restorePersonalTable,download:downloadTableFile,template:newPersonalTablePayload,localId:()=>state.localTableId});','window.__accountQa={payload:tableFilePayload,restore:restorePersonalTable,download:downloadTableFile,template:newPersonalTablePayload,localId:()=>state.localTableId};window.ThreeBAccount?.install(window.__accountQa);');
    res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'application/octet-stream');res.end(content);
  });
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    for(const width of [390,1280]){
      const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),errors=[],calls=[];
      page.setDefaultTimeout(12000);page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack);});
      const docs=new Map(),versions=new Map();let activeEmail='',offline=false,saveCalls=0;
      const handle=async route=>{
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
          saveCalls++;let id=body.p_id||'00000000-0000-0000-0000-'+String(docs.size+1).padStart(12,'0'),old=docs.get(id);
          if(old&&old.revision!==body.p_expected_revision)return reply({code:'40001'},409);
          const doc={id,owner:activeEmail,name:body.p_payload.tableName,revision:(old?.revision||0)+1,payload:body.p_payload,updated_at:new Date().toISOString()};
          docs.set(id,doc);versions.set(id+':'+doc.revision,{...doc,table_id:id,saved_at:doc.updated_at});return reply(doc);
        }
        if(url.pathname==='/rest/v1/waaier_tables'){
          const id=url.searchParams.get('id')?.slice(3);return reply(id?(docs.has(id)&&docs.get(id).owner===activeEmail?[docs.get(id)]:[]):[...docs.values()].filter(d=>d.owner===activeEmail).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).map(({payload,...d})=>d));
        }
        if(url.pathname==='/rest/v1/waaier_table_versions'){
          const id=url.searchParams.get('table_id').slice(3),rev=url.searchParams.get('revision')?.slice(3);
          return reply(rev?[versions.get(id+':'+rev)].filter(Boolean):[...versions.values()].filter(d=>d.id===id));
        }
        throw Error('Unexpected service call: '+url.pathname);
      };await page.context().route(project+'/**',handle);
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
      await dialog.locator('[data-refresh]').click();await dialog.getByRole('button',{name:'Reservekopieën',exact:true}).click();await dialog.getByRole('button',{name:/Download revisie 1/}).waitFor();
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
      // Edit the current table through the real editor, then prove a fresh table has none of those drafts.
      await dialog.locator('[data-close]').click();if(!await page.locator('#spoorScreen').evaluate(n=>n.open))await page.locator('#openSpoorEditorMain').click();await page.waitForSelector('#spoorScreen[open]');
      if(await page.locator('#userFileVersionNotice button').count())await page.locator('#userFileVersionNotice button').click();
      await page.locator('#editorLineSelect').selectOption('neus');
      const ownInput=page.locator('#spoorScreen tr[data-line=neus] input[data-side=A]');await ownInput.fill('51');await ownInput.dispatchEvent('change');
      await page.locator('#saveSpoorScreen').click();await page.waitForFunction(()=>document.querySelector('#spoorScreenStatus').textContent.includes('bewaard'));
      await page.locator('#closeSpoorScreen').click();if(await page.locator('#userFileVersionNotice button').count())await page.locator('#userFileVersionNotice button').click();await page.locator('#openPersonalAccountMain').click();await page.waitForSelector('#personalAccount[open]');
      const originalOwn=await page.evaluate(()=>window.__accountQa.payload().state);
      assert(Object.keys(originalOwn.lklUserDrafts||{}).length>0);
      const sourceOnline=JSON.stringify(docs.get(id));
      const sourceLocalId=await page.evaluate(()=>window.__accountQa.localId());
      async function newForm(name,sourceId){await dialog.locator('[data-create]').click();await dialog.locator('[data-new-name]').fill(name);await dialog.locator('[data-new-source]').selectOption(sourceId);}
      async function finishNew(name){await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),dialog.locator('[data-create-form] button[type=submit]').click()]);await page.waitForFunction(()=>window.openThreeBPersonalAccount);await page.evaluate(()=>window.openThreeBPersonalAccount());await page.waitForFunction(name=>document.querySelector('#personalAccount [data-last-name]').textContent===name,name);}
      await newForm('Kopie browser','browser');assert(await dialog.locator('[data-new-size]').isHidden());const sourceBox=await dialog.locator('[data-new-source]').boundingBox(),dialogBox=await dialog.boundingBox();assert(sourceBox.x+sourceBox.width<=dialogBox.x+dialogBox.width-8,'source selector stays inside the mobile dialog');
      await page.screenshot({path:'/workspace/nieuwe-tafel-bron-'+width+'.png'});
      await finishNew('Kopie browser');
      const browserCopy=await page.evaluate(()=>window.__accountQa.payload());
      assert.deepEqual(browserCopy.state.lklUserDrafts,originalOwn.lklUserDrafts);
      assert.equal(browserCopy.state.ui.editTable,originalOwn.ui.editTable);
      assert.equal(browserCopy.state.personalTableOrigin.kind,'browser');
      assert.notEqual(await page.evaluate(()=>window.__accountQa.localId()),sourceLocalId);
      assert.notEqual(browserCopy.state.fileVersionData.dataRevision,originalOwn.fileVersionData.dataRevision);
      assert.equal(JSON.stringify(docs.get(id)),sourceOnline,'source online table untouched');
      assert.equal(docs.size,2);assert.equal(saveCalls,2);
      await dialog.locator('[data-close]').click();if(!await page.locator('#spoorScreen').evaluate(n=>n.open))await page.locator('#openSpoorEditorMain').click();await page.waitForSelector('#spoorScreen[open]');
      if(await page.locator('#userFileVersionNotice button').count())await page.locator('#userFileVersionNotice button').click();
      await page.locator('#editorLineSelect').selectOption('neus');
      const copiedInput=page.locator('#spoorScreen tr[data-line=neus] input[data-side=A]');await copiedInput.fill('52');await copiedInput.dispatchEvent('change');
      await page.locator('#saveSpoorScreen').click();await page.waitForFunction(()=>document.querySelector('#spoorScreenStatus').textContent.includes('bewaard'));await page.locator('#closeSpoorScreen').click();
      if(await page.locator('#userFileVersionNotice button').count())await page.locator('#userFileVersionNotice button').click();await page.evaluate(()=>window.openThreeBPersonalAccount());
      await dialog.locator('[data-save]').click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('Online bewaard'));
      assert.equal(JSON.stringify(docs.get(id)),sourceOnline,'editing and saving the copy leaves the source unchanged');
      assert.equal([...docs.values()].find(d=>d.name==='Kopie browser').revision,2);
      const browserRemote=JSON.stringify([...docs.values()].find(d=>d.name==='Kopie browser'));
      await newForm('Kopie online',id);
      const savedSource=docs.get(id).payload;const beforeFailed=await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2'));
      const corrupt=structuredClone(savedSource);corrupt.state.tableName='kapot';docs.get(id).payload=corrupt;
      await dialog.locator('[data-create-form] button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('beschadigd'));
      assert.equal(saveCalls,3);assert.equal(await page.evaluate(()=>localStorage.getItem('3b-canonical-west-v2')),beforeFailed);
      docs.get(id).payload={...savedSource,appVersion:'v208-r999999'};delete docs.get(id).payload.integrity;
      await dialog.locator('[data-create-form] button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#personalAccount [data-status]').textContent.includes('nieuwste productieversie'));
      assert.equal(saveCalls,3);docs.get(id).payload=savedSource;
      docs.get(id).revision=2;
      const confirms=[];page.removeAllListeners('dialog');page.on('dialog',d=>{confirms.push(d.message());d.accept();});
      await finishNew('Kopie online');assert(confirms.some(t=>t.includes('nieuwste online revisie 2')));
      const onlineCopy=await page.evaluate(()=>window.__accountQa.payload());
      assert.deepEqual(onlineCopy.state.lklUserDrafts,savedSource.state.lklUserDrafts);
      assert.equal(Object.keys(onlineCopy.state.lklUserDrafts||{}).length,0,'online source used, not browser measurements');
      assert.equal(onlineCopy.state.personalTableOrigin.revision,2);
      assert.equal(onlineCopy.state.personalTableOrigin.tableId,id);
      assert.equal(docs.size,3);assert.equal(saveCalls,4);
      assert.equal(JSON.stringify([...docs.values()].find(d=>d.name==='Kopie browser')),browserRemote);
      assert.deepEqual(docs.get(id).payload,savedSource);
      const archive=await page.evaluate(()=>window.ThreeBVersionSafety.list());assert(archive.some(b=>b.payload.tableName==='Kopie browser'));
      assert.equal(await page.evaluate(()=>JSON.stringify(window.THREEB_KRUIN_VALUES)),source);
      assert.deepEqual(errors,[]);await page.close();console.log(width,'new from browser or latest online source; independent ids and revisions; source preserved; named backup; corrupt/future source blocked');
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
