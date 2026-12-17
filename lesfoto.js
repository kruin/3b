(()=>{
 const url=new URL(location.href);
 if(!['cursus','inhoud'].includes(url.searchParams.get('deel')||'cursus'))return;
 const cards=[
 ['VIJF-V01','VIJF · Vertrek',177,'De keu ligt bij de rode bal. Aan weerszijden van rood liggen een witte en een gele bal.'],
 ['ZES-A01','ZES · Aankomsten op Zuid',164,'Rood markeert ZES. Van linksonder naar rechtsboven zie je ZES−2, ZES−1, ZES, ZES+1 en ZES+2.'],
 ['ZES-A02','ZES · Opstelling op het laken',180,'Vergelijk de vijf ballen op het laken met de rij aan de band op kaart ZES-A01.'],
 ['KRUIS-01','Kruis · De richting',145,'Volg de richting van de potloden vanaf de witte bal langs de gele bal.']
 ];
 const menu=document.querySelector('#sections details'),link=document.createElement('a');
 link.textContent="Lesfoto’s";link.href="?deel=cursus&foto=VIJF-V01"+location.hash;
 menu.querySelector('div').prepend(link);
 const d=document.createElement('dialog');d.id='lesfoto';d.setAttribute('aria-label','Lesfoto’s');
 d.innerHTML='<header><b>Cursus · Lesfoto’s</b><button type="button">Sluiten</button></header><select aria-label="Kies lesfoto"></select><a target="_blank" rel="noopener" aria-label="Open originele foto op ware grootte"><img></a><p aria-live="polite"></p><footer><button>Vorige</button><span></span><button>Volgende</button></footer>';
 document.body.append(d);
 const select=d.querySelector('select'),img=d.querySelector('img'),[close,prev,next]=d.querySelectorAll('button');
 cards.forEach(([id,title])=>select.add(new Option(title,id)));
 function show(i){
  const [id,title,n,caption]=cards[i];
  select.selectedIndex=i;
  img.alt=title+' — '+caption;
  img.parentElement.href=img.src='cursus/foto-'+n+'.webp';
  d.querySelector('p').textContent=caption;
  d.querySelector('span').textContent=id;
  prev.disabled=i===0;next.disabled=i===cards.length-1;
  url.searchParams.set('foto',id);history.replaceState(history.state,'',url);
  if(!d.open)d.showModal();
 }
 link.onclick=e=>{e.preventDefault();menu.open=false;show(0)};
 close.onclick=()=>d.close();
 d.onclose=()=>{url.searchParams.delete('foto');history.replaceState(history.state,'',url);menu.querySelector('summary').focus()};
 select.onchange=()=>show(select.selectedIndex);
 prev.onclick=()=>show(select.selectedIndex-1);next.onclick=()=>show(select.selectedIndex+1);
 let start;
 img.onpointerdown=e=>{start=e.clientX;img.setPointerCapture(e.pointerId)};
 img.onpointercancel=()=>start=null;
 img.onpointerup=e=>{if(start==null||Math.abs(e.clientX-start)<45)return;
 img.parentElement.addEventListener('click',ev=>ev.preventDefault(),{once:true});
 (e.clientX<start?next:prev).click();start=null};
 const i=cards.findIndex(c=>c[0]===url.searchParams.get('foto'));if(i>=0)show(i);
})();