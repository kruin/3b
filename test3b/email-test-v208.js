/* Kruin's explicit, user-operated mail test. No automatic email or table writes. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  let client,busy=false,sentTo='',cooldownUntil=0,timer;
  function status(message,error=false){$('status').textContent=message;$('status').dataset.error=String(error);}
  function buttons(){
    const remaining=Math.max(0,Math.ceil((cooldownUntil-Date.now())/1000));
    $('sendCode').disabled=busy||remaining>0;
    $('sendCode').textContent=remaining?'Nieuwe code over '+remaining+' s':sentTo?'Stuur een nieuwe code':'Stuur mij een code';
    $('verifyCode').disabled=busy;$('logout').disabled=busy;$('email').disabled=busy;
    if(!remaining&&timer){clearInterval(timer);timer=null;}
  }
  async function run(action){
    if(busy)return;busy=true;buttons();
    try{await action();}catch(error){status(error.message,true);}
    finally{busy=false;buttons();}
  }
  try{client=window.ThreeBAccount.createClient(window.THREEB_ACCOUNT_CONFIG,sessionStorage);}
  catch(_){status('De testkoppeling is niet beschikbaar. Herlaad de nieuwste Kruin-test.',true);$('sendCode').disabled=true;return;}
  $('emailForm').onsubmit=event=>{
    event.preventDefault();if(Date.now()<cooldownUntil)return;
    run(async()=>{
      const email=$('email').value.trim().toLowerCase();
      status('Aanmeldmail aanvragen…');
      try{await client.sendCode(email);}
      catch(error){if(error.status===500)throw Error('Mail aanvragen mislukt. Controleer de SMTP-sleutel en de meldingen bij Resend → Logs en Supabase → Auth Logs.');throw error;}
      sentTo=email;cooldownUntil=Date.now()+60000;timer=setInterval(buttons,1000);
      $('success').hidden=true;$('code').value='';$('codeForm').hidden=false;
      status('Code aangevraagd voor '+sentTo+'. Kijk ook bij Spam/Ongewenst. Vul de nieuwste code hieronder in.');
      $('code').focus();
    });
  };
  $('codeForm').onsubmit=event=>{
    event.preventDefault();if(!sentTo)return;
    run(async()=>{
      status('Code controleren…');
      await client.verifyCode(sentTo,$('code').value.trim());$('code').value='';
      $('codeForm').hidden=true;$('emailForm').hidden=true;$('success').hidden=false;
      status('De aanmeldcode werkt. Meld in de chat: aanmelden gelukt.');
      $('storageStatus').textContent='Toegang tot je eigen online opslag controleren…';
      try{await client.list();$('storageStatus').textContent='De eigen online opslag is bereikbaar. Er zijn geen metingen geschreven.';}
      catch(_){$('storageStatus').textContent='Aanmelden werkt, maar de online opslag kon nog niet worden bereikt. Meld dit in de chat.';}
    });
  };
  $('logout').onclick=()=>run(async()=>{
    try{await client.logout();status('Afgemeld. Er zijn geen tafelmetingen gewijzigd.');}
    finally{sentTo='';$('success').hidden=true;$('codeForm').hidden=true;$('emailForm').hidden=false;$('code').value='';}
  });
})();
