'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.dirname(__dirname),check=process.argv.includes('--check'),at=name=>path.join(root,name),digest=data=>crypto.createHash('sha256').update(data).digest('hex'),hash=name=>digest(fs.readFileSync(at(name)));
const release=JSON.parse(fs.readFileSync(at('RELEASE.json'),'utf8')),manifestPath=at('RESOURCE-MANIFEST.json');
const prior=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const htmlNames=fs.readdirSync(root).filter(n=>n.endsWith('.html')).concat(fs.readdirSync(at('doc')).filter(n=>n.endsWith('.html')).map(n=>'doc/'+n),['test3b/doc/instructeursplan.html']).sort();
const tracked=new Set([...Object.keys(prior.files),'RELEASE.json','VERSIE.txt',...htmlNames]);
const external=/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i;
function versioned(owner,url){
 if(external.test(url))return url;
 const m=url.match(/^([^?#]*)(?:\?([^#]*))?(#.*)?$/);
 if(!m||!/\.(?:m?js|css)$/i.test(m[1]))return url;
 const raw=decodeURIComponent(m[1]);
 const name=raw.startsWith('/3b/')?raw.slice(4):path.posix.normalize(path.posix.join(path.posix.dirname(owner),raw));
 assert(!name.startsWith('../')&&!name.startsWith('/')&&fs.existsSync(at(name))&&fs.statSync(at(name)).isFile(),'Missing/invalid browser resource '+owner+' → '+url);
 tracked.add(name);
 const q=new URLSearchParams(m[2]||'');q.set('v',hash(name).slice(0,12));
 return m[1]+'?'+q.toString()+(m[3]||'');
}
const writes=new Map();
for(const name of htmlNames){const input=fs.readFileSync(at(name),'utf8');const output=input.replace(/\b(src|href)=(['"])([^'"<>]+)\2/g,(full,attribute,quote,url)=>attribute+'='+quote+versioned(name,url)+quote);if(input!==output)writes.set(name,output);}
const versionText=release.name+' · 3B '+release.version+' · '+(release.channel==='production'?'productie':release.channel)+'\n';
if(fs.readFileSync(at('VERSIE.txt'),'utf8')!==versionText)writes.set('VERSIE.txt',versionText);
if(check)assert.equal(writes.size,0,'Stale HTML resource versions or VERSIE.txt: '+[...writes.keys()].join(', '));
else for(const [name,data] of writes)fs.writeFileSync(at(name),data);
const files=Object.fromEntries([...tracked].sort().map(name=>{assert(fs.existsSync(at(name))&&fs.statSync(at(name)).isFile(),'Missing manifest resource '+name);return [name,hash(name)];}));
const resourceRevision=digest(JSON.stringify(files));
if(check){assert.equal(prior.version,release.version,'Manifest version differs from RELEASE.json');assert.equal(prior.resourceRevision,resourceRevision,'Resource revision differs');assert.deepEqual(prior.files,files,'Resource hashes differ');}
else fs.writeFileSync(manifestPath,JSON.stringify({version:release.version,resourceRevision,builtAt:new Date().toISOString(),files},null,2)+'\n');
console.log((check?'PASS verify ':'PASS build ')+Object.keys(files).length+' resources, '+htmlNames.length+' root/doc entry points, '+release.version+' · '+resourceRevision.slice(0,12));
