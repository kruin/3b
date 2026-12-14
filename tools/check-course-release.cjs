const fs=require('fs'),cp=require('child_process'),path=require('path'),assert=require('assert/strict');
const root=path.dirname(__dirname);process.chdir(root);
const tests=['modelcontext-controle-v208.cjs','cursus-inhoudcontrole-v208.js','geometriecontrole-v208.js','parallel-kopcontrole-v208.js','balweergavecontrole-v208.js','tafelherkomstcontrole-v208.js','opstartcontrole-v208.js','cursus-uitleg-controle-v208.cjs','cursus-uitleg-cache-controle-v208.cjs'];
for(const file of tests){console.log('\n'+file);const result=cp.spawnSync(process.execPath,[file],{cwd:root,env:{...process.env,CHROMIUM_PATH:'/usr/bin/chromium'},stdio:'inherit',timeout:120000});assert.equal(result.status,0,file+' failed: '+(result.error?.message||''));}
const manifest=JSON.parse(fs.readFileSync('RESOURCE-MANIFEST.json'));
for(const [file,expected]of Object.entries(manifest.files)){const actual=require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');assert.equal(actual,expected,file+' changed after manifest build');}
console.log('\nPASS 9 current course release checks and '+Object.keys(manifest.files).length+' exact resource hashes. Known legacy suite failures are not represented as passed.');
