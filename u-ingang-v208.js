/* GitHub Pages resolves virtual /u/<uuid>/ entrances through this 404 router. */
(() => {
 'use strict';
 const root=new URL('/3b/',location.origin),match=location.pathname.match(/^\/3b\/u(?:\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}))?\/?$/i);
 if(!match)return;
 const params=new URLSearchParams(location.search),next=new URL(root);
 for(const key of ['v','cursus','les','stap','leerspoor','uCourse'])if(params.has(key))next.searchParams.set(key,params.get(key));
 next.searchParams.set('ruimte',match[1]?.toLowerCase()||'mijn');
 if(!next.searchParams.has('cursus')){next.searchParams.set('entry','table');next.searchParams.set('online','1');}
 next.hash='owner=user';location.replace(next.href);
})();
