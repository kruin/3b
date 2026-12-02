/* Kruin's instrument register. Distances only; never writes track anchors or the database. */
(()=>{
 'use strict';
 const KEY='3b-kruin-mal-v1',SCHEMA='3b-kruin-mal/1',VERSION='v208-r158';
 const now=()=>new Date().toISOString();
 const empty=()=>({schema:SCHEMA,revision:0,savedAt:null,calibration:null,readings:[]});
 const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
 const count=x=>Number.isSafeInteger(x)&&x>=0;
 function validateCalibration(c){return c===null||!!(c&&typeof c.id==='string'&&Number.isSafeInteger(c.rods)&&c.rods>0&&positive(c.mm)&&Number.isFinite(Date.parse(c.createdAt)));}
 function validate(d){
  if(!d||d.schema!==SCHEMA||!Number.isSafeInteger(d.revision)||d.revision<0||!validateCalibration(d.calibration)||!Array.isArray(d.readings))throw Error('Onbekende of ongeldige malbestandsversie.');
  const ids=new Set();
  for(const m of d.readings){if(!m||typeof m.id!=='string'||ids.has(m.id)||!count(m.m)||!['klein','groot'].includes(m.table)||!['neus','kop','nek','romp','kruis','been'].includes(m.line)||!['V','A','R'].includes(m.kind)||!/^(VIER|VIJF|ZES|ZEVEN|ACHT|NEGEN)([+-][1-3])?$/.test(m.track)||typeof m.note!=='string'||m.note.length>1000||m.status!=='in-beoordeling'||!Number.isFinite(Date.parse(m.measuredAt))||!validateCalibration(m.calibration))throw Error('Ongeldige malaflezing; bestand niet geopend.');ids.add(m.id);}
  return d;
 }
 function load(){const raw=localStorage.getItem(KEY);return raw?validate(JSON.parse(raw)):empty();}
 function localStamp(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date()).replace(/[ :]/g,'-');}
 function backup(d,context='alle-tafels-alle-sporen'){const key='3b-reserve-'+localStamp()+'-Kruin-'+context+'-mal-rev'+d.revision+'-'+VERSION+'-'+crypto.randomUUID();localStorage.setItem(key,JSON.stringify(d));return key;}
 function save(d,expected,context){const old=load();if(old.revision!==expected)throw Error('Malregister is elders gewijzigd. Kies Herlaad; je invoervelden blijven staan.');if(old.revision)backup(old,context);const next=validate({...d,schema:SCHEMA,revision:old.revision+1,savedAt:now()});localStorage.setItem(KEY,JSON.stringify(next));return next;}
 function convert(m,calibration,table){
  if(!count(m))throw Error('Voer een geheel aantal staafjes in (0 of meer).');
  if(!calibration)return null;
  if(!validateCalibration(calibration))throw Error('Ongeldige ijking.');
  const geometry=window.THREEB_START_CONFIG?.tables?.[table];
  if(!geometry||!positive(geometry.widthCm))throw Error('Tafelafmetingen ontbreken.');
  const mm=m*calibration.mm/calibration.rods,diamondMm=geometry.widthCm*10/4;
  if(!Number.isFinite(mm)||!Number.isFinite(mm/diamondMm))throw Error('Afstand te groot.');
  return {mm,stips:mm/diamondMm};
 }
 const format=n=>new Intl.NumberFormat('nl-NL',{maximumFractionDigits:4}).format(n);
 const kruin=()=>window.ThreeBParallelDisplay?.isKruin?window.ThreeBParallelDisplay.isKruin():new URLSearchParams(location.hash.slice(1)).get('owner')==='kruin'&&!window.THREEB_DESKTOP_MOBILE_PREVIEW;
 let dialog=null,entry=null,model=empty(),loadError=false;
 const $=id=>dialog.querySelector('#'+id);
 function message(text){$('malStatus').textContent=text;}
 function readNumber(id){const input=$(id);if(input.value.trim()==='')throw Error('Vul '+input.labels[0].textContent.trim()+' in.');const n=Number(input.value);if(!Number.isFinite(n))throw Error('Voer een geldig getal in.');return n;}
 function download(d,context){const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=localStamp()+'-Kruin-'+context+'-mal-rev'+d.revision+'-'+VERSION+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function calculate(){
  const out=$('malResult');out.replaceChildren();if($('malRaw').value==='')return;
  try{const m=readNumber('malRaw');if(!count(m))throw Error('m is een geheel aantal staafjes (0 of meer).');if(!model.calibration){out.textContent='m = '+m+' staafjes · nog geen ijking in mm. Bewaren kan al.';return;}
   const a=convert(m,model.calibration,'klein'),b=convert(m,model.calibration,'groot');
   out.textContent=format(a.mm)+' mm · Klein '+format(a.stips)+' stip · Groot '+format(b.stips)+' stip (berekend)';
  }catch(e){out.textContent=e.message;}
 }
 function render(){
  $('malRevision').textContent='Dit apparaat · malregister revisie '+model.revision+' · '+VERSION;
  const c=model.calibration;$('malCalibrationValue').textContent=c?c.rods+' staafjes = '+format(c.mm)+' mm':'Nog geen absolute ijking.';
  $('malCalRods').value=c?.rods??'';$('malCalMm').value=c?.mm??'';
  $('malCalibration').open=!c;$('malEntries').replaceChildren();
  for(const m of [...model.readings].reverse()){
   const li=document.createElement('li'),strong=document.createElement('strong');strong.textContent=m.table+' · '+m.track+' · '+m.line+' '+m.kind+' · m '+m.m;li.append(strong);
   const details=document.createElement('p');let text='In beoordeling · '+new Date(m.measuredAt).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'});
   if(m.calibration){const converted=convert(m.m,m.calibration,m.table);text+=' · '+format(converted.mm)+' mm · '+format(converted.stips)+' stip (berekend met ijking '+m.calibration.id+')';}else text+=' · zonder absolute ijking';
   details.textContent=text+(m.note?' · '+m.note:'');li.append(details);$('malEntries').append(li);
  }
  $('malEntryCount').textContent='Aflezingen in beoordeling ('+model.readings.length+')';calculate();
 }
 function open(){if(!kruin())return;if(!dialog)mount();if(!dialog)return;try{model=load();loadError=false;render();message('');}catch(e){loadError=true;message(e.message+' Bestaande opslag niet vervangen.');}if(!dialog.open)dialog.showModal();}
 function mount(){
  if(!kruin())return;
  if(dialog){attach();return;}
  const style=document.createElement('style');style.textContent='#malDialog{box-sizing:border-box;width:min(680px,calc(100dvw - 16px));max-height:calc(100dvh - 16px);overflow:auto;padding:14px;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;font:16px/1.45 system-ui}#malDialog::backdrop{background:#0008}#malDialog header{display:flex;justify-content:space-between;align-items:center;gap:8px}#malDialog h2{margin:0;font-size:22px}#malDialog button,#malDialog input,#malDialog select{box-sizing:border-box;min-height:44px;max-width:100%;font:inherit;padding:7px}#malDialog button,#malDialog summary{cursor:pointer}#malDialog label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0}#malDialog input[type=number]{width:130px}#malDialog input[type=text]{width:100%}#malDialog fieldset{min-width:0;margin:14px 0;border:1px solid #89a196;border-radius:7px}#malDialog summary{min-height:44px;display:flex;align-items:center;font-weight:700}#malDialog p{margin:8px 0}#malDialog summary{padding:6px;border:1px solid #b6c7bd;border-radius:6px}#malDialog summary::after{content:" ▾";margin-left:auto}#malDialog .mal-actions{display:flex;flex-wrap:wrap;gap:8px}#malDialog output{display:block;padding:10px;background:#e4eee6;border-radius:7px}#malDialog [hidden]{display:none!important}#malDialog li{margin:10px 0}#malDialog li p,#malRevision{font-size:14px;overflow-wrap:anywhere}body.database-not-open>#malDialog[open]{display:block!important}#openMijnMal{min-height:44px;font:inherit}';document.head.append(style);
  dialog=document.createElement('dialog');dialog.id='malDialog';dialog.setAttribute('aria-labelledby','malTitle');
  dialog.innerHTML=`<header><h2 id="malTitle">Kruin · Mijn mal</h2><button type="button" id="malClose" aria-label="Mijn mal sluiten">×</button></header>
  <p id="malRevision"></p><p>Ruwe aflezing m = aantal staafjes. Geen automatische wijziging van de Kruin-basis.</p>
  <details id="malCalibration"><summary>Config · Mijn mal</summary><p id="malCalibrationValue"></p><form id="malCalibrationForm"><label>Aantal staafjes <input id="malCalRods" type="number" min="1" step="1" required></label><label>Absolute afstand (mm) <input id="malCalMm" type="number" min="0.000001" step="any" required></label><button type="submit">Bewaar ijking op dit apparaat</button></form><p>Voorlopige notitie: 20 = 0,1 stip op Klein, haaks. Hieruit is geen definitieve millimetermaat ingevuld.</p><p>Nieuwe ijking geldt voor volgende aflezingen. Bestaande aflezingen houden hun eigen ijking.</p></details>
  <form id="malReadingForm"><fieldset><legend>Aflezing</legend><label>Tafel <select id="malTable"><option value="klein">Klein</option><option value="groot">Groot</option></select></label><label>Spoor <select id="malTrack"></select></label><label>Lijn <select id="malLine"></select></label><label>Meetpunt <select id="malKind"><option> A </option><option> V </option><option> R </option></select></label><label>m · staafjes <input id="malRaw" type="number" min="0" step="1" required></label><label>Referentie / opstelling <input id="malNote" type="text" maxlength="1000" placeholder="Bijvoorbeeld haaks, Noord-stip 2"></label><output id="malResult" aria-live="polite"></output><button type="submit">Bewaar aflezing · in beoordeling</button></fieldset></form>
  <p id="malStatus" role="status"></p><div class="mal-actions"><button id="malExport" type="button">Download malregister · JSON</button><button id="malReload" type="button">Herlaad register</button></div><details><summary>Reservekopie openen</summary><p>Openen vervangt dit malregister na een reservekopie. Een nieuwere revisie wordt niet overschreven.</p><input type="file" id="malImport" accept=".json,application/json" aria-label="Malregister JSON openen"></details>
  <details><summary id="malEntryCount">Aflezingen in beoordeling</summary><ol id="malEntries"></ol></details><p><a href="doc/profielmal.html#config-mal" target="_blank" rel="noopener">Uitleg: Mijn mal en opslag</a></p>`;
  document.body.append(dialog);
  for(const family of ['VIER','VIJF','ZES','ZEVEN','ACHT','NEGEN'])for(const n of [-3,-2,-1,0,1,2,3]){const id=family+(n>0?'+'+n:n<0?n:'');$('malTrack').add(new Option(id,id));}$('malTrack').value='VIJF';
  for(const line of ['neus','kop','nek','romp','kruis','been'])$('malLine').add(new Option(line[0].toUpperCase()+line.slice(1),line));$('malLine').value='kop';
  $('malKind').replaceChildren(...['A','V','R'].map(x=>new Option(x,x)));
  $('malClose').onclick=()=>dialog.close();$('malRaw').oninput=calculate;
  $('malCalibrationForm').onsubmit=e=>{e.preventDefault();try{if(loadError)throw Error('Herstel eerst de onleesbare opslag; niets overschreven.');const rods=readNumber('malCalRods'),mm=readNumber('malCalMm');if(!Number.isSafeInteger(rods)||rods<=0||!positive(mm))throw Error('Gebruik een positief geheel aantal staafjes en een positieve mm-afstand.');const c={id:crypto.randomUUID(),rods,mm,createdAt:now()};model=save({...model,calibration:c},model.revision,'mal-ijking');render();message('IJking lokaal bewaard. De Kruin-basis blijft ongewijzigd.');}catch(e){message(e.message);}};
  $('malReadingForm').onsubmit=e=>{e.preventDefault();try{if(loadError)throw Error('Bestaande opslag is onleesbaar; niets overschreven.');const m=readNumber('malRaw');if(!count(m))throw Error('Gebruik een geheel aantal staafjes (0 of meer).');const row={id:crypto.randomUUID(),m,table:$('malTable').value,track:$('malTrack').value,line:$('malLine').value,kind:$('malKind').value,note:$('malNote').value.trim(),measuredAt:now(),status:'in-beoordeling',calibration:model.calibration?{...model.calibration}:null,appVersion:VERSION};if(row.calibration)convert(m,row.calibration,row.table);model=save({...model,readings:[...model.readings,row]},model.revision,row.table+'-'+row.track+'-'+row.line);render();$('malRaw').value='';calculate();message('Ruwe aflezing lokaal bewaard · in beoordeling. Download JSON als reservekopie.');}catch(e){message(e.message);}};
  $('malExport').onclick=()=>{try{download(load(),'alle-tafels-alle-sporen');message('JSON-download aangeboden; dit is een apart malregister, geen tafelbestand of db.');}catch(e){message(e.message);}};
  $('malReload').onclick=()=>{try{model=load();loadError=false;render();message('Register herladen; aflezing en notitie in de invoervelden behouden.');}catch(e){loadError=true;message(e.message);}};
  $('malImport').onchange=async()=>{try{const file=$('malImport').files[0];if(!file)return;const imported=validate(JSON.parse(await file.text())),current=load();if(current.revision!==model.revision)throw Error('Register is gewijzigd. Kies eerst Herlaad.');if(current.revision&&imported.revision<=current.revision)throw Error('Deze reservekopie is niet nieuwer. Huidig register behouden.');if(!confirm('Malregister revisie '+current.revision+' vervangen door '+imported.revision+'? Eerst wordt een lokale reservekopie gemaakt.'))return;if(load().revision!==current.revision)throw Error('Register is tijdens de bevestiging gewijzigd. Herlaad eerst; niets vervangen.');if(current.revision)backup(current,'voor-import');model={...imported,revision:Math.max(current.revision,imported.revision)+1,savedAt:now()};localStorage.setItem(KEY,JSON.stringify(model));loadError=false;render();message('Malregister geopend. Kruin-basis ongewijzigd.');}catch(e){message(e.message);}finally{$('malImport').value='';}};
  window.addEventListener('storage',e=>{if((e.key===KEY||e.key?.endsWith(':'+KEY))&&dialog?.open)message('Malregister elders gewijzigd. Kies Herlaad vóór bewaren. Je invoervelden blijven staan.');});
  entry=document.createElement('button');entry.type='button';entry.id='openMijnMal';entry.textContent='Mijn mal · Kruin';entry.onclick=open;attach();
 }
 function attach(){const target=document.getElementById('generalMeasureSettings');if(target&&entry&&!entry.isConnected)target.prepend(entry);}
 window.addEventListener('hashchange',()=>{if(!kruin()){dialog?.close();dialog?.remove();entry?.remove();dialog=null;entry=null;model=empty();loadError=false;}else{mount();if(new URLSearchParams(location.search).get('mal')==='1')open();}});
 window.ThreeBMal=Object.freeze({convert,open});
 function start(){mount();if(kruin()&&new URLSearchParams(location.search).get('mal')==='1')open();const observer=new MutationObserver(()=>{if(!dialog)mount();else attach();});observer.observe(document.body,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
