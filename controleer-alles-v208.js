'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process');
let chromium;try{({chromium}=require('playwright'));}catch(_){console.error('FOUT: Playwright ontbreekt. Start Installeer_Browsertests_3B.');process.exit(1);}
const browser=process.env.CHROMIUM_PATH||chromium.executablePath();
if(!fs.existsSync(browser)){console.error('FOUT: Chromium ontbreekt. Start Installeer_Browsertests_3B. Tests worden niet overgeslagen.');process.exit(1);}
process.env.PYTHONUTF8='1';process.env.PYTHONIOENCODING='utf-8';
const tests=['python-utf8-controle','browsertest-installatiecontrole','neuscorrectiecontrole','cursus-inhoudcontrole','sqlite-appcontrole','beheerbladcontrole','tafelbestandcontrole','geometriecontrole','regressiecontrole','menu-negencontrole','virtuele-neuscontrole','parallel-kopcontrole','balweergavecontrole','referentielijncontrole','tafelherkomstcontrole','sqlite-beheer-ui','cursuscontrole','opstartcontrole','zichtbare-negenbediening','virtuele-neus-ui-controle','ui-regressie','bandballen-ui-controle','sessieherstelcontrole','tafelbestand-ui-controle','spoor-opslagcontrole','touch-negencontrole','patroonlengte-ui-controle','patroonkeuze-ui-controle','neuscorrectie-ui-controle','mobiele-weergave-controle','randbediening-ui-controle','bulkbeheer-ui-controle','compact-editor-ui-controle','publicatie-beheercontrole','goedkeuring-beheercontrole','sqlite-synchronisatiecontrole','been-waardencontrole','basissporen-waaiercontrole'];
const hasPrivate=fs.existsSync(path.join(__dirname,'..','3B-private-Kruinconfig-v208','Kruinconfig.sqlite3'));
const selected=hasPrivate?tests:tests.filter(test=>!['beheerbladcontrole','sqlite-beheer-ui','spoor-opslagcontrole','patroonkeuze-ui-controle','neuscorrectie-ui-controle','bulkbeheer-ui-controle','publicatie-beheercontrole','goedkeuring-beheercontrole','sqlite-synchronisatiecontrole','been-waardencontrole','basissporen-waaiercontrole'].includes(test));
if(!hasPrivate)console.log('Openbare map: private beheercontroles horen bij het complete pakket.');
const files=selected.map(test=>test+'-v208.js').concat(['modelcontext-controle-v208.cjs','cursus-uitleg-controle-v208.cjs','cursus-uitleg-cache-controle-v208.cjs']);
const diagnose=process.argv.includes('--diagnose'),results=[];
const timeout=Number(process.env.THREEB_TEST_TIMEOUT_MS||240000);
if(!Number.isSafeInteger(timeout)||timeout<1000)throw Error('THREEB_TEST_TIMEOUT_MS must be an integer >= 1000');
for(const [index,file] of files.entries()){
 console.log('\nControle '+(index+1)+'/'+files.length+': '+file);
 const started=Date.now(),r=cp.spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:__dirname,env:process.env,stdio:'inherit',timeout});
 const result={file,status:r.error||r.status!==0?'failed':'passed',exitCode:r.status,error:r.error?.message||null,durationMs:Date.now()-started};
 results.push(result);
 if(result.status==='failed'){console.error('MISLUKT: '+file,result.error||'');if(!diagnose)break;}
}
const failed=results.filter(r=>r.status==='failed').length,notRun=files.length-results.length;
if(process.env.THREEB_TEST_REPORT)fs.writeFileSync(process.env.THREEB_TEST_REPORT,JSON.stringify({checkedAt:new Date().toISOString(),diagnose,complete:!notRun,privatePackageAvailable:hasPrivate,results,notRun,passed:results.length-failed,failed},null,2)+'\n');
if(failed||notRun){console.error('\n'+(results.length-failed)+' geslaagd; '+failed+' mislukt; '+notRun+' niet uitgevoerd. Geen geslaagde volledige regressie.');process.exitCode=1;}
else console.log('\nAlle '+results.length+' beschikbare controles geslaagd, inclusief echte browser- en touchtests.'+(hasPrivate?'':' Private beheercontroles zijn niet uitgevoerd: volledig pakket ontbreekt.'));
