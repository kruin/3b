/* One explanation of the course approach, shared by demo and course. Read-only UI. */
(() => {
 'use strict';
 const steps=[
  ['Kijken en proberen','Met Kruins voorbeeld ontdek je de waaier, parallellen en de weg van de bal.'],
  ['Zelf spelen en meten','Aan jouw tafel, met jouw afstoot. Je begint met één spoor en werkt lijn voor lijn.'],
  ['Controleren en bewaren','Herhaal je stoot, vergelijk je metingen en verbeter ze. Bewaar ook een tussenstand; daarna ga je verder.']
 ];
 function create({expanded=false}={}){
  const card=document.createElement('details');card.className='course-approach';card.open=expanded;
  const summary=document.createElement('summary');summary.textContent='Zo werkt de cursus';card.append(summary);
  const body=document.createElement('div');body.className='course-approach-body';
  const lead=document.createElement('p');lead.className='course-approach-goal';lead.textContent='Jouw spel, jouw meetbasis.';body.append(lead);
  const list=document.createElement('ol');for(const [title,text]of steps){const item=document.createElement('li'),label=document.createElement('strong');label.textContent=title+'. ';item.append(label,document.createTextNode(text));list.append(item);}body.append(list);
  for(const text of ['Zelfstandig of samen met een begeleider aan het biljart.','Eerst de eerste stappen. Mijn tafels en Mijn spoor komen pas bij Zelf meten.']){const p=document.createElement('p');p.textContent=text;body.append(p);}
  card.append(body);return card;
 }
 const style=document.createElement('style');style.textContent='.course-approach{box-sizing:border-box;text-align:left;font:16px/1.45 system-ui;color:#173b30;background:#e4eee6;border-left:4px solid #176f4f;border-radius:6px;padding:0 12px;margin:8px 0}.course-approach>summary{cursor:pointer;display:list-item;min-height:44px;box-sizing:border-box;padding:10px 0;font-weight:700}.course-approach .course-approach-body{padding:0 0 8px}.course-approach .course-approach-goal{font-weight:700}.course-approach p{margin:6px 0!important}.course-approach ol{padding-left:22px;margin:8px 0}.course-approach li{margin:8px 0}.course-approach strong{font-weight:700}#meetbasisIntro:has(#foundationApproach[open]) .foundation-layout{display:block;overflow:auto}#meetbasisIntro:has(#foundationApproach[open]) .foundation-table{display:none}#meetbasisIntro:has(#foundationApproach[open]) .foundation-info{max-height:none!important;overflow:visible}';document.head.append(style);
 window.ThreeBCourseApproach=Object.freeze({create});
})();
