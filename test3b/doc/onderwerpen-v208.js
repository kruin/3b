/* Public learning scope. owner=kruin selects editorial content, not authentication. */
(() => {
  'use strict';
  const version='v208-r147',doc=location.pathname.includes('/doc/'),query=new URLSearchParams(location.search),hash=new URLSearchParams(location.hash.slice(1));
  const kruin=(doc?(query.get('owner')||hash.get('owner')):hash.get('owner'))==='kruin';
  document.documentElement.dataset.kruinTopics=kruin?'on':'off';
  if(!kruin){const style=document.createElement('style');style.textContent='[data-kruin-topic="bochtjes"],[data-kruin-topic="bandstoten"]{display:none!important}';document.head.append(style);}
  if(doc&&document.documentElement.dataset.kruinOnlyTopic==='verkorte-vierbander'&&!kruin){const u=new URL('../',location.href);u.search=new URLSearchParams({entry:'table',v:'v208-r193'});u.hash='owner=user';location.replace(u.href);return;}
  if(doc&&document.documentElement.dataset.kruinOnlyTopic==='bochtjes'&&!kruin){
    const target=new URL('../',location.href);target.search=new URLSearchParams({cursus:'les',les:'6',leerspoor:'VIJF',v:version});target.hash='owner=user';location.replace(target.href);return;
  }
  function patch(a){
    if(!kruin)return;let url;try{url=new URL(a.getAttribute('href'),location.href);}catch(_){return;}
    if(url.origin!==location.origin)return;
    if(a.hasAttribute('data-kruin-app-link')){const h=new URLSearchParams(url.hash.slice(1));h.set('owner','kruin');url.hash=h.toString();a.href=url.href;return;}
    if(!url.pathname.includes('/doc/')||!url.pathname.endsWith('.html'))return;
    if(url.searchParams.get('owner')==='kruin')return;url.searchParams.set('owner','kruin');a.href=url.href;
  }
  function scan(node){if(node.nodeType!==1)return;if(node.matches('a[href]'))patch(node);for(const a of node.querySelectorAll('a[href]'))patch(a);}
  function ready(){
    if(!kruin)for(const item of document.querySelectorAll('[data-kruin-topic="bochtjes"],[data-kruin-topic="bandstoten"]'))item.remove();
    if(kruin){scan(document.documentElement);new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)scan(n);}).observe(document.documentElement,{childList:true,subtree:true});}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
