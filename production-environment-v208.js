/* Production wrapper only: tested application and geometry unchanged. */
window.THREEB_RELEASE=Object.freeze({"version": "v208-r180", "date": "2026-12-06", "channel": "production", "compatibilityBase": "v208-r15", "name": "De Waaier", "measurementRevision": "0fa077d2713c4ea145f18124ca580acd880830fe03ff731a46638d2f18a7e2cd", "appSourceCommit": "91a9cc35b92b1bbcbf17fa4ae24445a5f67fb53b", "measurementReference": "test-Kruin", "measurementSourceDbSha": "12ba50dfc56df76793fb8b516ed49657c1cf470e", "testVersion": "v208-r180"});
(()=>{
 const install=window.installMobileTestQr;
 const label=()=>{const b=document.getElementById('mobilePreview');if(b)b.textContent='QR · Open op telefoon';const v=document.getElementById('testVersionRecall');if(v)v.textContent='De Waaier · Versie en status';};
 window.installMobileTestQr=options=>{const owner=options.button?.id==='databaseStartQr',target=new URL(owner?'./?v=v208-r180#owner=kruin':'./?cursus=waaier&uCourse=1&v=v208-r180#owner=user',location.href);install({...options,imageUrl:window.ThreeBMobileView.image(target.href),testUrl:target.href,qrPageUrl:new URL(owner?'qr-production-kruin.html':'qr-production.html',location.href).href});label();setTimeout(label,0);const h=document.getElementById('mobileQrTitle');if(h)h.textContent='De Waaier · Open op je telefoon';};
 window.addEventListener('threeb-spoor-state',label);window.addEventListener('resize',()=>requestAnimationFrame(label));
 document.addEventListener('DOMContentLoaded',()=>{document.title=new URLSearchParams(location.search).get('h1')==='romp-kruis'?'kruis 0.1 · 3B':'De Waaier · v208-r180';label();},{once:true});
})();
