/* One explanation of the course approach, shared by demo and course. Read-only UI. */
(() => {
 'use strict';
 const steps=[
  ['Kijken en proberen','Kies en bekijk een spoor met Kruins voorbeeld. De eerste lijn, de Neus, ligt dan vast.'],
  ['Zelf spelen en meten','Eerst Romp V en A meten. Daarna Kop A precies vastleggen en de rest controleren. Op jouw tafel, met jouw afstoot, lijn voor lijn.'],
  ['Controleren en kiezen','Herhaal en vergelijk je metingen. Bewaar een tussenstand. Na VIJF kies je bijvoorbeeld VIJF+1: laten berekenen of zelf meten. Korte en lange Neus volgen later.']
 ];
 function kruin({expanded=false}={}){const card=document.createElement('details');card.className='kruin-intro';card.open=expanded;const summary=document.createElement('summary');summary.textContent='Wie is Kruin?';const text=document.createElement('p');text.textContent='Kruin beheert De Waaier en verzamelt de voorbeeldmetingen. Je begint met zijn tafel en afstoot. Daarna speel en meet je zelf, op jouw tafel.';card.append(summary,text);return card;}
 function create({expanded=false,track='VIJF'}={}){
  const card=document.createElement('details');card.className='course-approach';card.open=expanded;
  const summary=document.createElement('summary');summary.textContent='Zo werkt de cursus';card.append(summary);
  const body=document.createElement('div');body.className='course-approach-body';
  const lead=document.createElement('p');lead.className='course-approach-goal';lead.textContent='Stap voor stap je eigen arsenaal.';body.append(lead);
  const courseSteps=track==='VIJF'?[["Eerst VIJF","Volg nu alleen VIJF: eerst kijken, daarna zelf spelen en meten. VIER, ZES en de andere sporen komen later."],...steps.slice(1)]:steps;
  const list=document.createElement('ol');for(const [title,text]of courseSteps){const item=document.createElement('li'),label=document.createElement('strong');label.textContent=title+'. ';item.append(label,document.createTextNode(text));list.append(item);}body.append(list);
  for(const text of ['Zelfstandig of met begeleiding. Eén meetstap per bezoek is ook prima; na een pauze herhaal je kort.','Eerst de eerste stappen. Mijn tafels en Mijn spoor komen pas bij Zelf meten.']){const p=document.createElement('p');p.textContent=text;body.append(p);}
  card.append(body);return card;
 }
 const style=document.createElement('style');style.textContent='.course-approach{box-sizing:border-box;text-align:left;font:16px/1.45 system-ui;color:#173b30;background:#e4eee6;border-left:4px solid #176f4f;border-radius:6px;padding:0 12px;margin:8px 0}.course-approach>summary{cursor:pointer;display:list-item;min-height:44px;box-sizing:border-box;padding:10px 0;font-weight:700}.course-approach .course-approach-body{padding:0 0 8px}.course-approach .course-approach-goal{font-weight:700}.course-approach p{margin:6px 0!important}.course-approach ol{padding-left:22px;margin:8px 0}.course-approach li{margin:8px 0}.course-approach strong{font-weight:700}#meetbasisIntro:has(:is(#foundationApproach,#foundationKruin)[open]) .foundation-layout{display:block;overflow:auto}#meetbasisIntro:has(:is(#foundationApproach,#foundationKruin)[open]) .foundation-table{display:none}#meetbasisIntro:has(:is(#foundationApproach,#foundationKruin)[open]) .foundation-info{max-height:none!important;overflow:visible}.kruin-intro{font:16px/1.45 system-ui;margin:8px 0;color:#173b30}.kruin-intro>summary{cursor:pointer;min-height:44px;box-sizing:border-box;padding:10px 0;font-weight:700;display:list-item}.kruin-intro>p{margin:4px 0 12px!important}';document.head.append(style);
 window.ThreeBCourseApproach=Object.freeze({create,kruin});
})();
