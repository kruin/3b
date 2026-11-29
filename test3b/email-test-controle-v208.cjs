'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const server=http.createServer((req,res)=>{const file=path.join(__dirname,new URL(req.url,'http://local').pathname);fs.readFile(file,(e,b)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html');res.end(b);});});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),calls=[],errors=[];let mailFailure=false,storageFailure=false;
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://kxeifjlsvzhseddfhucd.supabase.co/**',async route=>{
      const r=route.request(),u=new URL(r.url());calls.push({path:u.pathname,method:r.method(),body:r.postData()});
      const reply=(body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
      if(u.pathname==='/auth/v1/otp'){assert.deepEqual(r.postDataJSON(),{email:'check@example.invalid',create_user:true});return mailFailure?reply({},500):reply({});}
      if(u.pathname==='/auth/v1/verify'){
        if(r.postDataJSON().token!=='654321')return reply({code:'otp_expired'},403);
        return reply({access_token:'qa-access',refresh_token:'qa-refresh',expires_in:3600,user:{id:'qa-user',email:'check@example.invalid'}});
      }
      if(u.pathname==='/rest/v1/waaier_tables'){assert.equal(r.method(),'GET');return storageFailure?reply({},403):reply([]);}
      if(u.pathname==='/auth/v1/logout')return reply({});
      throw Error('Unexpected network '+u.pathname);
    });
    const url='http://127.0.0.1:'+server.address().port+'/email-test.html?v=v208-r139#owner=kruin';
    await page.goto(url);await page.waitForFunction(()=>window.ThreeBAccount);assert.equal(calls.length,0,'no automatic email');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.screenshot({path:'/workspace/email-test-start-'+width+'.png'});
    await page.locator('#email').fill('check@example.invalid');mailFailure=true;await page.locator('#sendCode').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('SMTP-sleutel'));
    assert.equal(await page.locator('#codeForm').isVisible(),false);assert.equal(await page.locator('#sendCode').isEnabled(),true);
    mailFailure=false;await page.locator('#sendCode').click();await page.locator('#codeForm').waitFor({state:'visible'});assert.equal(await page.locator('#sendCode').isDisabled(),true);
    await page.locator('#code').fill('123456');await page.locator('#verifyCode').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('ongeldig'));
    assert.equal(await page.locator('#success').isVisible(),false);
    await page.locator('#code').fill('654321');await page.locator('#verifyCode').click();await page.locator('#success').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#storageStatus').textContent.includes('bereikbaar'));
    assert.equal(await page.locator('#code').inputValue(),'');assert(!await page.locator('#status').textContent().then(t=>t.includes('654321')));
    assert.equal(calls.filter(c=>c.path.startsWith('/rest/')&&c.method!=='GET').length,0,'no table writes');
    await page.screenshot({path:'/workspace/email-test-success-'+width+'.png'});
    await page.locator('#logout').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Afgemeld'));
    assert.equal(await page.evaluate(()=>Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)).filter(k=>k.startsWith('3b-account-session')).length),0);
    assert.deepEqual(errors,[]);console.log(width,'no initial requests; mail failure; OTP request; cooldown; incorrect/correct code; storage read only; clear code; logout; responsive.');await page.close();
  }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
