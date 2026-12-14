'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process'),crypto=require('crypto');
const root=path.dirname(__dirname),release=JSON.parse(fs.readFileSync(path.join(root,'RELEASE.json'))),source=fs.readFileSync(path.join(root,'spoorscherm-v208.js'),'utf8');
const start=source.indexOf('var qrcode = function()'),end=source.indexOf('/* A small, allowlisted view snapshot.',start);if(start<0||end<start)throw Error('QR library missing');
const ctx={};vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
for(const [name,target,title]of [
 ['qr-production',`https://kruin.github.io/3b/?cursus=waaier&uCourse=1&v=${release.version}#owner=user`,'U-cursus · eerst VIJF'],
 ['qr-production-kruin',`https://kruin.github.io/3b/?editor=1&v=${release.version}#owner=kruin`,'Kruin']]){
 const qr=ctx.qrcode(0,'M');qr.addData(target);qr.make();const n=qr.getModuleCount(),matrix=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>qr.isDark(y,x)));
 const output=path.join(root,name+'.png');
 cp.execFileSync('python',['-c',`import sys,json\nfrom PIL import Image,ImageDraw\nsys.path.insert(0,'/workspace/qr-decode-check')\nimport zxingcpp\nx=json.load(sys.stdin); m=x['matrix']; scale=10; margin=4\nim=Image.new('RGB',((len(m)+2*margin)*scale,)*2,'white'); d=ImageDraw.Draw(im)\nfor y,row in enumerate(m):\n for xx,value in enumerate(row):\n  if value:d.rectangle(((xx+margin)*scale,(y+margin)*scale,(xx+margin+1)*scale-1,(y+margin+1)*scale-1),fill='black')\nim.save(x['output']); result=zxingcpp.read_barcode(im); assert result and result.text==x['target'], 'QR decode mismatch'\n`],{input:JSON.stringify({matrix,output,target})});
 const hash=crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex').slice(0,12),url=target.replaceAll('&','&amp;');
 fs.writeFileSync(path.join(root,name+'.html'),'<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Cache-Control" content="no-cache"><title>De Waaier · '+release.version+'</title><style>body{font:18px/1.5 system-ui;max-width:640px;margin:24px auto;padding:16px;background:#faf8ef;color:#173b30}img{max-width:100%;height:auto}a{overflow-wrap:anywhere}</style></head><body><h1>De Waaier · '+title+'</h1><p>Productie · '+release.version+' · 14 december 2026</p><a href="'+url+'" target="_blank" rel="noopener"><img src="'+name+'.png?v='+hash+'" alt="Scan om dezelfde versie te openen"></a><p><a href="'+url+'">'+url+'</a></p></body></html>');
 console.log('PASS decoded QR '+name+' → '+target);
}
