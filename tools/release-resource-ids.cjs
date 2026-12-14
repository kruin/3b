'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.dirname(__dirname),hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const release=JSON.parse(fs.readFileSync(path.join(root,'RELEASE.json'),'utf8'));
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');const resources=new Set();
html=html.replace(/\b(src|href)=(['"])([^'"<>]+)\2/g,(full,attribute,quote,url)=>{
 if(/^(?:https?:|data:|#|\/\/)/i.test(url))return full;
 const [name]=url.split(/[?#]/),file=path.resolve(root,name);
 if(!/\.(?:m?js|css)$/.test(name))return full;
 assert(file.startsWith(root+path.sep)&&fs.existsSync(file),'Missing browser resource '+name);
 resources.add(name);return attribute+'='+quote+name+'?v='+hash(file).slice(0,12)+quote;
});
fs.writeFileSync(path.join(root,'index.html'),html);
for(const name of ['index.html','RELEASE.json','doc/instructeursplan.html','cursus-aanpak-v208.js','kaartvegen-v208.js','meetbasis-fasen-v208.js'])resources.add(name);
for(const name of ['GEBRUIK-RELEASE.json','qr-production.html','qr-production.png','qr-production-kruin.html','qr-production-kruin.png'])if(fs.existsSync(path.join(root,name)))resources.add(name);
const files=Object.fromEntries([...resources].sort().map(name=>[name,hash(path.join(root,name))]));
fs.writeFileSync(path.join(root,'RESOURCE-MANIFEST.json'),JSON.stringify({version:release.version,builtAt:new Date().toISOString(),files},null,2)+'\n');
for(const [name,digest]of Object.entries(files))assert.equal(hash(path.join(root,name)),digest);
console.log('PASS '+Object.keys(files).length+' real browser resources versioned and present: '+release.version);
