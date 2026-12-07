/* Brief, passive orientation. Never opens a menu or changes focus, work or storage. */
(()=>{'use strict';
window.ThreeBMenuHint={install(){
 if(document.getElementById('tableMenuHint')||window.THREEB_DESKTOP_MOBILE_PREVIEW||new URLSearchParams(location.search).get('demo')==='1')return;
 const gear=document.getElementById('bandMenu'),menu=document.getElementById('cleanConfigDialog');if(!gear||!menu)return;
 const hint=document.createElement('p');hint.id='tableMenuHint';hint.hidden=true;hint.setAttribute('role','status');hint.textContent='Tafel-menu: Editor · Demo · Waar sta ik?';document.body.append(hint);
 const css=document.createElement('style');css.textContent='#tableMenuHint{position:fixed;z-index:2299;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);margin:0;padding:9px 12px;background:#fff9df;color:#173b30;border:2px solid #bd933a;border-radius:8px;font:600 15px/1.35 system-ui;pointer-events:none;box-shadow:0 2px 8px #0003}#tableMenuHint[hidden]{display:none!important}#tableMenuContext{margin:6px 0 10px;padding:8px 12px;background:#e4eee6;border-left:3px solid #bd933a;color:#173b30;font:15px/1.4 system-ui}.table-menu-glow{outline:3px solid #bd933a!important;outline-offset:3px;animation:table-menu-hint-pulse 900ms ease-in-out 2}@keyframes table-menu-hint-pulse{0%,100%{box-shadow:0 0 0 0 #bd933a44}50%{box-shadow:0 0 0 9px #bd933a22}}@media(prefers-reduced-motion:reduce){.table-menu-glow{animation:none!important}}';document.head.append(css);
 let shown=false,hideTimer=null,glowTimer=null,itemTimer=null,scheduled=false,wasOpen=false;
 const typing=()=>{const a=document.activeElement;return a&&(a.matches('input,textarea,select')||a.isContentEditable);};
 function hide(){hint.hidden=true;gear.classList.remove('table-menu-glow');clearTimeout(hideTimer);clearTimeout(glowTimer);const ids=(gear.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==hint.id);if(ids.length)gear.setAttribute('aria-describedby',ids.join(' '));else gear.removeAttribute('aria-describedby');}
 function place(){if(hint.hidden)return;const r=gear.getBoundingClientRect(),v=window.visualViewport,left=v?.offsetLeft||0,top=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight;hint.style.maxWidth=Math.max(120,w-24)+'px';const b=hint.getBoundingClientRect(),x=Math.max(left+12,Math.min(left+w-b.width-12,r.left+r.width/2-b.width/2)),above=r.top-b.height-12,y=above>=top+12?above:r.bottom+12;hint.style.left=x+'px';hint.style.top=Math.max(top+12,Math.min(top+h-b.height-12,y))+'px';}
 function show(){scheduled=false;if(shown||document.hidden||typing()||window.hasThreeBSpoorChanges?.()||document.querySelector('dialog[open]')||document.body.classList.contains('guided-demo-active')||!gear.getClientRects().length)return;const r=gear.getBoundingClientRect();if(!r.width||!r.height)return;shown=true;hint.hidden=false;const ids=new Set((gear.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(hint.id);gear.setAttribute('aria-describedby',[...ids].join(' '));gear.classList.add('table-menu-glow');place();glowTimer=setTimeout(()=>gear.classList.remove('table-menu-glow'),1900);hideTimer=setTimeout(hide,5000);}
 function schedule(){if(shown||scheduled)return;scheduled=true;requestAnimationFrame(()=>requestAnimationFrame(show));}
 function context(){const course=window.ThreeBCoursePosition?.get(),focus=window.ThreeBCurrentFocus?.();if(course?.active)return 'Je les · '+course.title+' · '+course.track+' · stap '+course.step;return focus?(focus.table==='groot'?'Groot':'Klein')+' · '+focus.pattern+' · '+focus.track+' · '+focus.label:'Demo en voortgang van je huidige werk';}
 function update(){const header=menu.querySelector(':scope > header');if(!header)return;let text=document.getElementById('tableMenuContext');if(!text){text=document.createElement('p');text.id='tableMenuContext';header.after(text);}if(menu.open){const label=context();if(text.textContent!==label)text.textContent=label;}
  const opened=menu.open&&!wasOpen;wasOpen=menu.open;if(!opened)return;hide();clearTimeout(itemTimer);const entries=[...menu.querySelectorAll(':scope > header [data-demo-open],:scope > header [data-where-am-i],#openSpoorEditorMenu')];for(const e of entries)e.classList.add('table-menu-glow');itemTimer=setTimeout(()=>entries.forEach(e=>e.classList.remove('table-menu-glow')),1900);
 }
 new MutationObserver(update).observe(menu,{attributes:true,attributeFilter:['open'],childList:true,subtree:true});new MutationObserver(()=>{if(document.querySelector('dialog[open]'))hide();}).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true});update();
 document.addEventListener('pointerdown',hide,true);document.addEventListener('keydown',hide,true);
 document.addEventListener('close',()=>{update();schedule();},true);
 document.addEventListener('focusin',()=>{if(typing())hide();},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();else schedule();});
 window.addEventListener('threeb-table-return',schedule);window.addEventListener('threeb-spoor-state',()=>{if(menu.open)update();if(!hint.hidden)place();});
 window.addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place);window.visualViewport?.addEventListener('scroll',place);
 schedule();
 window.ThreeBMenuHint.hide=hide;
}};
})();
