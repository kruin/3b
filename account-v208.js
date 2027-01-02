/* Optional email-code login. Personal sealed JSON only; never Kruin's database. */
(() => {
  'use strict';
  const bytes = x => new TextEncoder().encode(JSON.stringify(x)).byteLength;
  const MAX_BYTES = 5 * 1024 * 1024;
  const config = () => window.THREEB_ACCOUNT_CONFIG || {};
  function createClient(settings, fixedStorage, transport = fetch.bind(window)) {
    const url = new URL(settings.url);
    if (url.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
        url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash ||
        !/^sb_publishable_[A-Za-z0-9_-]+$/.test(settings.publishableKey || '')) {
      throw Error('De publieke accountkoppeling is niet geldig.');
    }
    const testScope=settings.testScope===true;
    const tables=testScope?'waaier_test_tables':'waaier_tables', versions=testScope?'waaier_test_table_versions':'waaier_table_versions', saveRpc=testScope?'save_waaier_test_table':'save_waaier_table';
    const base=url.origin,suffix=base+':'+location.pathname.replace(/index\.html$/,''),key='3b-account-session-v2:'+suffix,
      oldKey='3b-account-session-v1:'+suffix,oldAlias='3b-account-session-v1:'+base+':'+location.pathname,marker='3b-account-storage-v2:'+suffix;
    const stores=fixedStorage?{tab:fixedStorage,device:fixedStorage}:(window.THREEB_ACCOUNT_STORAGE||{tab:sessionStorage,device:localStorage});
    let session=null,ready=false,mode='tab',refreshPromise=null,knownId=null;
    const parse=raw=>{try{const x=JSON.parse(raw);return x?.access_token&&x?.refresh_token&&x?.user?.id?x:null;}catch(_){return null;}};
    function stored(){
      const tab=parse(stores.tab.getItem(key));if(tab)return {value:tab,mode:'tab'};
      if(!fixedStorage){const device=parse(stores.device.getItem(key));if(device)return {value:device,mode:'device'};}
      return null;
    }
    function adopt(){const found=stored();session=found?.value||null;mode=found?.mode||'tab';knownId=session?.user.id||null;ready=false;}
    // Older tab sessions remain tab-only until U explicitly chooses to remember them.
    if(!stored()&&(fixedStorage||!stores.device.getItem(marker))){
      const legacy=fixedStorage||sessionStorage;
      const old=parse(stores.tab.getItem(oldAlias))||parse(stores.tab.getItem(oldKey))||parse(legacy.getItem(oldAlias))||parse(legacy.getItem(oldKey));
      if(old){old.rememberChoicePending=true;stores.tab.setItem(key,JSON.stringify(old));stores.tab.removeItem(oldKey);stores.tab.removeItem(oldAlias);legacy.removeItem(oldKey);legacy.removeItem(oldAlias);}
    }
    adopt();
    function changed(){const e=Error('De aanmelding is in een ander tabblad gewijzigd. Open Mijn tafels opnieuw.');e.accountChanged=true;return e;}
    function sync(){
      const found=stored();
      if(knownId&&(!found||found.value.user.id!==knownId)){
        session=null;ready=false;knownId=null;throw changed();
      }
      if(!found){session=null;ready=false;throw Error('Meld je eerst aan.');}
      if(!session||session.access_token!==found.value.access_token)ready=false;
      session=found.value;mode=found.mode;knownId=session.user.id;
    }
    function clear(){
      const current=stored();
      if(!current||session&&(current.value.refresh_token===session.refresh_token||current.value.access_token===session.access_token)){
        stores.tab.removeItem(key);stores.tab.removeItem(oldKey);knownId=null;
        if(!fixedStorage){stores.device.removeItem(key);try{stores.device.setItem(marker,'1');}catch(error){if(!window.ThreeBStoragePressure?.isQuota(error))throw error;}}
      }
      session=null;ready=false;
    }
    function remember(s,selectedMode=mode,keepChoice=false){
      if(!s?.access_token||!s?.refresh_token||!s?.user?.id)throw Error('Aanmelding niet bevestigd.');
      const saved={access_token:s.access_token,refresh_token:s.refresh_token,
        expires_at:s.expires_at||Math.floor(Date.now()/1000)+Number(s.expires_in||3600),
        user:{id:s.user.id,email:s.user.email}};
      if(keepChoice)saved.rememberChoicePending=true;
      let nextMode=fixedStorage?'tab':selectedMode;
      try{stores[nextMode].setItem(key,JSON.stringify(saved));}catch(error){if(nextMode!=='device'||!window.ThreeBStoragePressure?.isQuota(error))throw error;nextMode='tab';saved.rememberChoicePending=true;stores.tab.setItem(key,JSON.stringify(saved));}
      if(!fixedStorage)stores[nextMode==='device'?'tab':'device'].removeItem(key);
      stores.tab.removeItem(oldKey);if(!fixedStorage)try{stores.device.setItem(marker,'1');}catch(error){if(!window.ThreeBStoragePressure?.isQuota(error))throw error;}session=saved;mode=nextMode;knownId=saved.user.id;ready=true;
    }
    async function request(path, {method = 'GET', body, token} = {}) {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 20000);
      let response;
      try {
        response = await transport(base + path, {method,headers:{apikey:settings.publishableKey,
          ...(body !== undefined ? {'Content-Type':'application/json'} : {}),
          ...(token ? {Authorization:'Bearer ' + token} : {})},
          ...(body !== undefined ? {body:JSON.stringify(body)} : {}),signal:controller.signal,
          credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      } catch (_) { throw Error('Geen verbinding met online opslag. Je lokale tafel blijft behouden.'); }
      finally { clearTimeout(timer); }
      const text = await response.text();let data;
      try { data = text ? JSON.parse(text) : null; } catch (_) { throw Error('Onleesbaar antwoord van online opslag.'); }
      if (!response.ok) {
        const conflict = data?.code === '40001';
        const error = Error(conflict ? 'Deze tafel is online bijgewerkt. Open de online tafel of bewaar je werkkopie als een nieuwe tafel.' :
          response.status === 429 ? 'Te veel aanmeldpogingen. Wacht even en probeer opnieuw.' :
          /email_address_not_authorized/.test(data?.code || '') ? 'E-mailverzending is nog niet ingericht voor dit adres.' :
          /otp_expired|otp_disabled/.test(data?.code || '') ? 'De code is ongeldig of verlopen. Vraag een nieuwe code aan.' :
          response.status === 401 || response.status === 403 ? 'Geen toegang. Meld je opnieuw aan; je lokale tafel blijft behouden.' :
          'Online actie mislukt. Controleer de projectinrichting; je lokale tafel blijft behouden.');
        error.conflict = conflict;error.status = response.status;error.authCode=data?.code||data?.error_code||'';throw error;
      }
      return data;
    }
    async function identity(){
      if(refreshPromise)return refreshPromise;
      const check=async()=>{
        sync();
        try{
          if(!Number.isFinite(Number(session.expires_at))||Number(session.expires_at)<Date.now()/1000+60){
            const expectedUser=session.user.id;
            const renewed=await request('/auth/v1/token?grant_type=refresh_token',
              {method:'POST',body:{refresh_token:session.refresh_token}});
            // Logout/account changes while renewal was in flight must never resurrect a session.
            const latest=stored();
            if(!latest||latest.value.user.id!==expectedUser){session=null;ready=false;knownId=null;throw changed();}
            if(renewed?.user?.id!==expectedUser)throw Error('Aanmelding niet bevestigd.');
            remember(renewed,latest.mode,latest.value.rememberChoicePending===true);
          }
          if(!ready){
            const expectedUser=session.user.id,token=session.access_token;
            const user=await request('/auth/v1/user',{token});
            const latest=stored();
            if(!latest||latest.value.user.id!==expectedUser){session=null;ready=false;knownId=null;throw changed();}
            if(!user?.id||user.id!==expectedUser)throw Error('Aanmelding niet bevestigd.');
            session.user={id:user.id,email:user.email};ready=true;
          }
          return {...session.user};
        }catch(error){if(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','user_not_found','user_banned'].includes(error.authCode))clear();throw error;}
      };
      const locks=window.navigator?.locks;
      refreshPromise=(locks?locks.request('3b-account-refresh:'+suffix,check):check()).finally(()=>{refreshPromise=null;});
      return refreshPromise;
    }
    async function db(path, options = {}) {
      const user=await identity(),space=window.ThreeBUserSpace;
      if(space?.invalid||space?.id&&space.id!==user.id)throw Error('Deze persoonlijke ingang hoort bij een ander account. Meld je aan met het juiste e-mailadres.');
      try { return await request('/rest/v1/' + path, {...options,token:session.access_token}); }
      catch (error) { if (error.status === 401) ready=false;throw error; }
    }
    return {
      async sendCode(email) { await request('/auth/v1/otp', {method:'POST',body:{email,create_user:!testScope}}); },
      async verifyCode(email,token,options={}){remember(await request('/auth/v1/verify',
        {method:'POST',body:{email,token,type:'email'}}),options.remember===false?'tab':'device');return {...session.user};},
      isPersistent:()=>!fixedStorage&&mode==='device'&&!!session,
      async persist(){await identity();remember(session,'device');return mode==='device';},
      async keepTab(){await identity();remember(session,'tab');},
      needsRememberChoice:()=>!!session?.rememberChoicePending,
      identity,
      async logout() {
        if(session)sync();const token=session?.access_token;clear();
        if (token) await request('/auth/v1/logout?scope=local', {method:'POST',token});
      },
      hasSession: () => !!stored(),
      proposalInbox:()=>db('rpc/waaier_proposal_inbox',{method:'POST',body:{}}),
      proposalRead:id=>db('rpc/read_waaier_proposal',{method:'POST',body:{p_id:id}}),
      proposalSubmit:p=>db('rpc/submit_waaier_proposal',{method:'POST',body:p}),
      proposalReview:p=>db('rpc/review_waaier_proposal',{method:'POST',body:p}),
      list: () => db(tables+'?select=id,name,revision,updated_at&order=updated_at.desc'),
      async read(id) {
        const rows = await db(tables+'?select=*&id=eq.' + encodeURIComponent(id));
        if (rows?.length !== 1) throw Error('Deze tafel is niet beschikbaar voor jouw account.');
        return rows[0];
      },
      history: (id,offset=0) => db(versions+'?select=revision,name,saved_at&table_id=eq.'+encodeURIComponent(id)+'&order=revision.desc&limit=25&offset='+encodeURIComponent(offset)),
      async version(id, revision) {
        const rows = await db(versions+'?select=*&table_id=eq.' + encodeURIComponent(id) + '&revision=eq.' + encodeURIComponent(revision));
        if (rows?.length !== 1) throw Error('Deze reservekopie is niet beschikbaar.');
        return rows[0];
      },
      async save(id, revision, payload) {
        if (bytes(payload) > MAX_BYTES) throw Error('Tafelbestand is groter dan 5 MB. Download het als JSON.');
        return db('rpc/'+saveRpc, {method:'POST',body:{p_id:id,p_expected_revision:revision,p_payload:payload}});
      }
    };
  }
  function install(adapter) {
    if (window.THREEB_DESKTOP_MOBILE_PREVIEW || window.THREEB_DEMO) return;
    const owner = new URLSearchParams(location.hash.slice(1)).get('owner') === 'kruin';
    // Test belongs to Kruin. Public personal accounts are offered only on production.
    if (owner || Boolean(window.THREEB_TEST_ENVIRONMENT)!==(config().testScope===true) || !config().enabled) return;
    const host = document.querySelector('.table-file-tools');if (!host) return;
    let client;
    try { client = createClient(config()); } catch (_) { return; }
    const entry = document.createElement('button');entry.id = 'openPersonalAccount';
    entry.type = 'button';entry.textContent = 'Mijn tafels · online';host.append(entry);
    const onlineUrl=new URL(window.ThreeBUserSpace?.base||'./',location.href);onlineUrl.searchParams.set('entry','table');onlineUrl.searchParams.set('online','1');if(window.ThreeBUserSpace?.id)onlineUrl.searchParams.set('ruimte',window.ThreeBUserSpace.id);onlineUrl.hash='owner=user';
    const dialog = document.createElement('dialog');dialog.id = 'personalAccount';
    dialog.setAttribute('aria-labelledby','personalAccountTitle');
    dialog.innerHTML = '<header><h2 id="personalAccountTitle">Mijn tafels · online</h2><button type="button" data-close aria-label="Sluiten">×</button></header>' +
      '<section data-save-help><p data-online-location>Je tafelbestand (JSON) staat na online bewaren privé bij je account in De Waaier.</p><p><a data-online-link>Mijn online tafels · vaste link</a> <button type="button" data-copy-online-link>Kopieer link</button></p><p><strong>Aanmelden bewaart je metingen niet automatisch.</strong> Kies <strong>Bewaar online</strong> en wacht op <strong>Online bewaard</strong>.</p><a data-saving-document href="doc/bewaren.html?v=v208-r209" target="_blank" rel="noopener">Waar staan mijn gegevens? · bewaren en terugvinden</a></section><p data-save-state role="status"></p>' +
      '<div data-login><p>Meld je aan met een code uit je e-mail. Scan je de QR met je telefoon? Open de cursus in de browser die je daar normaal gebruikt.</p>' +
      '<button type="button" data-space-switch hidden>Afmelden en ander account gebruiken</button><form data-email-form><label>E-mailadres<input name="email" type="email" autocomplete="email" maxlength="254" required></label>' +
      '<label class="account-shared"><input data-shared type="checkbox"> Dit is een gedeeld apparaat</label><small>Op je eigen apparaat onthoudt deze browser je aanmelding. Vink dit aan om alleen in dit tabblad aangemeld te blijven.</small>' +
      '<button type="submit">Stuur aanmeldcode</button></form>' +
      '<form data-code-form hidden><label>Code uit je e-mail<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10" required></label><button type="submit">Aanmelden</button></form>' +
      '<details><summary>Over bewaren</summary><p>De demo werkt zonder aanmelding. Voor de cursus meld je je aan. Kruin beheert de dienst; andere U zien alleen hun eigen tafels. Geen nieuwsbrief.</p><button type="button" data-download>Download JSON</button><button type="button" data-import>Open JSON</button></details></div>' +
      '<div data-signed-in hidden><p data-identity></p><section data-space-entry hidden><a data-space-link>Mijn persoonlijke ingang openen</a><button type="button" data-space-qr>QR · mijn ingang</button><p data-space-description></p></section><div data-remember-choice hidden><p>Je aanmelding geldt nu alleen voor dit tabblad.</p><button type="button" data-migrate-remember>Blijf aangemeld op dit apparaat</button><button type="button" data-keep-tab>Alleen dit tabblad</button></div><div data-home>' +
      '<button type="button" data-last><span>Verder met laatste tafel</span><strong data-last-name>Nog geen online tafel</strong></button>' +
      '<div class="account-choices"><button type="button" data-refresh>Tafel kiezen</button><button type="button" data-create>Nieuwe tafel</button></div>' +
      '<div data-tables hidden></div><section data-versions hidden></section><section data-current><h3>Nu op tafel</h3><p data-binding></p>' +
      '<button type="button" data-resume-work>Verder met mijn spoor</button><label>Tafelnaam<input data-table-name maxlength="120" required></label><button type="button" data-save>Bewaar online · nieuwe versie</button></section></div>' +
      '<form data-create-form hidden><h3>Nieuwe tafel</h3><label>Naam<input data-new-name maxlength="120" required></label>' +
      '<label>Begin met<select data-new-source><option value="kruin">Kruins tafel</option><option value="browser">Huidige tafel · browserkopie</option></select></label>' +
      '<label data-new-size-label>Grootte<select data-new-size><option value="klein">Klein</option><option value="groot">Groot</option></select></label>' +
      '<p data-new-source-note>Kruin-basis, zonder eigen metingen.</p><p>De nieuwe tafel vervangt je huidige werkkopie. Download eerst JSON als je die apart wilt bewaren.</p><button type="submit">Maak nieuwe tafel</button><button type="button" data-create-cancel>Terug</button></form>' +
      '<details data-more><summary>Extra · JSON en account</summary><button type="button" data-new>Bewaar huidige tafel als nieuwe kopie</button><button type="button" data-persist hidden>Blijf aangemeld op dit apparaat</button>' +
      '<button type="button" data-logout>Afmelden</button><button type="button" data-download>Download JSON</button><button type="button" data-import>Open JSON</button>' +
      '<p>Afmelden wist je browsertafel niet. Download je tafel als JSON als je ook een eigen bestand wilt.</p></details></div>' +
      '<p role="status" aria-live="polite" data-status></p><button type="button" data-course-retry hidden>Probeer cursus opnieuw</button>';
    const style = document.createElement('style');style.textContent = '#personalAccount{box-sizing:border-box;width:min(600px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;background:#faf8ef;color:#173b30;border:2px solid #176f4f;border-radius:12px;padding:16px;font:16px system-ui}#personalAccount::backdrop{background:#0008}#personalAccount header{display:flex;justify-content:space-between;align-items:center}#personalAccount h2{font-size:22px}#personalAccount label{display:grid;gap:4px;margin:12px 0}#personalAccount input{box-sizing:border-box;max-width:100%;min-height:44px;font:inherit}#personalAccount button{min-height:44px;font:inherit;margin:4px;padding:8px 12px}#personalAccount section{border-top:1px solid #aab;padding:10px 0}#personalAccount [data-status]{overflow-wrap:anywhere}#personalAccount [hidden]{display:none!important}';
    style.textContent+='#personalAccount .account-shared{display:flex;align-items:center;gap:8px;min-height:44px}#personalAccount .account-shared input{width:22px;min-height:22px;height:22px}#personalAccount [data-last]{display:grid;text-align:left;width:100%;background:#176f4f;color:white}#personalAccount [data-last] strong{font-size:20px;overflow-wrap:anywhere;min-width:0}#personalAccount [data-binding],#personalAccount [data-tables] p{overflow-wrap:anywhere}#personalAccount select{font:inherit;min-height:44px;max-width:100%;width:100%;min-width:0;box-sizing:border-box}#personalAccount [data-identity]{font-size:14px;overflow-wrap:anywhere}#personalAccount h3{font-size:18px;margin:8px 0}#personalAccount .account-choices{display:flex;gap:4px;flex-wrap:wrap}';
    style.textContent+='#personalAccount [data-save-help]{padding:8px 12px;background:#e4eee6;border:0;border-radius:8px}#personalAccount [data-save-help] p{margin:4px 0}#personalAccount [data-save-help] a{display:inline-flex;align-items:center;min-height:44px;color:#176f4f}#personalAccount [data-save-state]{font-size:15px;border-left:3px solid #a87a22;padding:8px 10px;background:#fff3d4}';
    document.head.append(style);document.body.append(dialog);
    const dockStyle=document.createElement('style');dockStyle.textContent='#ownTableDock{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:2300;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100vw - 24px)}#ownTableDock>#openSpoorEditorMain{position:static;flex-shrink:0;margin:0}#openPersonalAccountMain{min-height:48px;box-sizing:border-box;display:inline-flex;align-items:center;text-decoration:none;padding:10px 14px;border:1px solid #faf8ef;border-radius:8px;background:#faf8ef;color:#173b30;font:700 16px system-ui;box-shadow:0 2px 8px #0003}body:has(dialog[open])>#ownTableDock{display:none!important}#personalAccount summary{min-height:44px;display:flex;align-items:center;cursor:pointer}#personalAccount [data-more]{margin-top:12px}#personalAccount [data-tables]:empty{display:none}[data-personal-account-entry]{min-height:44px;white-space:nowrap}';document.head.append(dockStyle);
    const $ = s => dialog.querySelector(s), status = text => $('[data-status]').textContent = text;
    $('[data-online-link]').href=onlineUrl.href;
    $('[data-copy-online-link]').onclick=async()=>{try{await navigator.clipboard.writeText(onlineUrl.href);status('Link naar je online tafels gekopieerd.');}catch(_){status('Vaste link: '+onlineUrl.href);}};
    const suffix=config().url+':'+location.pathname.replace(/index\.html$/,''),bindingKey='3b-account-document-v1:'+suffix;
    const savingHelp=dialog.querySelector('[data-saving-document]');if(window.ThreeBUserSpace?.id){const u=new URL(savingHelp.href);u.searchParams.set('ruimte',window.ThreeBUserSpace.id);savingHelp.href=u.href;}
    let binding=null,userId=null,email='',savedHere=false,busy=false,cooldownUntil=0,cooldownTimer,ownedRows=[],coursePending=null;
    function continueCourse(){if(!coursePending)return false;const next=coursePending;coursePending=null;dialog.close();dialog.dataset.purpose='tables';$('#personalAccountTitle').textContent='Mijn tafels · online';try{next();$('[data-course-retry]').hidden=true;}catch(error){coursePending=next;dialog.dataset.purpose='course';$('#personalAccountTitle').textContent='Cursus starten';$('[data-course-retry]').hidden=false;if(!dialog.open)dialog.showModal();throw error;}return true;}
    window.ThreeBCourseAccess={allowed:()=>Boolean(userId&&client.hasSession()),request(next){coursePending=next;entry.click();},cancel(){coursePending=null;}};
    const prefStore=()=>client.isPersistent()?localStorage:sessionStorage;
    const prefKey=kind=>'3b-account-'+kind+'-v2:'+suffix+':'+userId;
    const readPref=kind=>{try{return JSON.parse(prefStore().getItem(prefKey(kind)));}catch(_){return null;}};
    const localIdentity=()=>adapter.localId?.()||null;
    const rememberWorking=()=>{
      if(!binding||!userId||binding.pendingRestore)return;
      const record={...binding,userId,localTableId:localIdentity(),pendingRestore:false};
      const encoded=JSON.stringify(record);if(sessionStorage.getItem(bindingKey)!==encoded)sessionStorage.setItem(bindingKey,encoded);if(prefStore().getItem(prefKey('working'))!==encoded)prefStore().setItem(prefKey('working'),encoded);
    };
    const rememberLast=doc=>{if(userId)prefStore().setItem(prefKey('last'),JSON.stringify({id:doc.id,name:doc.name}));};
    const unbind=()=>{binding=null;savedHere=false;renderSaveState();sessionStorage.removeItem(bindingKey);if(userId)prefStore().removeItem(prefKey('working'));};
    const bind=(doc,pendingRestore=false)=>{
      binding={...doc,userId,pendingRestore};sessionStorage.setItem(bindingKey,JSON.stringify({...binding,pendingRestore}));
      rememberLast(doc);if(!pendingRestore)rememberWorking();showBinding();showLast();
    };
    window.addEventListener('threeb-personal-table-replaced',unbind);
    window.addEventListener('threeb-local-table-saved',()=>{rememberWorking();savedHere=false;renderSaveState();});
    for(const event of ['online','offline','threeb-storage-pressure'])window.addEventListener(event,renderSaveState);
    const unchanged = () => {
      if (window.hasThreeBSpoorChanges?.()) throw Error('Bewaar of sluit eerst de wijzigingen in Mijn spoor.');
    };
    function mountEntries(){
      let dock=document.getElementById('ownTableDock');
      if(!dock){dock=document.createElement('div');dock.id='ownTableDock';document.body.append(dock);}
      const editor=document.getElementById('openSpoorEditorMain');if(editor&&editor.parentNode!==dock)dock.prepend(editor);
      if(!document.getElementById('openPersonalAccountMain')){const b=document.createElement('a');b.id='openPersonalAccountMain';b.href=onlineUrl.href;b.textContent='Mijn tafels · online';b.setAttribute('aria-controls','personalAccount');b.setAttribute('aria-haspopup','dialog');b.onclick=event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();entry.click();};dock.append(b);}
      const header=document.querySelector('#spoorScreen>header');
      if(header&&!header.querySelector('[data-personal-account-entry]')){const b=document.createElement('button');b.type='button';b.dataset.personalAccountEntry='';b.textContent='Mijn tafels · online';b.setAttribute('aria-controls','personalAccount');b.onclick=()=>entry.click();header.insertBefore(b,header.lastElementChild);}
      return !!editor&&!!header;
    }
    function showUser(user){
      if((user?.id||null)!==userId)savedHere=false;
      const space=window.ThreeBUserSpace;
      if(user&&(space?.invalid||space?.id&&space.id!==user.id)){showUser(null);throw Error('Deze persoonlijke ingang hoort bij een ander account. Meld je aan met het juiste e-mailadres.');}
      if(user&&(space?.portal||space?.id&&window.THREEB_PRODUCTION_STORAGE?.spaceLocked)){const next=space.root(user.id);if(next===location.href)location.reload();else location.replace(next);return false;}
      const personalUrl=user?space?.url(user.id):null;$('[data-space-entry]').hidden=!personalUrl;
      if(personalUrl){$('[data-space-link]').href=personalUrl;$('[data-space-description]').textContent=space.id?'Eigen browserkopie, lesvoortgang en online tafels.':'Deze ingang heeft een afzonderlijke browserkopie. Je bestaande browsertafel blijft hier behouden; online tafels kun je daar zelf openen.';}
      $('[data-space-switch]').hidden=!space?.id||!client.hasSession();
      $('[data-login]').hidden=!!user;$('[data-signed-in]').hidden=!user;
      $('[data-identity]').textContent=user?'Aangemeld: '+user.email:'';
      $('[data-online-location]').textContent=user?'Online bij De Waaier · privé onder '+user.email+'. Hier staan je online bewaarde tafelbestanden (JSON).':'Online bij De Waaier · privé bij je account. Meld je aan om je online tafels te openen.';
      userId=user?.id||null;ownedRows=[];$('[data-tables]').replaceChildren();$('[data-tables]').hidden=true;$('[data-versions]').replaceChildren();$('[data-versions]').hidden=true;
      $('[data-home]').hidden=false;$('[data-create-form]').hidden=true;$('[data-more]').open=false;
      if(!user)binding=null;
      else{
        let tab=null;try{tab=JSON.parse(sessionStorage.getItem(bindingKey));}catch(_){}
        const disk=readPref('working'),current=localIdentity();
        binding=tab?.userId===userId&&(tab.pendingRestore||!tab.localTableId||tab.localTableId===current)?tab:
          disk?.userId===userId&&disk.localTableId===current?disk:null;
        if(binding){binding.pendingRestore=false;rememberWorking();}
      }
      $('[data-persist]').hidden=!user||client.isPersistent();$('[data-remember-choice]').hidden=!user||!client.needsRememberChoice();showBinding();showLast();return true;
    }
    function renderSaveState(){const el=$('[data-save-state]');if(!el)return;el.textContent=savedHere&&binding?'Online bewaard · '+binding.name+' · versie '+binding.revision+'. Bewaar opnieuw na wijzigingen.':navigator.onLine===false?'Offline. Bewaar nieuwe metingen als JSON. Online bewaren kan weer met verbinding; wijzigingen worden niet automatisch verzonden.':window.ThreeBStoragePressure?.active?'Browseropslag vol. Bewaar je tafel online of download JSON vóór je dit tabblad sluit.':'Je werkt op dit apparaat. Kies Bewaar online voor een eigen online kopie; opnieuw na wijzigingen.';}
    function showBinding(){
      renderSaveState();
      $('[data-binding]').textContent=binding?binding.name:
        'Deze browsertafel is nog niet online gekoppeld.';
    }
    function lastRow(){const last=readPref('last');return ownedRows.find(r=>r.id===last?.id)||ownedRows.find(r=>r.id===binding?.id)||ownedRows[0]||null;}
    function showLast(){
      const row=userId?lastRow():null;$('[data-last]').hidden=!row;$('[data-last-name]').textContent=row?.name||'Nog geen online tafel';
      $('[data-last]').disabled=busy||!row;
    }
    async function run(action) {
      if (busy) return;busy = true;
      dialog.querySelectorAll('button').forEach(b => b.disabled = true);
      try { await action(); }
      catch(error){status(error.message);if(error.accountChanged||!client.hasSession()){showUser(null);if(window.ThreeBUserSpace?.id&&!window.THREEB_PRODUCTION_STORAGE?.spaceLocked)location.reload();}}
      finally { busy = false;dialog.querySelectorAll('button').forEach(b => b.disabled = false);
        $('[data-email-form] button').disabled=Date.now()<cooldownUntil;showLast();}
    }
    async function decode(payload) {
      if (bytes(payload) > MAX_BYTES) throw Error('Tafelbestand is te groot.');
      return window.ThreeBFiles.decode(new TextEncoder().encode(JSON.stringify(payload)).buffer,'online.json');
    }
    async function save(asNew) {
      unchanged();if(navigator.onLine===false)throw Error('Je bent offline. Download tijdelijk een JSON-bestand. Kies zelf Bewaar online zodra je weer verbinding hebt.');const local = adapter.payload(), name = $('[data-table-name]').value.trim();
      if (!name) throw Error('Geef deze tafel eerst een naam.');
      local.tableName = name;const payload = JSON.parse(await window.ThreeBFiles.encode(local,'json'));
      const target = asNew ? null : binding;
      if (target) {
        const remote = await client.read(target.id);
        if (remote.revision !== target.revision) throw Error('Deze tafel is online bijgewerkt. Open de online tafel of bewaar je werkkopie als een nieuwe tafel.');
        const old = await decode(remote.payload);
        const check = window.ThreeBVersionSafety.assess(payload,old);
        if (check.warnings.length&&!confirm(['Online tafel bijwerken: '+target.name,...check.warnings,'Doorgaan?'].join('\n'))) return;
      }
      unchanged();
      const result = await client.save(target?.id || null,target?.revision || 0,payload);
      bind({id:result.id,revision:result.revision,name:result.name});
      window.ThreeBWorkingCopy?.markOnline(payload.state?.fileVersionData?.signature);savedHere=true;renderSaveState();
      const savedMessage='Online bewaard · '+result.name+' · versie '+result.revision+'.';
      status(savedMessage);try{await list();}catch(_){status(savedMessage+' De lijst kon nog niet worden vernieuwd.');}
    }
    async function openTable(row){
      unchanged();const doc=await client.read(row.id),payload=await decode(doc.payload);
      await adapter.restore(payload,'online '+doc.name,()=>{
        bind({id:doc.id,revision:doc.revision,name:doc.name},true);
      });
    }
    async function list(){
      ownedRows=await client.list();$('[data-versions]').hidden=true;$('[data-versions]').replaceChildren();const target=$('[data-tables]');target.replaceChildren();showLast();
      if(!ownedRows.length)target.textContent='Nog geen online tafels. Kies Nieuwe tafel of bewaar de huidige.';
      for(const row of ownedRows){
        const section=document.createElement('section'),text=document.createElement('p');
        section.dataset.tableId=row.id;
        text.textContent=row.name+' · versie '+row.revision+' · '+new Date(row.updated_at).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})+' (NL)';section.append(text);
        const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>run(action);section.append(b);};
        button('Open deze tafel',()=>openTable(row));
        button('Versies',()=>showVersions(row));
        target.append(section);
      }
    }
    // Historical snapshots are immutable. Restore opens an older snapshot as a browser
    // draft linked to the latest revision; an explicit save always appends a revision.
    function countChanges(a,b){
      if(a===b)return 0;
      if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
        return [...new Set([...Object.keys(a),...Object.keys(b)])].reduce((n,k)=>n+countChanges(a[k],b[k]),0);
      }
      return 1;
    }
    async function compareVersion(row,v,box){
      const current=await client.read(row.id), prior=await client.version(row.id,v.revision);
      const [a,b]=await Promise.all([decode(prior.payload),decode(current.payload)]);
      const topics=['data','variantData','departurePositions','strokeLengthsCm','bandOverrides','klkRecords','measurementTableSelection'];
      const changes=topics.reduce((n,key)=>n+countChanges(a.state[key],b.state[key]),0);
      const check=window.ThreeBVersionSafety.assess(a,b);
      box.textContent='Versie '+v.revision+' ↔ '+current.revision+': '+changes+' afwijkende meet-/configuratievelden. '+(a.basis.id===b.basis.id?'Dezelfde meetbasis.':'Andere meetbasis.')+(check.warnings.length?' '+check.warnings.join(' '):'');
    }
    async function restoreVersion(row,v){
      unchanged();
      const latest=await client.read(row.id), prior=await client.version(row.id,v.revision);
      if(prior.table_id!==row.id||Number(prior.revision)!==Number(v.revision))throw Error('Versie niet beschikbaar.');
      const payload=await decode(prior.payload);
      const check=window.ThreeBVersionSafety.assess(payload,adapter.payload());
      if(!confirm(['Open versie '+v.revision+' van '+row.name+' als werkkopie?', 'De huidige browsertafel krijgt eerst een reservekopie. Online versie '+latest.revision+' blijft behouden. Bewaar online maakt een nieuwe versie.',...check.warnings,'Doorgaan?'].join('\n')))return;
      unchanged();
      await adapter.restore(payload,'online versie '+v.revision+' van '+row.name,()=>bind({id:latest.id,revision:latest.revision,name:latest.name},true),{confirmed:true});
    }
    async function showVersions(row,offset=0){
      const current=await client.read(row.id), rows=await client.history(row.id,offset), target=$('[data-versions]');
      target.replaceChildren();target.hidden=false;
      const h=document.createElement('h3');h.textContent='Versies · '+current.name;target.append(h);
      const note=document.createElement('p');note.textContent='Oudere versies blijven online behouden. Open een versie als werkkopie; Bewaar online voegt een nieuwe versie toe.';target.append(note);
      const button=(parent,label,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>run(action);parent.append(b);return b;};
      button(target,'Terug naar tafels',async()=>{target.hidden=true;target.replaceChildren();});
      if(!rows.length){const p=document.createElement('p');p.textContent='Geen versies beschikbaar.';target.append(p);}
      for(const v of rows){
        const line=document.createElement('section'),label=document.createElement('p'),result=document.createElement('p');
        line.dataset.revision=String(v.revision);label.textContent='Versie '+v.revision+' · '+v.name+' · '+new Date(v.saved_at).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})+(Number(v.revision)===Number(current.revision)?' · Actueel':'');line.append(label);
        button(line,'Open versie',()=>restoreVersion(current,v));
        if(Number(v.revision)!==Number(current.revision))button(line,'Vergelijk met actueel',()=>compareVersion(current,v,result));
        result.setAttribute('role','status');line.append(result);target.append(line);
      }
      if(offset>0)button(target,'Nieuwere versies',()=>showVersions(row,Math.max(0,offset-25)));
      if(rows.length===25)button(target,'Oudere versies',()=>showVersions(row,offset+25));
    }
    async function createTable(){
      unchanged();const name=$('[data-new-name]').value.trim(),table=$('[data-new-size]').value;
      if(!name)throw Error('Geef de nieuwe tafel een naam.');
      if(ownedRows.some(row=>row.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw Error('Die tafelnaam bestaat al. Kies een andere naam of open de bestaande tafel via Tafel kiezen.');
      const source=$('[data-new-source]').value;
      let draft,description='de Kruin-basis',warnings=[];
      if(source==='kruin')draft=adapter.template(name,table);
      else{
        let original,origin;
        if(source==='browser'){
          original=await window.ThreeBVersionSafety.seal(adapter.payload());description='je huidige browsertafel';
          origin={kind:'browser',name:original.tableName||'Naamloze tafel',dataRevision:original.state.fileVersionData?.dataRevision};
        }else{
          const selected=ownedRows.find(row=>row.id===source);if(!selected)throw Error('Kies een eigen tafel als beginpunt.');
          const doc=await client.read(selected.id);original=await decode(doc.payload);
          description=doc.name;
          origin={kind:'online',tableId:doc.id,name:doc.name,revision:doc.revision,dataRevision:original.dataRevision||original.state.fileVersionData?.dataRevision};
          if(doc.revision!==selected.revision)warnings.push('De brontafel is bijgewerkt. De huidige online tafel wordt gekopieerd.');
        }
        warnings.push(...window.ThreeBVersionSafety.assess(original,adapter.payload()).warnings);
        draft=JSON.parse(JSON.stringify(original));const now=new Date().toISOString();
        draft.tableName=name;draft.state.tableName=name;delete draft.state.localTableId;delete draft.state.spoorWorkProgress;
        draft.state.history={undo:[],redo:[]};
        draft.state.fileVersionData={...draft.state.fileVersionData,dataRevision:crypto.randomUUID(),modifiedAt:now};
        draft.state.personalTableOrigin={...origin,copiedAt:now};
        draft.provenance={...draft.provenance,forkedFrom:draft.state.personalTableOrigin};
        delete draft.integrity;delete draft.dataRevision;
      }
      if(!confirm(['Nieuwe tafel '+name+' beginnen met '+description+'?',...warnings,'De brontafel blijft behouden. Je huidige werkkopie wordt vervangen.'].join('\n')))return;
      unchanged();const payload=JSON.parse(await window.ThreeBFiles.encode(draft,'json'));
      const doc=await client.save(null,0,payload);
      try{
        await adapter.restore(payload,'nieuwe tafel '+doc.name,()=>bind({id:doc.id,revision:doc.revision,name:doc.name},true),{confirmed:true});
      }catch(error){await list();$('[data-tables]').hidden=false;throw Error('Nieuwe online tafel gemaakt, maar de browsertafel is behouden: '+error.message);}
    }
    $('[data-email-form]').onsubmit = event => {
      event.preventDefault();if(Date.now()<cooldownUntil)return;
      run(async()=>{email=$('[name=email]').value.trim().toLowerCase();await client.sendCode(email);
        cooldownUntil=Date.now()+60000;clearTimeout(cooldownTimer);cooldownTimer=setTimeout(()=>{if(!busy)$('[data-email-form] button').disabled=false;},60000);
        $('[data-code-form]').hidden=false;status('Code aangevraagd. Kijk in je e-mail, ook bij ongewenste mail.');$('[name=code]').focus();});
    };
    $('[data-code-form]').onsubmit=event=>{event.preventDefault();run(async()=>{
      const user=await client.verifyCode(email,$('[name=code]').value.trim(),{remember:!$('[data-shared]').checked});$('[name=code]').value='';if(!showUser(user))return;
      if(continueCourse())return;status(client.isPersistent()?'Aangemeld. Deze browser onthoudt je aanmelding.':'Aangemeld voor dit tabblad.');await list();
    });};
    const workLabel=()=>{const klk=window.ThreeBKLKCase?.context?.();if(klk){$('[data-resume-work]').textContent='Verder met KLK · '+klk.track+' · '+klk.label;return;}const c=window.ThreeBEditorTask?.context();$('[data-resume-work]').textContent=c?.track?'Verder met '+c.track+' · '+c.label+' · '+c.doneCount+'/'+c.lineCount+' ✓':'Verder met mijn spoor';};
    window.addEventListener('threeb-editor-task',workLabel);window.addEventListener('threeb-klk-context',workLabel);workLabel();
    $('[data-resume-work]').onclick=()=>{if(busy)return;dialog.close();if(window.ThreeBKLKCase?.context?.())window.ThreeBKLKCase.open();else window.ThreeBEditorTask?.resume();};
    $('[data-save]').onclick=()=>run(()=>save(false));$('[data-new]').onclick=()=>run(()=>save(true));
    $('[data-refresh]').onclick=()=>run(async()=>{$('[data-versions]').hidden=true;$('[data-versions]').replaceChildren();await list();$('[data-tables]').hidden=false;});
    $('[data-last]').onclick=()=>run(async()=>{
      unchanged();const row=lastRow();if(!row)return;
      if(binding?.id===row.id){
        if(row.revision!==binding.revision){status('Deze tafel is online bijgewerkt. Je werkkopie is behouden. Open de online tafel via Tafel kiezen.');$('[data-tables]').hidden=false;return;}
        rememberLast(row);dialog.close();
      }else await openTable(row);
    });
    function showNewSource(){
      const source=$('[data-new-source]').value;
      $('[data-new-size-label]').hidden=source!=='kruin';
      $('[data-new-source-note]').textContent=source==='kruin'?'Kruin-basis, zonder eigen metingen.':source==='browser'?'Grootte, metingen en instellingen uit je huidige browsertafel gaan mee.':'Grootte, metingen en instellingen uit de online tafel gaan mee. Edits die alleen in de browser staan gaan niet mee.';
    }
    $('[data-new-source]').onchange=showNewSource;
    $('[data-create]').onclick=()=>run(async()=>{
      unchanged();await list();
      const sources=$('[data-new-source]');sources.replaceChildren();
      for(const [value,label]of [['kruin','Kruins tafel'],['browser','Eigen · huidige browsertafel'],...ownedRows.map(row=>[row.id,'Eigen · '+row.name])]){
        const option=document.createElement('option');option.value=value;option.textContent=label;sources.append(option);
      }
      $('[data-home]').hidden=true;$('[data-create-form]').hidden=false;
      $('[data-new-name]').value='';const size=adapter.payload().context?.table;
      $('[data-new-size]').value=['klein','groot'].includes(size)?size:'klein';showNewSource();status('');$('[data-new-name]').focus();
    });
    $('[data-create-cancel]').onclick=()=>{$('[data-create-form]').hidden=true;$('[data-home]').hidden=false;};
    $('[data-create-form]').onsubmit=event=>{event.preventDefault();run(createTable);};
    const keepOnDevice=()=>run(async()=>{const kept=await client.persist();if(!kept){status('Browseropslag vol: je aanmelding blijft alleen in dit tabblad.');return;}rememberWorking();const row=binding||lastRow();if(row)rememberLast(row);$('[data-persist]').hidden=true;$('[data-remember-choice]').hidden=true;status('Je blijft op dit apparaat aangemeld. Afmelden kan via Extra · JSON en account.');});
    $('[data-persist]').onclick=keepOnDevice;$('[data-migrate-remember]').onclick=keepOnDevice;
    $('[data-keep-tab]').onclick=()=>run(async()=>{await client.keepTab();$('[data-remember-choice]').hidden=true;status('De aanmelding blijft alleen in dit tabblad bewaard.');});
    for(const button of dialog.querySelectorAll('[data-import]'))button.onclick=()=>run(async()=>{unchanged();const input=document.getElementById('importTableFile');if(!input)throw Error('Open JSON is nog niet beschikbaar.');input.click();});
    for(const button of dialog.querySelectorAll('[data-download]'))button.onclick=()=>run(async()=>{unchanged();const result=await adapter.download();if(!result?.ok)throw Error(result?.error||'Download niet gelukt.');status('Download aangeboden: '+result.name);});
    $('[data-logout]').onclick=()=>run(async()=>{unbind();try{await client.logout();status('Afgemeld. Je lokale tafel blijft behouden.');}
      finally{showUser(null);window.dispatchEvent(new Event('threeb-course-signed-out'));}});
    $('[data-space-switch]').onclick=()=>run(async()=>{coursePending=null;try{await client.logout();}finally{showUser(null);status('Meld je aan met het e-mailadres van deze persoonlijke ruimte.');window.dispatchEvent(new Event('threeb-course-signed-out'));}});
    $('[data-space-qr]').onclick=()=>{const target=$('[data-space-link]').href;let qr=document.getElementById('personalSpaceQr');if(!qr){qr=document.createElement('dialog');qr.id='personalSpaceQr';qr.innerHTML='<h2>Mijn persoonlijke ingang</h2><a target="_blank" rel="noopener"><img alt="QR-code naar mijn persoonlijke ingang" style="width:min(300px,70vw);height:auto"></a><p><a data-link></a></p><button type="button">Sluiten</button>';qr.querySelector('button').onclick=()=>qr.close();document.body.append(qr);}qr.querySelector('a').href=target;qr.querySelector('img').src=window.ThreeBMobileView.image(target);qr.querySelector('[data-link]').href=target;qr.querySelector('[data-link]').textContent='Open mijn ingang';qr.showModal();};
    $('[data-close]').onclick=()=>{coursePending=null;window.ThreeBCourseEntry?.finish();dialog.close();};dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();else{coursePending=null;window.ThreeBCourseEntry?.finish();}});
    entry.onclick=()=>{
      if(window.hasThreeBSpoorChanges?.()){window.ThreeBVersionSafety?.notify('Bewaar of sluit eerst de wijzigingen in Mijn spoor.');return;}
      return run(async()=>{
      for(const id of ['cleanConfigDialog','demoCourseWelcome'])document.getElementById(id)?.close();
      dialog.dataset.purpose=coursePending?'course':'tables';$('#personalAccountTitle').textContent=coursePending?'Cursus · aanmelden':window.ThreeBUserSpace&&(window.ThreeBUserSpace.id||window.ThreeBUserSpace.portal)?'Mijn ruimte · online':'Mijn tafels · online';
      if(coursePending&&client.hasSession()){
        try{
          const user=await client.identity();
          if(showUser(user)){continueCourse();return;}
          if(!dialog.open)dialog.showModal();
          return;
        }catch(error){
          if(!dialog.open)dialog.showModal();
          $('[data-course-retry]').hidden=!client.hasSession();
          throw error;
        }
      }
      if(!dialog.open)dialog.showModal();
      status('');showUser(null);
      if(client.hasSession()){if(!showUser(await client.identity()))return;if(continueCourse())return;await list();}
      $('[data-table-name]').value=adapter.payload().tableName || binding?.name || '';

    });};
    $('[data-course-retry]').onclick=()=>entry.click();
    window.openThreeBPersonalAccount=()=>entry.click();
    const ready=()=>{
      if(!mountEntries()){const observer=new MutationObserver(()=>{if(mountEntries())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
      if(new URLSearchParams(location.search).get('online')==='1'||window.ThreeBUserSpace&&(window.ThreeBUserSpace.id||window.ThreeBUserSpace.portal||window.ThreeBUserSpace.invalid)&&!new URLSearchParams(location.search).has('cursus'))requestAnimationFrame(()=>{
        for(const [id,close]of [['meetbasisIntro','closeFoundation'],['meetsysteemIntro','closeMeetIntro'],['lklLesson1','closeLklLesson']])if(document.getElementById(id)?.open)document.getElementById(close)?.click();
        entry.click();
      });
    };
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
  }
  window.ThreeBAccount=Object.freeze({createClient,install});
})();
