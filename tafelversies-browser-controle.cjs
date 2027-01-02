'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://local'),f=path.resolve(__dirname,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));if(!f.startsWith(__dirname+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,raw)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(raw)})});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({args:['--no-sandbox']});
 try{
  for(const width of [1280,390]){
   const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390});
   const page=await ctx.newPage(),docs=new Map(),versions=new Map(),calls=[],errors=[];
   const identity={id:'e4fe4c5a-119c-4ca3-945a-8ea385139146',email:'browser-test@example.invalid'};
   const project='https://kxeifjlsvzhseddfhucd.supabase.co';
   page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(req.url().startsWith(base))return route.continue();
    if(u.origin!==project)return route.abort();
    const reply=(value,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'},body:JSON.stringify(value)});
    if(req.method()==='OPTIONS')return reply({});
    const body=req.postDataJSON?.(),p=u.pathname;calls.push(p);
    if(p==='/auth/v1/otp'){assert.equal(body.email,identity.email);return reply({});}
    if(p==='/auth/v1/verify'){assert.equal(body.token,'123456');return reply({access_token:'fixture-access',refresh_token:'fixture-refresh',expires_in:3600,user:identity});}
    if(p==='/auth/v1/user')return reply(identity);
    assert.equal(req.headers().authorization,'Bearer fixture-access');
    if(p==='/rest/v1/rpc/save_waaier_table'){
      const id=body.p_id||'da1e3e4f-1567-4f70-94e2-cc1d89bed603',old=docs.get(id);
      if((old?.revision||0)!==body.p_expected_revision)return reply({code:'40001'},409);
      const doc={id,owner_id:identity.id,revision:(old?.revision||0)+1,name:body.p_payload.tableName,payload:body.p_payload,updated_at:new Date().toISOString()};
      docs.set(id,doc);versions.set(id+':'+doc.revision,{...doc,table_id:id,saved_at:doc.updated_at});return reply(doc);
    }
    if(p==='/rest/v1/waaier_tables'){
      const id=u.searchParams.get('id')?.slice(3);return reply(id?[docs.get(id)].filter(Boolean):[...docs.values()].map(({payload,...v})=>v));
    }
    if(p==='/rest/v1/waaier_table_versions'){
      const id=u.searchParams.get('table_id')?.slice(3),rev=u.searchParams.get('revision')?.slice(3);
      return reply(rev?[versions.get(id+':'+rev)].filter(Boolean):[...versions.values()].filter(v=>v.table_id===id).sort((a,b)=>b.revision-a.revision));
    }
    throw Error('Unexpected fixture route '+p);
   });
   await page.goto(base+'?entry=table&online=1#owner=user');
   const dialog=page.locator('#personalAccount');
   await dialog.waitFor({state:'visible'});
   await dialog.locator('[name=email]').fill(identity.email);await dialog.locator('[data-email-form] button').click();
   await dialog.locator('[name=code]').fill('123456');await dialog.locator('[data-code-form] button').click();
   await dialog.locator('[data-signed-in]').waitFor({state:'visible'});
   const name=dialog.locator('[data-table-name]'),save=dialog.locator('[data-save]');
   await name.fill('Proeftafel A');await save.click();
   await dialog.locator('[data-status]').filter({hasText:'versie 1'}).waitFor({state:'visible'});
   await name.fill('Proeftafel B');await save.click();
   await dialog.locator('[data-status]').filter({hasText:'versie 2'}).waitFor({state:'visible'});
   assert.equal(versions.size,2);
   // JSON history, compare, and restore the old version as a draft, not an online overwrite.
   const original=JSON.stringify([...versions.values()][0].payload);
   await dialog.locator('[data-refresh]').click();
   await dialog.getByRole('button',{name:'Versies',exact:true}).click();
   const rev1=dialog.locator('[data-revision="1"]');
   await rev1.getByRole('button',{name:'Vergelijk met actueel'}).click();
   await rev1.locator('[role=status]').filter({hasText:'Versie 1 ↔ 2'}).waitFor({state:'visible'});
   await Promise.all([page.waitForEvent('load'),rev1.getByRole('button',{name:'Open versie'}).click()]);
   assert.equal(versions.size,2,'Opening historical version does not write to cloud');
   await dialog.locator('[data-signed-in]').waitFor({state:'visible'});
   await dialog.locator('[data-table-name]').fill('Proeftafel hersteld');
   await dialog.locator('[data-save]').click();
   await dialog.locator('[data-status]').filter({hasText:'versie 3'}).waitFor({state:'visible'});
   assert.equal(versions.size,3);assert.equal(JSON.stringify([...versions.values()][0].payload),original);
   assert.deepEqual(errors,[]);assert.ok(calls.includes('/rest/v1/waaier_table_versions'));
   console.log(width+'px: fixture login, save 1/2, compare, restore, explicit save 3, immutability OK; no live requests.');
   await ctx.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
