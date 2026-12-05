/* Personal entrances are routing only. Ownership remains verified by Supabase. */
(() => {
 'use strict';
 const base=new URL('./',document.currentScript.src),params=new URLSearchParams(location.search),raw=params.get('ruimte'),valid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
 const id=valid(raw)?raw.toLowerCase():null,portal=raw==='mijn',invalid=raw!==null&&!id&&!portal;
 if(raw!==null){const hash=new URLSearchParams(location.hash.slice(1));hash.set('owner','user');history.replaceState(null,'',location.pathname+location.search+'#'+hash);}
 document.addEventListener('click',event=>{if(!id)return;const a=event.target.closest?.('a[href]');if(!a)return;try{const url=new URL(a.href);if(url.origin===base.origin&&(url.pathname===base.pathname||url.pathname===base.pathname+'index.html')&&!url.searchParams.has('ruimte')){url.searchParams.set('ruimte',id);a.href=url.href;}}catch(_){}},true);
 window.ThreeBUserSpace=Object.freeze({id,portal,invalid,base:base.href,
  url(userId){if(!valid(userId))return null;return new URL('u/'+userId.toLowerCase()+'/',base).href;},
  root(userId){if(!valid(userId))throw Error('Ongeldige persoonlijke ingang.');const next=new URL(location.href);next.searchParams.set('ruimte',userId.toLowerCase());next.hash='owner=user';return next.href;}
 });
})();
