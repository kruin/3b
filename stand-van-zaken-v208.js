/* Orientation is a read-only view: never selects a track, advances a lesson or saves measurements. */
(()=>{'use strict';
window.ThreeBOrientation={install({get}){
 if(window.THREEB_DEMO||new URLSearchParams(location.search).get('demo')==='1')return;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const css=el('style');css.textContent='#whereAmI{box-sizing:border-box;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:20px;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;font:18px/1.5 system-ui}#whereAmI::backdrop{background:#0007}#whereAmI header{position:sticky;top:-20px;z-index:1;background:#faf8ef;padding:8px 0;display:flex;align-items:center;flex-wrap:wrap;gap:8px}#whereAmI h2{margin:0;flex:1 0 100%;font-size:1.4em}#whereAmI p{margin:12px 0}#whereAmI button,[data-where-am-i]{box-sizing:border-box;min-height:44px;padding:8px 12px;border:1px solid #78988b;border-radius:7px;background:white;color:#173b30;font:inherit;cursor:pointer}#whereAmI .continue{display:block;width:100%;background:#176f4f;color:white;font-weight:700;margin:16px 0}#whereAmI dl{padding:12px;background:#e4eee6}#whereAmI dt{font-size:14px}#whereAmI dd{margin:0 0 8px;font-weight:650}#whereAmI details{margin-top:16px}#whereAmI summary{min-height:44px;cursor:pointer}#savedPlace{border-left:4px solid #176f4f;padding:0 12px;margin:12px 0}#savedPlace p{font-size:16px}';document.head.append(css);
 let dialog;
 function current(){const c=get(),course=window.ThreeBCoursePosition?.get();return {...c,course,shownCourse:!c.editor&&course?.active?course:null};}
 function tableText(c){const table=c.shownCourse?.table||c.table;return c.compare&&!c.shownCourse?'Klein én Groot · actief '+(table==='groot'?'Groot':'Klein'):table==='groot'?'Groot':'Klein';}
 function open(){
  const c=current(),course=c.shownCourse;
  if(!dialog){dialog=el('dialog');dialog.id='whereAmI';dialog.setAttribute('aria-labelledby','whereAmITitle');document.body.append(dialog);}
  dialog.replaceChildren();const head=el('header'),title=el('h2','Waar sta ik?');title.id='whereAmITitle';const close=el('button','Sluiten');close.type='button';close.onclick=()=>dialog.close();head.append(title,close);dialog.append(head);
  dialog.append(el('p',c.editor?'Je bent aan het bewerken. Je invoer blijft staan.':course?'Je bent in de cursus. Dit is je huidige lesstap.':c.returning?'Dit is je laatst geopende plek op dit apparaat. Dit is dus geen nieuwe eerste les.':'Dit is het tafelbeeld. Voor een rustige eerste kennismaking kun je bij de start Demo of Cursus kiezen.'));
  const facts=el('dl');for(const [label,value] of [[course?'Tafelgrootte':'Tafel',course?tableText(c):c.tableName+' · '+tableText(c)],['Patroon en spoor',(c.pattern||'')+' · '+(course?.track||c.track)],...(course?[['Les',course.title],['Stap',String(course.step)+' · '+course.task]]:[['Huidige lijn',c.lineLabel||'Nog geen lijn gekozen']])]){facts.append(el('dt',label),el('dd',value));}dialog.append(facts);
  const track=course?.track||c.track;
  if(!course&&/VIJF[+−-]\d/.test(track))dialog.append(el('p',track+' is een parallel van VIJF. Je hoeft niet bij deze parallel te beginnen.'));
  dialog.append(el('p',c.editor?'Werk eerst aan deze lijn. Daarna ga je verder binnen hetzelfde spoor.':course?'Volg deze stap. Ga pas daarna naar de volgende stap van dezelfde les.':'Werk aan één lijn tegelijk, daarna verder op hetzelfde spoor. Deze bewaarde plek zegt niet welke metingen af zijn.'));
  const next=el('button',c.editor?'Terug naar mijn editor':course?'Verder met deze lesstap':'Verder met '+c.track,'continue');next.type='button';next.onclick=()=>dialog.close();dialog.append(next);
  if(!c.editor&&!course){const start=el('button','Naar start · Demo of Cursus');start.type='button';start.onclick=()=>{dialog.close();document.getElementById('cleanConfigDialog')?.close();window.ThreeBCoursePosition?.start();};dialog.append(start);
   if(c.course){const resume=el('button','Hervat mijn les');resume.type='button';resume.onclick=()=>{dialog.close();document.getElementById('cleanConfigDialog')?.close();window.ThreeBCoursePosition.resume();};dialog.append(resume,el('p','Bewaarde cursusplek: '+c.course.title+' · '+c.course.track+' · stap '+c.course.step+'.'));}
  }
  const history=el('details'),historyTitle=el('summary','Mijn metingen & voortgang');history.id='openMeasurementHistory';history.append(historyTitle);history.addEventListener('toggle',()=>{if(history.open&&!history.querySelector('#measurementHistory')){const snapshot=window.ThreeBProgressSnapshot?.();if(snapshot)history.append(window.ThreeBMeasurementHistory.render(snapshot));}});dialog.append(history);
  const details=el('details'),summary=el('summary','Wat wordt onthouden?');details.append(summary,el('p','De werktafel en cursusplek worden op dit apparaat onthouden. Online bewaren is een aparte handeling via Mijn tafels. Op een ander apparaat kan de cursusplek ontbreken. Een lespositie is geen bevestiging van een meting of online opslag.'));dialog.append(details);
  if(!dialog.open)dialog.showModal();
 }
 function button(){const b=el('button','Waar sta ik?');b.type='button';b.dataset.whereAmI='';b.onclick=open;return b;}
 function entrances(){
  for(const selector of ['#cleanConfigDialog > header','#spoorScreen > header','#lklLesson1 > header']){const h=document.querySelector(selector);if(h&&!h.querySelector('[data-where-am-i]'))h.insertBefore(button(),h.lastElementChild);}
  const welcome=document.getElementById('demoCourseWelcome');if(!welcome?.open)return;const c=current(),key=JSON.stringify([c.tableName,tableText(c),c.track]);if(welcome?.open&&welcome.dataset.orientationContext!==key){welcome.querySelector('#savedPlace')?.remove();welcome.dataset.orientationContext=key;}if(welcome?.open&&!welcome.querySelector('#savedPlace')&&c.returning){const card=el('section');card.id='savedPlace';card.append(el('strong','Waar was ik gebleven?'),el('p',c.tableName+' · '+tableText(c)+' · '+c.track+'. Huidige lijn: '+(c.lineLabel||'nog niet gekozen')+'. Dit is je laatst geopende spoor op dit apparaat.'));
   const next=el('button','Verder met '+c.track);next.type='button';next.onclick=()=>welcome.close();const more=button();more.onclick=()=>{welcome.close();open();};card.append(next,more);welcome.querySelector('#demoCourseTitle').after(card);}
 }
 entrances();new MutationObserver(entrances).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 const params=new URLSearchParams(location.search),targeted=['online','cursus','h1','h3','editor','meten','pattern','testUser','bandstoot','mview'].some(key=>params.has(key));
 if(get().returning&&!targeted&&params.get('entry')==='table')requestAnimationFrame(()=>{if(!document.querySelector('dialog[open]'))open();});
 window.ThreeBWhereAmI={open};
}};
})();
