/* Optional email-code login. Personal sealed JSON only; never Kruin's database. */
(() => {
  'use strict';
  const bytes = x => new TextEncoder().encode(JSON.stringify(x)).byteLength;
  const MAX_BYTES = 5 * 1024 * 1024;
  const config = () => window.THREEB_ACCOUNT_CONFIG || {};
  function createClient(settings, storage = sessionStorage, transport = fetch.bind(window)) {
    const url = new URL(settings.url);
    if (url.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
        url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash ||
        !/^sb_publishable_[A-Za-z0-9_-]+$/.test(settings.publishableKey || '')) {
      throw Error('De publieke accountkoppeling is niet geldig.');
    }
    const base = url.origin, key = '3b-account-session-v1:' + base + ':' + location.pathname;
    let session = null, ready = false;
    try { session = JSON.parse(storage.getItem(key)); } catch (_) { storage.removeItem(key); }
    function clear() { session = null; ready = false; storage.removeItem(key); }
    function remember(s) {
      if (!s?.access_token || !s?.refresh_token || !s?.user?.id) throw Error('Aanmelding niet bevestigd.');
      const saved = {access_token:s.access_token,refresh_token:s.refresh_token,
        expires_at:s.expires_at || Math.floor(Date.now()/1000) + Number(s.expires_in || 3600),
        user:{id:s.user.id,email:s.user.email}};
      storage.setItem(key, JSON.stringify(saved));session = saved;ready = true;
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
        const error = Error(conflict ? 'Nieuwere online versie: niets overschreven. Open die versie of bewaar als nieuwe tafel.' :
          response.status === 429 ? 'Te veel aanmeldpogingen. Wacht even en probeer opnieuw.' :
          /email_address_not_authorized/.test(data?.code || '') ? 'E-mailverzending is nog niet ingericht voor dit adres.' :
          /otp_expired|otp_disabled/.test(data?.code || '') ? 'De code is ongeldig of verlopen. Vraag een nieuwe code aan.' :
          response.status === 401 || response.status === 403 ? 'Geen toegang. Meld je opnieuw aan; je lokale tafel blijft behouden.' :
          'Online actie mislukt. Controleer de projectinrichting; je lokale tafel blijft behouden.');
        error.conflict = conflict;error.status = response.status;throw error;
      }
      return data;
    }
    async function identity() {
      if (!session) throw Error('Meld je eerst aan.');
      try {
        if (Number(session.expires_at) < Date.now()/1000 + 60) {
          const s = await request('/auth/v1/token?grant_type=refresh_token',
            {method:'POST',body:{refresh_token:session.refresh_token}});remember(s);
        }
        if (!ready) {
          const user = await request('/auth/v1/user', {token:session.access_token});
          if (!user?.id || user.id !== session.user.id) throw Error('Aanmelding niet bevestigd.');
          session.user = {id:user.id,email:user.email};ready = true;
        }
        return {...session.user};
      } catch (error) { if (error.status === 400 || error.status === 401 || error.status === 403) clear();throw error; }
    }
    async function db(path, options = {}) {
      await identity();
      try { return await request('/rest/v1/' + path, {...options,token:session.access_token}); }
      catch (error) { if (error.status === 401) clear();throw error; }
    }
    return {
      async sendCode(email) { await request('/auth/v1/otp', {method:'POST',body:{email,create_user:true}}); },
      async verifyCode(email, token) { remember(await request('/auth/v1/verify',
        {method:'POST',body:{email,token,type:'email'}}));return {...session.user}; },
      identity,
      async logout() {
        const token = session?.access_token;clear();
        if (token) await request('/auth/v1/logout?scope=local', {method:'POST',token});
      },
      hasSession: () => !!session,
      list: () => db('waaier_tables?select=id,name,revision,updated_at&order=updated_at.desc'),
      async read(id) {
        const rows = await db('waaier_tables?select=*&id=eq.' + encodeURIComponent(id));
        if (rows?.length !== 1) throw Error('Deze tafel is niet beschikbaar voor jouw account.');
        return rows[0];
      },
      history: id => db('waaier_table_versions?select=revision,name,saved_at&table_id=eq.' + encodeURIComponent(id) + '&order=revision.desc'),
      async version(id, revision) {
        const rows = await db('waaier_table_versions?select=*&table_id=eq.' + encodeURIComponent(id) + '&revision=eq.' + encodeURIComponent(revision));
        if (rows?.length !== 1) throw Error('Deze reservekopie is niet beschikbaar.');
        return rows[0];
      },
      async save(id, revision, payload) {
        if (bytes(payload) > MAX_BYTES) throw Error('Tafelbestand is groter dan 5 MB. Download het als JSON.');
        return db('rpc/save_waaier_table', {method:'POST',body:{p_id:id,p_expected_revision:revision,p_payload:payload}});
      }
    };
  }
  function install(adapter) {
    if (window.THREEB_DESKTOP_MOBILE_PREVIEW) return;
    const owner = new URLSearchParams(location.hash.slice(1)).get('owner') === 'kruin';
    // Test belongs to Kruin. Public personal accounts are offered only on production.
    if (owner || window.THREEB_TEST_ENVIRONMENT || !config().enabled) return;
    const host = document.querySelector('.table-file-tools');if (!host) return;
    let client;
    try { client = createClient(config()); } catch (_) { return; }
    const entry = document.createElement('button');entry.id = 'openPersonalAccount';
    entry.type = 'button';entry.textContent = 'Mijn tafels · online';host.append(entry);
    const dialog = document.createElement('dialog');dialog.id = 'personalAccount';
    dialog.setAttribute('aria-labelledby','personalAccountTitle');
    dialog.innerHTML = '<header><h2 id="personalAccountTitle">Mijn tafel online</h2><button type="button" data-close aria-label="Sluiten">×</button></header>' +
      '<div data-login><p>Meld je aan met een code uit je e-mail.</p>' +
      '<form data-email-form><label>E-mailadres<input name="email" type="email" autocomplete="email" maxlength="254" required></label>' +
      '<small>Je e-mailadres dient voor toegang tot je eigen tafels. Kruin beheert de dienst; andere gebruikers zien je tafels niet.</small>' +
      '<button type="submit">Stuur aanmeldcode</button></form>' +
      '<form data-code-form hidden><label>Code uit je e-mail<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10" required></label><button type="submit">Aanmelden</button></form>' +
      '<details><summary>Over bewaren</summary><p>Aanmelden is optioneel. Je tafel blijft in deze browser staan en kan als JSON worden gedownload. Je aanmelding blijft alleen in dit tabblad bewaard. Aanmelden uploadt of vervangt niets. Geen nieuwsbrief.</p><button type="button" data-download>Download reservekopie (.json)</button></details></div>' +
      '<div data-signed-in hidden><p data-identity></p><p data-binding>Je lokale tafel is nog niet aan een online tafel gekoppeld.</p>' +
      '<label>Tafelnaam<input data-table-name maxlength="120" required></label><button type="button" data-save>Bewaar online</button>' +
      '<button type="button" data-refresh>Open mijn tafel</button><div data-tables></div>' +
      '<details data-more><summary>Meer opties</summary><button type="button" data-new>Bewaar als nieuwe online tafel</button><button type="button" data-logout>Afmelden</button><button type="button" data-download>Download reservekopie (.json)</button><p>Afmelden wist je tafel niet uit deze browser. Iedere bewaaractie houdt de vorige online revisie vast. Download belangrijke tafels ook als JSON.</p></details></div>' +
      '<p role="status" aria-live="polite" data-status></p>';
    const style = document.createElement('style');style.textContent = '#personalAccount{box-sizing:border-box;width:min(600px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;background:#faf8ef;color:#173b30;border:2px solid #176f4f;border-radius:12px;padding:16px;font:16px system-ui}#personalAccount::backdrop{background:#0008}#personalAccount header{display:flex;justify-content:space-between;align-items:center}#personalAccount h2{font-size:22px}#personalAccount label{display:grid;gap:4px;margin:12px 0}#personalAccount input{box-sizing:border-box;max-width:100%;min-height:44px;font:inherit}#personalAccount button{min-height:44px;font:inherit;margin:4px;padding:8px 12px}#personalAccount section{border-top:1px solid #aab;padding:10px 0}#personalAccount [data-status]{overflow-wrap:anywhere}#personalAccount [hidden]{display:none!important}';
    document.head.append(style);document.body.append(dialog);
    const dockStyle=document.createElement('style');dockStyle.textContent='#ownTableDock{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:2300;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100vw - 24px)}#ownTableDock>#openSpoorEditorMain{position:static;flex-shrink:0;margin:0}#openPersonalAccountMain{min-height:48px;padding:10px 14px;border:1px solid #faf8ef;border-radius:8px;background:#faf8ef;color:#173b30;font:700 16px system-ui;box-shadow:0 2px 8px #0003}body:has(dialog[open])>#ownTableDock{display:none!important}#personalAccount summary{min-height:44px;display:flex;align-items:center;cursor:pointer}#personalAccount [data-more]{margin-top:12px}#personalAccount [data-tables]:empty{display:none}[data-personal-account-entry]{min-height:44px;white-space:nowrap}';document.head.append(dockStyle);
    const $ = s => dialog.querySelector(s), status = text => $('[data-status]').textContent = text;
    const bindingKey = '3b-account-document-v1:' + config().url + ':' + location.pathname;
    let binding = null, userId = null, email = '', busy = false, cooldownUntil = 0, cooldownTimer;
    const unbind = () => {binding=null;sessionStorage.removeItem(bindingKey);};
    const bind = doc => {binding={...doc,userId};sessionStorage.setItem(bindingKey,JSON.stringify(binding));showBinding();};
    window.addEventListener('threeb-personal-table-replaced', unbind);
    const unchanged = () => {
      if (window.hasThreeBSpoorChanges?.()) throw Error('Bewaar of sluit eerst de wijzigingen in Mijn spoor.');
    };
    function mountEntries(){
      let dock=document.getElementById('ownTableDock');
      if(!dock){dock=document.createElement('div');dock.id='ownTableDock';document.body.append(dock);}
      const editor=document.getElementById('openSpoorEditorMain');if(editor&&editor.parentNode!==dock)dock.prepend(editor);
      if(!document.getElementById('openPersonalAccountMain')){const b=document.createElement('button');b.id='openPersonalAccountMain';b.type='button';b.textContent='Mijn tafels';b.setAttribute('aria-controls','personalAccount');b.setAttribute('aria-haspopup','dialog');b.onclick=()=>entry.click();dock.append(b);}
      const header=document.querySelector('#spoorScreen>header');
      if(header&&!header.querySelector('[data-personal-account-entry]')){const b=document.createElement('button');b.type='button';b.dataset.personalAccountEntry='';b.textContent='Mijn tafels';b.setAttribute('aria-controls','personalAccount');b.onclick=()=>entry.click();header.insertBefore(b,header.lastElementChild);}
      return !!editor&&!!header;
    }
    function showUser(user) {
      $('[data-login]').hidden = !!user;$('[data-signed-in]').hidden = !user;
      $('[data-identity]').textContent = user ? 'Aangemeld: ' + user.email : '';
      userId = user?.id || null;
      if (!user) { binding = null;$('[data-tables]').replaceChildren(); }
      else {
        try { const saved=JSON.parse(sessionStorage.getItem(bindingKey));binding=saved?.userId===userId?saved:null; }
        catch (_) { unbind(); }
      }
      showBinding();
    }
    function showBinding() {
      $('[data-binding]').textContent = binding ? 'Online gekoppeld: ' + binding.name + ' · revisie ' + binding.revision :
        'Je lokale tafel is nog niet aan een online tafel gekoppeld.';
    }
    async function run(action) {
      if (busy) return;busy = true;
      dialog.querySelectorAll('button').forEach(b => b.disabled = true);
      try { await action(); }
      catch (error) { status(error.message);if (!client.hasSession()) showUser(null); }
      finally { busy = false;dialog.querySelectorAll('button').forEach(b => b.disabled = false);
        $('[data-email-form] button').disabled = Date.now() < cooldownUntil; }
    }
    async function decode(payload) {
      if (bytes(payload) > MAX_BYTES) throw Error('Tafelbestand is te groot.');
      return window.ThreeBFiles.decode(new TextEncoder().encode(JSON.stringify(payload)).buffer,'online.json');
    }
    function download(payload, revision) {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}));
      a.href = url;a.download = window.ThreeBVersionSafety.filename(payload,'json','online-revisie-'+revision);
      a.click();setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    async function save(asNew) {
      unchanged();const local = adapter.payload(), name = $('[data-table-name]').value.trim();
      if (!name) throw Error('Geef deze tafel eerst een naam.');
      local.tableName = name;const payload = JSON.parse(await window.ThreeBFiles.encode(local,'json'));
      const target = asNew ? null : binding;
      if (target) {
        const remote = await client.read(target.id);
        if (remote.revision !== target.revision) throw Error('Nieuwere online versie: niets overschreven. Open die versie of bewaar als nieuwe tafel.');
        const old = await decode(remote.payload);
        const check = window.ThreeBVersionSafety.assess(old,payload);
        if (!confirm(['Online vervangen: '+target.name+' · revisie '+target.revision,
          ...check.warnings,'De vorige online versie blijft als reservekopie bewaard. Doorgaan?'].join('\n'))) return;
      } else if (!confirm('Bewaar '+name+' als nieuwe privétafel bij dit account?')) return;
      unchanged();
      const result = await client.save(target?.id || null,target?.revision || 0,payload);
      bind({id:result.id,revision:result.revision,name:result.name});
      const savedMessage='Online bewaard · '+result.name+' · revisie '+result.revision+'. Je browserkopie is behouden.';
      status(savedMessage);try{await list();}catch(_){status(savedMessage+' De lijst kon nog niet worden vernieuwd.');}
    }
    async function list() {
      const rows = await client.list(), target = $('[data-tables]');target.replaceChildren();
      if (!rows.length) target.textContent = 'Nog geen online tafels.';
      for (const row of rows) {
        const section = document.createElement('section'), text = document.createElement('p');
        text.textContent = row.name+' · revisie '+row.revision+' · '+new Date(row.updated_at).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})+' (NL)';section.append(text);
        const button = (label, action) => {const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>run(action);section.append(b);};
        button('Open deze tafel', async () => {
          unchanged();const doc = await client.read(row.id), payload = await decode(doc.payload);
          await adapter.restore(payload,'online '+doc.name+' · revisie '+doc.revision, () => {
            bind({id:doc.id,revision:doc.revision,name:doc.name});
          });
        });
        button('Reservekopieën', async () => {
          const records = await client.history(row.id);const versions = document.createElement('div');section.querySelector('[data-versions]')?.remove();versions.dataset.versions='';
          for (const record of records) {
            const b = document.createElement('button');b.type='button';
            b.textContent='Download revisie '+record.revision+' · '+new Date(record.saved_at).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'});
            b.onclick=()=>run(async()=>{const v=await client.version(row.id,record.revision);download(await decode(v.payload),record.revision);status('Download aangeboden. Bewaar het JSON-bestand.');});versions.append(b);
          }section.append(versions);
        });target.append(section);
      }
    }
    $('[data-email-form]').onsubmit = event => {
      event.preventDefault();if(Date.now()<cooldownUntil)return;
      run(async()=>{email=$('[name=email]').value.trim().toLowerCase();await client.sendCode(email);
        cooldownUntil=Date.now()+60000;clearTimeout(cooldownTimer);cooldownTimer=setTimeout(()=>{if(!busy)$('[data-email-form] button').disabled=false;},60000);
        $('[data-code-form]').hidden=false;status('Code aangevraagd. Kijk in je e-mail, ook bij ongewenste mail.');$('[name=code]').focus();});
    };
    $('[data-code-form]').onsubmit=event=>{event.preventDefault();run(async()=>{
      const user=await client.verifyCode(email,$('[name=code]').value.trim());$('[name=code]').value='';unbind();showUser(user);
      status('Aangemeld. Er is nog niets geüpload of vervangen.');await list();
    });};
    $('[data-save]').onclick=()=>run(()=>save(false));$('[data-new]').onclick=()=>run(()=>save(true));
    $('[data-refresh]').onclick=()=>run(list);
    for(const button of dialog.querySelectorAll('[data-download]'))button.onclick=()=>run(async()=>{unchanged();const result=await adapter.download();if(!result?.ok)throw Error(result?.error||'Download niet gelukt.');status('Download aangeboden: '+result.name);});
    $('[data-logout]').onclick=()=>run(async()=>{unbind();try{await client.logout();status('Afgemeld. Je lokale tafel blijft behouden.');}
      finally{showUser(null);}});
    $('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    entry.onclick=()=>{
      if(window.hasThreeBSpoorChanges?.()){window.ThreeBVersionSafety?.notify('Bewaar of sluit eerst de wijzigingen in Mijn spoor.');return;}
      return run(async()=>{
      dialog.showModal();status('');showUser(null);if(client.hasSession()){showUser(await client.identity());await list();}
      $('[data-table-name]').value=adapter.payload().tableName || binding?.name || '';
      if(!binding)$('[data-table-name]').focus();
    });};
    window.openThreeBPersonalAccount=()=>entry.click();
    const ready=()=>{
      if(!mountEntries()){const observer=new MutationObserver(()=>{if(mountEntries())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
      if(new URLSearchParams(location.search).get('online')==='1')requestAnimationFrame(()=>{
        for(const [id,close]of [['meetbasisIntro','closeFoundation'],['meetsysteemIntro','closeMeetIntro'],['lklLesson1','closeLklLesson']])if(document.getElementById(id)?.open)document.getElementById(close)?.click();
        entry.click();
      });
    };
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
  }
  window.ThreeBAccount=Object.freeze({createClient,install});
})();
