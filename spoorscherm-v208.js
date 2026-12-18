/* ThreeBArrivalPolicy bundled source: BEGIN */
/* Display-only arrival proposals. Never changes the measured route or a table file. */
(function(root){
'use strict';
const settings=Object.freeze({showProposalsByDefault:true,maxExtrapolationSteps:1,closeModelSpreadBallWidths:.25,physicalErrorBound:null});
const families=['VIER','VIJF','ZES','ZEVEN','ACHT','NEGEN'],offsets=[-2,-1,0,1,2,3],finite=p=>p&&typeof p.value==='number'&&Number.isFinite(p.value),id=(family,n)=>family+(n?(n>0?'+':'')+n:''),family=track=>track.replace(/[+-]\d+$/,''),offset=track=>Number(track.match(/[+-]\d+$/)?.[0]||0);
function xy(p,g){const w=g.widthCm,h=g.heightCm,d=g.dotOffsetCm;return {west:{x:-d,y:(1-p.value/80)*h},oost:{x:w+d,y:p.value/80*h},noord:{x:p.value/40*w,y:-d},zuid:{x:(1-p.value/40)*w,y:h+d}}[p.band];}
function project(V,A,g){if(!finite(V)||!finite(A))return null;const p=xy(V,g),q=xy(A,g);if(!p||!q)return null;const vertical=['west','oost'].includes(A.band),axis=vertical?'x':'y',target={west:g.inset,oost:g.widthCm-g.inset,noord:g.inset,zuid:g.heightCm-g.inset}[A.band],dv=q[axis]-p[axis];if(!p||!q||Math.abs(dv)<1e-9)return null;const t=(target-p[axis])/dv,point={x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y)},first=xy(V,g),fromAxis=['west','oost'].includes(V.band)?'x':'y',fromTarget={west:g.inset,oost:g.widthCm-g.inset,noord:g.inset,zuid:g.heightCm-g.inset}[V.band],dt=q[fromAxis]-p[fromAxis];const u=(fromTarget-p[fromAxis])/dt,from={x:p.x+u*(q.x-p.x),y:p.y+u*(q.y-p.y)};let contact={...point,band:A.band};
if(A.band==='zuid'&&point.x<g.inset||A.band==='zuid'&&point.x>g.widthCm-g.inset){const band=point.x<g.inset?'west':'oost',x=band==='west'?g.inset:g.widthCm-g.inset,tt=(x-p.x)/(q.x-p.x);contact={x,y:p.y+tt*(q.y-p.y),band};}
const validFrom=from.x>=g.inset-1e-6&&from.x<=g.widthCm-g.inset+1e-6&&from.y>=g.inset-1e-6&&from.y<=g.heightCm-g.inset+1e-6,inside=validFrom&&point.x>=g.inset-1e-6&&point.x<=g.widthCm-g.inset+1e-6&&point.y>=g.inset-1e-6&&point.y<=g.heightCm-g.inset+1e-6;return {point,from,firstContact:contact,inside,validFrom};}
function linear(rows,side,n){const pts=rows.map(r=>[offset(r.track),r.route.romp[side].value]),mean=pts.reduce((a,p)=>a+p[0],0)/pts.length,y=pts.reduce((a,p)=>a+p[1],0)/pts.length,den=pts.reduce((a,p)=>a+(p[0]-mean)**2,0);return den?y+pts.reduce((a,p)=>a+(p[0]-mean)*(p[1]-y),0)/den*(n-mean):null;}
function describe(row,all){const pair=row.route?.romp||{},V=pair.from,A=pair.to,g=row.geometry,D=2*row.radiusCm,base={table:row.table,track:row.track,V:finite(V)?V.value:null,A:finite(A)?A.value:null,band:A?.band||null,point:null,displayable:false,kind:'missing',origin:'nog aanvullen',method:null,physicalErrorBound:null,fullTrackKnown:!row.excluded&&!row.unavailable};
if(row.rompPart){const estimated=[V,A].some(p=>p?.source==='estimate'),measured=V?.measurement===true&&A?.measurement===true;return {...base,point:{...row.rompPart.to},displayable:true,kind:estimated?'calculated':'source',origin:estimated?'bestaand rekenvoorstel':measured?'Kruinmeting':'Kruin-referentie',method:estimated?'bestaande extrapolatie':null,requiresTest:estimated};}
if(g&&finite(V)&&finite(A)){const p=project(V,A,g);if(p?.inside){const estimated=[V,A].some(v=>v.source==='estimate');return {...base,...p,displayable:true,kind:estimated?'calculated':'source',origin:estimated?'berekend voorstel':'bronwaarden V/A; aankomst berekend',requiresTest:estimated,isContact:true,fullTrackKnown:false};}if(p?.validFrom&&A.band==='zuid'&&!p.inside&&Math.min(Math.abs(p.point.x-g.inset),Math.abs(p.point.x-(g.widthCm-g.inset)))<=D&&p.firstContact.y>=g.inset&&p.firstContact.y<=g.heightCm-g.inset){return {...base,...p,displayable:true,kind:'corner',origin:'berekende hoekprojectie',method:'bestaande V/A verlengd tot Zuidniveau',requiresTest:true,isContact:false,fullTrackKnown:false};}}
if(!g)return base;
const f=family(row.track),n=offset(row.track),known=all.filter(r=>r.table===row.table&&family(r.track)===f&&r.rompPart&&finite(r.route?.romp?.from)&&finite(r.route?.romp?.to)&&r.route.romp.to.band===A?.band&&r.route.romp.from.band===V?.band&&r.route.romp.to.source!=='estimate');let candidates=[];
if(known.length>=2){const ns=known.map(r=>offset(r.track)),distance=Math.max(Math.min(...ns)-n,n-Math.max(...ns),0);if(distance<=settings.maxExtrapolationSteps){const v=finite(V)?V.value:linear(known,'from',n),a=finite(A)?A.value:linear(known,'to',n);if(Number.isFinite(v)&&Number.isFinite(a)){candidates.push({V:{band:V?.band||'oost',value:v},A:{band:A?.band||'zuid',value:a},refs:known.map(r=>r.track),method:'zelfde spoorreeks, lineair voorstel'});const sorted=known.slice().sort((a,b)=>Math.abs(offset(a.track)-n)-Math.abs(offset(b.track)-n)).slice(0,2);candidates.push({V:{band:V?.band||'oost',value:finite(V)?V.value:linear(sorted,'from',n)},A:{band:A?.band||'zuid',value:finite(A)?A.value:linear(sorted,'to',n)},refs:sorted.map(r=>r.track),method:'twee dichtste standen'});}}}
if(!candidates.length&&f==='NEGEN'&&n!==0){const b=all.find(r=>r.table===row.table&&r.track==='NEGEN');if(finite(b?.route?.romp?.from)&&finite(b?.route?.romp?.to))for(const donor of ['ZEVEN','ACHT']){const d0=all.find(r=>r.table===row.table&&r.track===donor),dn=all.find(r=>r.table===row.table&&r.track===id(donor,n));if([d0,dn].every(r=>finite(r?.route?.romp?.from)&&finite(r?.route?.romp?.to)&&r.route.romp.to.band==='zuid'))candidates.push({V:{band:'oost',value:b.route.romp.from.value+dn.route.romp.from.value-d0.route.romp.from.value},A:{band:'zuid',value:b.route.romp.to.value+dn.route.romp.to.value-d0.route.romp.to.value},refs:['NEGEN',donor,id(donor,n)],method:'NEGEN-basis met parallelverschil '+donor});}}
const valid=candidates.map(c=>({...c,p:project(c.V,c.A,g)})).filter(c=>c.p?.inside||c.p?.validFrom&&c.A.band==='zuid'&&Math.min(Math.abs(c.p.point.x-g.inset),Math.abs(c.p.point.x-(g.widthCm-g.inset)))<=D&&c.p.firstContact.y>=g.inset&&c.p.firstContact.y<=g.heightCm-g.inset);if(!valid.length)return {...base,reason:finite(A)?'A bekend; voor de bandbal ontbreekt nog V':'nog onvoldoende aankomstankers'};const v=valid.reduce((s,c)=>s+c.V.value,0)/valid.length,a=valid.reduce((s,c)=>s+c.A.value,0)/valid.length,p=project({band:valid[0].V.band,value:v},{band:valid[0].A.band,value:a},g),spread=Math.max(0,...valid.flatMap(c=>valid.map(d=>Math.hypot(c.p.point.x-d.p.point.x,c.p.point.y-d.p.point.y))));return {...base,...p,V:v,A:a,band:valid[0].A.band,displayable:true,kind:p.inside?'calculated':'corner',origin:p.inside?'berekend voorstel':'berekende hoekprojectie',method:valid.map(c=>c.method).join(' / '),references:[...new Set(valid.flatMap(c=>c.refs))],modelSpreadCm:valid.length>1?spread:null,modelMinX:Math.min(...valid.map(c=>c.p.point.x)),modelMaxX:Math.max(...valid.map(c=>c.p.point.x)),modelAgreement:valid.length>1&&spread<=D*settings.closeModelSpreadBallWidths?'dicht bijeen':'ruimer / nog toetsen',requiresTest:true,isContact:p.inside,inputBaseEstimated:f==='NEGEN',fullTrackKnown:false};}
function completeRows(source){const rows=source.slice();for(const table of ['klein','groot']){const sample=source.find(r=>r.table===table);for(const f of families)for(const n of offsets){const track=id(f,n);if(!rows.some(r=>r.table===table&&r.track===track))rows.push({table,track,geometry:sample?.geometry,radiusCm:sample?.radiusCm,journey:[],pattern:'LKL',source:'proposal',excluded:true,unavailable:'nog niet ingericht',route:{romp:{from:{band:'oost',value:null},to:{band:f==='VIER'?'west':'zuid',value:null}}}});}}return rows;}
function inventory(source){const rows=completeRows(source);return rows.map(row=>({...row,arrival:describe(row,rows)}));}
const api={settings,families,offsets,project,describe,inventory};if(typeof module==='object')module.exports=api;root.ThreeBArrivalPolicy=api;
})(typeof window==='undefined'?globalThis:window);
/* ThreeBArrivalPolicy bundled source: END */
window.THREEB_SYSTEM_GUIDE_HTML="<nav aria-label=\"Uitleg bij het meten\"><p><a data-system-lesson=\"13\" data-system-step=\"0\" href=\"?cursus=les&amp;les=13\">Lijnen · V, R en A</a></p><p><a data-system-lesson=\"13\" data-system-step=\"2\" href=\"?cursus=les&amp;les=13&amp;stap=2\">Hoe meet je een lijn?</a></p><p><a data-system-lesson=\"6\" href=\"?cursus=les&amp;les=6\">Aankomsten op ZUID</a></p><p><a data-system-lesson=\"8\" href=\"?cursus=les&amp;les=8\">Karkas</a></p><p><a data-system-lesson=\"2\" href=\"?cursus=les&amp;les=2\">Parallel · voorbeelden</a></p><p><a data-system-home href=\"?cursus=inhoud\">Jouw patrooncursus</a></p><p><a href=\"doc/instructeursplan.html?v=v208-r214\" target=\"_blank\" rel=\"noopener\">Instructeursplan · Kruin en gevorderde U</a></p></nav><p>Kopmeting en profielmal · later.</p>";
window.THREEB_RELEASE=Object.freeze({"version": "v208-r214", "date": "2026-12-17", "measurementVersion": "v208-r211", "channel": "production", "compatibilityBase": "v208-r15", "name": "De Waaier", "measurementRevision": "0fa077d2713c4ea145f18124ca580acd880830fe03ff731a46638d2f18a7e2cd", "appSourceCommit": "ab12dab18d7b983f2528b0291f38e7379abb1da9", "measurementReference": "test-Kruin", "measurementSourceDbSha": "12ba50dfc56df76793fb8b516ed49657c1cf470e", "testVersion": "v208-r214", "validationScope": "Focused current course, model, data-preservation and warm-cache checks; legacy suite debt recorded separately", "analyticsVersion": "gebruik-20261213.1"});
window.THREEB_DB_SOURCE=Object.freeze({"fingerprint": "d5d6ae4d05f9e7fe32d327af82b7199ca034381d9b3cb3b350984c2d62cbe2ca", "version": "v208-r107", "date": "2026-11-07"});
/* Display-only explanation of the current line; never creates measurement data. */
window.ThreeBLineBasis=(()=>{
  const names={neus:'Neus',kop:'Kop',nek:'Nek',romp:'Romp',kruis:'Kruis',been:'Been',hiel:'Hiel',voet:'Voet',teen:'Teen'};
  const finite=p=>p?.kind==='acquit'||typeof p?.value==='number'&&Number.isFinite(p.value);
  const modelPoint=p=>p&&(p.source==='estimate'||p.source==='parallel_translation'||p.rule==='cross_angle'||p.sourceConflict);
  const measuredPoint=p=>finite(p)&&!modelPoint(p)&&p.measurement===true;
  const recordedContact=p=>p&&!modelPoint(p)&&(p.calculationBasis==='measured_rail_contact'&&finite(p.observedContact)||p.inputMethod==='contact'&&p.contactCurrent!==false&&finite(p.manualContact));
  const contactEvidence=new WeakMap(),lineSignature=pair=>JSON.stringify([pair?.from,pair?.to]);
  function register(route,contacts={}){contactEvidence.set(route,Object.fromEntries(Object.entries(contacts).map(([key,contact])=>[key,{contact,signature:lineSignature(route[key])}])));return route;}
  function evidencePair(route,key){const pair=route?.[key],record=route&&contactEvidence.get(route)?.[key];return record&&record.signature===lineSignature(pair)?{...pair,R:record.contact}:pair;}
  const measuredSides=pair=>[measuredPoint(pair?.from)?'V':null,measuredPoint(pair?.to)?'A':null,measuredPoint(pair?.R)||[pair?.from,pair?.to].some(recordedContact)?'R':null].filter(Boolean);
  function describe(line,route=null){
    const {key,V,A}=line,label=line.label||names[key]||key,points=[V,A],calculated=p=>p&&(p.status==='calculated'||p.source==='automatic'||p.source==='estimate'||p.source==='parallel_translation'||p.calculationBasis||p.inputMethod==='contact');
    let kind,reason;
    if(line.available===false||!points.every(finite)){kind='missing';reason='Nog niet getekend · onvoldoende geldige lijnwaarden.';}
    else if(line.pendingSides?.some(side=>['V','A'].includes(side))){kind='input';reason='Voorvertoning van je invoer · nog niet bewaard of als meting bevestigd.';}
    else if(points.some(p=>p?.source==='estimate')){kind='estimate';reason='Rekenvoorstel · nog aan tafel toetsen.';}
    else if(key==='kruis'&&points.some(p=>p?.rule==='cross_angle')){kind='config';const angle=points.find(p=>Number.isFinite(p?.angleDeg))?.angleDeg;reason='Berekend uit Romp + '+(angle===undefined?'ingestelde hoek':new Intl.NumberFormat('nl-NL',{maximumFractionDigits:2}).format(angle)+'°')+' (config).';}
    else if(route&&drawing(route,key).kind==='measured'&&!line.calculatedOnly){kind='measured';reason=measuredSides(evidencePair(route,key)).join(' en ')+' gemeten; de bekende aansluiting legt de lijn vast. Geometrische omrekening verandert de meetgrondslag niet.';}
    else if(key==='kop'&&calculated(V)){kind='calculated';reason=A?.calculationBasis==='measured_rail_contact'?'Berekend uit gemeten bandcontact en Neus.':'Kop A '+(A?.measurement===true?'gemeten':calculated(A)?'berekend':'uit de meetbasis')+'; vertrek berekend uit Neus.';}
    else if(key==='nek'&&points.some(calculated)){kind='calculated';reason='Berekend tussen de bandballen van Kop en Romp.';}
    else if(['kruis','been','hiel','voet','teen'].includes(key)||line.calculatedOnly){kind='calculated';reason='Berekend vervolg · een meetwaarneming is een afzonderlijke controle en vervangt deze lijn niet automatisch.';}
    else if(key==='been'&&calculated(V)){kind='calculated';reason='Berekend uit Kruis en Been A'+(A?.measurement===true?' (gemeten).':calculated(A)?' (berekend).':' (bronwaarde; niet als meting bevestigd).');}
    else if(['hiel','voet','teen'].includes(key)&&points.some(calculated)){kind='model';reason='Berekend vervolg met ideale spiegeling (model).';}
    else if((key==='neus'?[A]:points).every(p=>p?.measurement===true)){kind='measured';reason='Getekend uit als meting bevestigde lijnwaarden.';}
    else if(points.some(calculated)){kind='calculated';reason='Getekend uit berekende lijnwaarden; geen afzonderlijke meting.';}
    else{kind='reference';reason='Getekend uit ingevoerde bronwaarden; meetbevestiging ontbreekt.';}
    if(line.terminal&&kind!=='missing')reason+=' Uitloop volgens patrooninstelling.';
    if(A?.sourceConflict)reason+=' Bronconflict bewaard; de getoonde lijn is berekend.';
    return {key,label,kind,reason};
  }
  // Provenance policy only: calculated geometry and stored measurements are untouched.
  function drawing(route,key){
    const pair=evidencePair(route,key),V=pair?.from,A=pair?.to;
    const direct=p=>finite(p)&&p?.source!=='estimate'&&p?.source!=='parallel_translation'&&(!['calculated'].includes(p?.status)||p?.measurement===true||p?.source==='user'||p?.status==='edited'||p?.calculationBasis==='measured_rail_contact'||p?.inputMethod==='contact');
    const enough=!!pair&&[V,A].every(finite),hasMeasurement=measuredSides(pair).length>0;
    const geometric=p=>finite(p)&&!modelPoint(p)&&(direct(p)||['karkas_contact','junction_edit','measured_rail_contact','anchor','retained_karkas_anchor'].includes(p.calculationBasis));
    const measuredPair=enough&&hasMeasurement&&[V,A].every(geometric);let model=false;
    if(key==='neus')model=!direct(A);
    else if(key==='romp')model=!measuredPair&&![V,A].every(direct);
    else if(key==='kop')model=(!measuredPair&&!direct(A))||drawing(route,'neus').model;
    else if(key==='nek')model=drawing(route,'kop').model||drawing(route,'romp').model;
    else if(key==='kruis')model=[V,A].some(p=>p?.rule==='cross_angle')||!direct(A)||drawing(route,'romp').model;
    else if(key==='been')model=!direct(A)||drawing(route,'kruis').model;
    else model=true;
    model=model||[V,A].some(modelPoint);
    const measured=enough&&!model&&hasMeasurement&&!['kruis','been','hiel','voet','teen'].includes(key);
    return {model,enough,kind:model?'model':measured?'measured':'derived',dash:model?'2 3':measured?'none':'10 5'};
  }
  function presentation(route,key,{viewer='user',basis:knownBasis=null}={}){
    const basis=knownBasis||drawing(route,key),pair=evidencePair(route,key),points=[pair?.from,pair?.to,pair?.R],user=p=>p&&(p.inputOwner==='user'||p.editOwner==='user'||p.source==='user'),own=points.some(p=>user(p)&&(measuredPoint(p)||recordedContact(p)));
    if(viewer==='kruin')return {...basis,opacity:1,presentation:'kruin'};
    if(own)return {...basis,opacity:1,presentation:'own'};
    if(points.some(user))return {...basis,dash:basis.dash==='none'?'10 5':basis.dash,opacity:.6,presentation:'unconfirmed'};
    const transferred=p=>p?.inputOwner==='transfer'&&p?.source==='kruin_transfer',hasTransfer=Object.values(route||{}).some(pair=>[pair?.from,pair?.to].some(transferred));
    if(points.some(transferred)||basis.model&&hasTransfer)return {...basis,model:true,dash:'2 3',opacity:.65,presentation:'derived'};
    return {...basis,dash:basis.model?'2 3':'4 4',opacity:.4,presentation:'reference'};
  }
  function control(host,table,refresh){
    host.replaceChildren();const label=document.createElement('label'),select=document.createElement('select');label.textContent='Tekening ';select.className='drawing-mode-select';select.setAttribute('aria-label','Tekening');select.append(new Option('Mijn metingen','measurements'),new Option('Toon rekenmodel','model'));select.value=window.ThreeBDrawingMode?.get(table)||'measurements';select.onchange=()=>{window.ThreeBDrawingMode?.set(table,select.value);refresh?.();};label.append(select);host.append(label);if(new URLSearchParams(location.hash.slice(1)).get('owner')!=='kruin'){const option=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.dataset.kruinLinesControl=table;check.checked=window.ThreeBKruinLines?.get(table)!==false;check.onchange=()=>{window.ThreeBKruinLines?.set(table,check.checked);refresh?.();};option.style.cssText='display:flex;align-items:center;gap:6px;min-height:44px';option.append(check,document.createTextNode('Toon Kruins lijnen'));host.append(option);}
  }
  function panel(host,lines,current,{owner='user',route:sourceRoute=null}={}){
    const route=sourceRoute||Object.fromEntries(lines.map(l=>[l.key,{from:l.V,to:l.A,R:l.R}]));
    host.replaceChildren();const selected=lines.find(l=>l.key===current),p=document.createElement('p');p.className='line-basis-current';
    if(selected){const item=describe(selected,route);p.textContent=item.label+' · '+(owner==='user'?(presentation(route,selected.key).presentation==='reference'?'Configuratielijn · nog geen eigen meting. ':presentation(route,selected.key).presentation==='unconfirmed'?'Eigen invoer · nog niet als eigen meting bevestigd. ':presentation(route,selected.key).presentation==='own'?'Eigen meting. ':''):'')+(selected.hiddenByMode?'Verborgen in Mijn metingen. ':'')+item.reason;p.dataset.basisKind=item.kind;host.append(p);}
    const details=document.createElement('details'),summary=document.createElement('summary'),ul=document.createElement('ul');summary.textContent='Waarom deze lijnen?';details.append(summary,ul);
    for(const line of lines){const item=describe(line,route),li=document.createElement('li');li.dataset.lineBasis=item.key;li.dataset.basisKind=item.kind;li.textContent=item.label+' · '+(line.hiddenByMode?'Verborgen in Mijn metingen. ':'')+item.reason;ul.append(li);}
    const a=document.createElement('a');a.href='doc/waardeherkomst.html?v=v208-r214'+(owner==='kruin'?'&owner=kruin':'')+'#twee-standen';a.target='_blank';a.rel='noopener';a.textContent='Uitleg · meten, berekenen en config';details.append(a);host.append(details);
  }
  return {describe,panel,drawing,presentation,control,register};
})();
/* Shared display provenance. Approval and technical pinning are not manual entry. */
const ThreeBValueOrigin=(()=>{
  function kind(p){
    if(!p||p.value===null||p.value===undefined||p.value===''||p.kind==='acquit')return 'unknown';
    if(['contact','derived_contact'].includes(p.inputMethod))return 'calculated';
    if(p.source==='estimate')return 'estimate';
    if(p.measurement===true||['user','measured','kruin_measured','kruin_manual'].includes(p.source))return 'manual';
    if(p.status==='calculated'||p.source==='automatic'||p.source==='user-approved-calculation'||p.calculationBasis==='retained_karkas_anchor')return 'calculated';
    if(p.status==='edited'||p.userAdjusted===true)return 'manual';
    return 'basis';
  }
  function label(p){return {manual:'Handmatig ingevoerd',calculated:'Berekend',estimate:'Berekend · schatting',basis:'Basiswaarde · niet als meting vastgelegd',unknown:'Geen waarde / vaste referentie'}[kind(p)];}
  function decorate(el,p){const k=kind(p);el.dataset.valueKind=k;el.style.fontWeight=k==='manual'?'800':'400';el.title=label(p);el.setAttribute('aria-description',label(p));}
  function editorOrigin(p,fallbackOwner=null){
    const k=kind(p),explicit=['user','kruin'].includes(p?.inputOwner)?p.inputOwner:['user','kruin'].includes(p?.editOwner)?p.editOwner:null;
    const owner=explicit||(/^(kruin)(_|$)/.test(p?.source||'')||p?.source==='measured'?'kruin':fallbackOwner),who=owner==='user'?'Eigen':owner==='kruin'?'Kruin':null;
    if(p?.kind==='acquit')return {kind:k,owner:null,label:'Vaste start',detail:'Vast vertrekpunt; geen ingevoerde lijnwaarde.'};
    if(k==='unknown')return {kind:k,owner:null,label:'Ontbreekt',detail:'Geen waarde vastgelegd.'};
    const text=k==='calculated'?'Berekend':k==='estimate'?'Schatting':who||(k==='manual'?'Invoer':'Basis');
    const status=k==='manual'?['Handmatig ingevoerd',p.measurement===true?'als meting vastgelegd':'meetstatus niet afzonderlijk bevestigd',p.status==='edited'||p.userAdjusted===true?'aangepast':null].filter(Boolean).join(' · '):label(p);
    return {kind:k,owner:owner||null,label:text,detail:k==='calculated'?'Door het systeem bepaald · geen nieuwe meting.':k==='estimate'?'Berekend op basis van een schatting · geen meting.':(who?who+' · ':'Herkomst niet afzonderlijk vastgelegd · ')+status};
  }
  function editorWeight(p,viewer='user'){const origin=editorOrigin(p,viewer==='kruin'?'kruin':null);return origin.kind==='manual'&&origin.owner===viewer?800:400;}
  return {kind,label,decorate,editorOrigin,editorWeight,weight:p=>kind(p)==='manual'?800:400};
})();
if(typeof window!=='undefined')window.ThreeBValueOrigin=ThreeBValueOrigin;
if(typeof module!=='undefined')module.exports=ThreeBValueOrigin;

/* LKL measurement workflow; other patterns keep their own framework. */
const ThreeBLklKarkas=(()=>{
  const origin=typeof ThreeBValueOrigin!=='undefined'?ThreeBValueOrigin:require('./Waardeherkomst.js');
  const known=p=>p&&p.value!==null&&p.value!==''&&Number.isFinite(Number(p.value));
  function entered(p,own=false){return known(p)&&(!own||p.inputOwner==='user'||p.inputOwner===undefined&&p.editOwner==='user')&&(origin.kind(p)==='manual'||p.inputMethod==='contact'&&p.contactCurrent!==false&&known(p.manualContact));}
  function status(lines,own=false){const by=Object.fromEntries(lines.map(l=>[l.key,l]));const checks={neus:by.neus?.contactValid!==false&&entered(by.neus?.A,own),kop:by.kop?.contactValid!==false&&entered(by.kop?.A,own),romp:by.romp?.contactValid!==false&&known(by.romp?.V)&&known(by.romp?.A)&&(entered(by.romp?.V,own)||entered(by.romp?.A,own))};return {checks,count:Object.values(checks).filter(Boolean).length,complete:Object.values(checks).every(Boolean)};}
  const routeStatus=route=>status(['neus','kop','romp'].map(key=>({key,V:route?.[key]?.from,A:route?.[key]?.to})),true);
  const anchors=[['neus','to'],['kop','to'],['romp','from'],['romp','to']];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const signature=route=>JSON.stringify([['start',route?.neus?.from?.kind,Number(route?.neus?.from?.offset)||0],...anchors.map(([line,side])=>[line,side,route?.[line]?.[side]?.band,route?.[line]?.[side]?.value])]);
  const routeKey=(table,track,direction='west')=>'omb:0:'+table+':'+track+(direction==='oost'?':oost':'');
  function kruinRoute(K,table,track,direction='west'){
    const spec=K.tracks?.[table]?.[track];if(!spec)return null;const r=clone(spec.linePoints||{});
    for(const [name,line,side] of [['neusA','neus','to'],['kopA','kop','to'],['rompV','romp','from'],['rompA','romp','to'],['beenA','been','to']])if(spec[name]&&!r[line]?.[side]){r[line]??={};r[line][side]=clone(spec[name]);}
    const own=K.startAcquitRoutes?.[routeKey(table,track,direction)]||K.startAcquitRoutes?.[routeKey(table,track)];for(const [line,pair] of Object.entries(own||{}))for(const side of ['from','to']){const p=pair[side];if(known(p)&&(p.userAdjusted||p.status==='edited'||p.source==='user')){r[line]??={};r[line][side]=clone(p);}}
    return r;
  }
  function validTransfer(state,K,key){const t=state.lklTransfers?.[key];if(!t||t.expired||!state.startAcquitRoutes?.[key])return false;const base=state.startAcquitRoutes?.[t.baseKey];if(!base||!routeStatus(base).complete||signature(base)!==t.baseSignature)return false;return signature(kruinRoute(K,t.table,t.baseTrack,t.direction))===t.kruinBaseSignature&&signature(kruinRoute(K,t.table,t.track,t.direction))===t.kruinTrackSignature;}
  function invalidateTransfers(state,K){for(const [key,t] of Object.entries(state.lklTransfers||{}))if(!validTransfer(state,K,key)){t.expired=true;if(state.startAcquitRoutes?.[key]){state.lklUserDrafts??={};state.lklUserDrafts[key]??=clone(state.startAcquitRoutes[key]);delete state.startAcquitRoutes[key];}}}
  const hasUserInput=route=>Object.values(route||{}).some(pair=>Object.values(pair||{}).some(p=>p&&typeof p==='object'&&(p.inputOwner==='user'||p.inputOwner===undefined&&(p.editOwner==='user'||p.editOwner!=='kruin'&&(p.source==='user'||p.status==='edited')))));
  function proposal(state,K,table,baseTrack,direction,calculate,valid){
    const baseKey=routeKey(table,baseTrack,direction),base=state.startAcquitRoutes?.[baseKey],kb=kruinRoute(K,table,baseTrack,direction);if(!base||!routeStatus(base).complete)throw Error('Bewaar eerst je eigen metingen van Neus, Kop en Romp voor dit basisspoor.');
    const result={table,baseTrack,baseKey,direction,baseSignature:signature(base),kruinBaseSignature:signature(kb),items:[]};
    for(const track of Object.keys(K.tracks?.[table]||{}).filter(k=>k.startsWith(baseTrack)&&/^[+-]\d+$/.test(k.slice(baseTrack.length))).sort((a,b)=>Number(a.slice(baseTrack.length))-Number(b.slice(baseTrack.length)))){
      const key=routeKey(table,track,direction),kv=kruinRoute(K,table,track,direction),item={track,key,available:false,kruinTrackSignature:signature(kv)};result.items.push(item);
      if(hasUserInput(state.lklUserDrafts?.[key])||hasUserInput(state.startAcquitRoutes?.[key])){item.reason='Eigen meetinvoer aanwezig; blijft behouden';continue;}
      const r=clone(base);let reason='';if(base.neus?.from?.kind==='acquit'&&kb?.neus?.from?.kind==='acquit'&&kv?.neus?.from?.kind==='acquit')r.neus.from={...clone(base.neus.from),offset:(Number(base.neus.from.offset)||0)+(Number(kv.neus.from.offset)||0)-(Number(kb.neus.from.offset)||0)};
      for(const [line,side] of anchors){const u=base[line]?.[side],a=kb?.[line]?.[side],b=kv?.[line]?.[side];if(![u,a,b].every(known)){reason='Kruinreferentie onvolledig; meet dit spoor zelf';break;}if(u.band!==a.band||a.band!==b.band){reason='Bandwissel: meet dit spoor zelf';break;}r[line][side]={...clone(u),band:b.band,value:u.value+(b.value-a.value),source:'kruin_transfer',status:'calculated',measurement:false,userAdjusted:true,inputOwner:'transfer',inputMethod:'transferred',manualContact:null,calculationBasis:'kruin_base_delta'};}
      if(reason){item.reason=reason;continue;}
      const a=kb?.been?.to,b=kv?.been?.to,u=base.been?.to;if([a,b,u].every(known)&&a.band===b.band&&u.band===a.band)r.been.to={...clone(u),value:u.value+(b.value-a.value),source:'kruin_transfer',status:'calculated',measurement:false,userAdjusted:true,inputOwner:'transfer',inputMethod:'transferred',manualContact:null,calculationBasis:'kruin_base_delta'};
      try{item.route=calculate(r,track);if(!valid(item.route))throw Error('Geen berekenbaar LKL-karkas');item.available=true;}catch(_){item.reason='Geometrie vraagt controle; meet dit spoor zelf';}
    }
    return result;
  }
  function accept(state,K,p){if(signature(state.startAcquitRoutes?.[p.baseKey])!==p.baseSignature||!routeStatus(state.startAcquitRoutes?.[p.baseKey]).complete||signature(kruinRoute(K,p.table,p.baseTrack,p.direction))!==p.kruinBaseSignature)throw Error('Je basis of de Kruinreferentie is gewijzigd. Bekijk een nieuw voorstel.');
    const items=p.items.filter(i=>i.available);for(const i of items){if(signature(kruinRoute(K,p.table,i.track,p.direction))!==i.kruinTrackSignature||hasUserInput(state.lklUserDrafts?.[i.key])||hasUserInput(state.startAcquitRoutes?.[i.key]))throw Error('Meetgegevens gewijzigd. Bekijk een nieuw voorstel.');}
    state.lklTransfers??={};for(const i of items){state.startAcquitRoutes[i.key]=clone(i.route);if(state.lklUserDrafts)delete state.lklUserDrafts[i.key];state.lklTransfers[i.key]={baseKey:p.baseKey,baseTrack:p.baseTrack,baseSignature:p.baseSignature,kruinBaseSignature:p.kruinBaseSignature,kruinTrackSignature:i.kruinTrackSignature,table:p.table,track:i.track,direction:p.direction,acceptedAt:new Date().toISOString()};}return items.length;
  }
  function prepareUserState(state,K,apply,fresh=false){
    state.lklUserDrafts??={};state.startAcquitRoutes??={};const copy=x=>JSON.parse(JSON.stringify(x));
    for(const [key,route] of Object.entries(state.startAcquitRoutes)){if(key.includes('ZESZEVEN'))continue;if(fresh){delete state.startAcquitRoutes[key];continue;}if(!routeStatus(route).complete&&!validTransfer(state,K,key)){state.lklUserDrafts[key]??=copy(route);delete state.startAcquitRoutes[key];}}
    invalidateTransfers(state,K);
    for(const [table,tracks] of Object.entries(state.data||{}))for(const [track,route] of Object.entries(tracks)){
      if(track.startsWith('ZESZEVEN'))continue;const key='omb:0:'+table+':'+track;
      if(!fresh&&hasUserInput(route)&&!state.startAcquitRoutes[key]){if(routeStatus(route).complete)state.startAcquitRoutes[key]=copy(route);else state.lklUserDrafts[key]??=copy(route);}
      apply(route,K.tracks?.[table]?.[track]);
      for(const pair of Object.values(route||{}))if(pair&&typeof pair==='object')for(const [side,p] of Object.entries(pair))if(p&&typeof p==='object')pair[side]={...p,inputOwner:'kruin'};
    }
    for(const [table,tracks] of Object.entries(state.variantData||{}))for(const [track,route] of Object.entries(tracks))if(!track.startsWith('ZESZEVEN')){const key='omb:0:'+table+':'+track;if(!fresh&&!state.startAcquitRoutes[key]&&hasUserInput(route))state.lklUserDrafts[key]??=copy(route);delete tracks[track];}
  }
  const instructions={
    neus:'1. Kies je patroon en tafel, bijvoorbeeld VIJF · Klein. Het vertrek is bekend. 2. Kijk in de gespeelde Neuslijn en bepaal A op de stiplijn. 3. Voer A in: de app berekent R. Meet je praktisch liever R, voer dat contact in; de app rekent de bijbehorende A uit. Een getekende basiswaarde is nog geen eigen meting.',
    kop:'1. Volg de gespeelde Kop en kijk in die lijn. 2. Bepaal Kop A op de noordelijke stiplijn en voer A in. 3. De app berekent het bandcontact R; Kop V blijft eveneens berekend. Praktisch alternatief: meet R met pionnen op de noordbandrand. De pion die loodrecht omvalt, markeert het contact. Voer R in; de app rekent de bijbehorende lijnwaarden uit. A en R zijn twee invoerwegen voor dezelfde Kop.',
    romp:'Je afstoot levert de werkelijk gespeelde Romplijn. Kijk vanaf het bekende kijkpunt A bij de zuidband in de verwachte lijn en zie de bal aankomen vanaf Romp V op de oostelijke stiplijn. Voer het waargenomen V in; met het bekende A berekent de app R. Je hoeft R dan niet nog eens te meten. Wijkt je kijkpunt af, leg dat vast als A. Je kunt R ook afzonderlijk meten.'
  };
  function applyCourse(c){
    const prior=c?.explanation?.levels?.find(l=>l.key==='LKL')?.slides?.find(s=>s.key==='lesson-five-goal');
    if(prior?.text?.nl?.includes('Les 2 werkt terug vanaf een vaste Romp Oost 30 → Zuid 30 op Klein: eerst Rood, dan bal 1, daarna de gegeven Neus ter controle. De vaste oefenwaarden wijzigen mijn eigen metingen niet.'))prior.text.nl=prior.text.nl.replace('Les 2 werkt terug vanaf een vaste Romp Oost 30 → Zuid 30 op Klein: eerst Rood, dan bal 1, daarna de gegeven Neus ter controle. De vaste oefenwaarden wijzigen mijn eigen metingen niet.','Les 2 werkt terug vanaf de Romp van hetzelfde gemeten VIJF: eerst Rood, dan bal 1, daarna de Neus ter controle. Les 3 vergelijkt VIJF−1, +1, +2 en +3, ook via hun aankomsten. Les 4 herhaalt of bal 1 op hetzelfde spoor ligt als Rood. Naar tafel en Terug naar mijn les houden dezelfde tekening en stap vast. Na deze VIJF-reeks vormt de waaier de brug naar ZES en volgende basissporen.');
    if(!c||c.__lklMeasurementCourse==='1.9')return;c.__lklMeasurementCourse='1.9';
    if(c.editor)c.editor.lklBasicParts=['neus','kop','romp'];if(c.speedProfiles?.lkl)c.speedProfiles.lkl.framework=['neus','romp'];
    const course=c.explanation;if(!course)return;course.previousCardsLklMeasurements={};course.updated='2026-11-01';course.version='1.9';
    if(course.glossary?.karkas)course.glossary.karkas.text={nl:'Bij LKL is het zichtbare karkas Neus en Romp. Eerst herken je deze twee lijnen en de posities van Rood en bal 1. In een latere meetles onderzoek je wat je eigen afstoot doet: waar ligt mijn Kop A? Voor een complete eigen meetbasis zijn Neus, Romp en aanvullend Kop R of A nodig. Neus en Romp alleen bepalen Kop niet eenduidig: ook Kop R of A moet gemeten en ingevoerd zijn. Kop V is altijd berekend. Pas met meetgegevens voor alle drie is de eigen meetbasis compleet. Andere patronen worden daarna afzonderlijk onderzocht.',en:'The visible LKL framework is Nose and Body. Your own Head A is measured in a later lesson. A complete personal calibration also requires Head R or A. Head R or A must be measured; Head V is calculated. All three require entered measurements. Other patterns are researched separately.'};
    if(course.glossary?.hiel)course.glossary.hiel.text={nl:'De lijn na Been. LKL stopt op half Been. De zesbander eindigt na de hele Beenlijn; de zevenbander na de Hiel. Een eventuele extra uitloop van de zevenbander is instelbaar. Een harder lopende bal hoort bij het afzonderlijke patroon 6–7 banden met eigen meetwaarden, niet bij een verlengde LKL-baan. De animatie berekent geen snelheidsovergang.',en:'The line after Leg. The LKL course runs out halfway along Leg. A harder-running ball uses the separate 6–7-cushion pattern with its own measurements, not an extended LKL route.'};
    if(course.glossary?.kop)course.glossary.kop.text={nl:instructions.kop,en:'Head V is calculated. Measure Head R with cushion-edge markers and calculate A, or sight along Head V–A and enter A to calculate R.'};
    const changes={
      'lesson-five-goal':['Start met LKL · lijn na lijn','Ik volg de bal altijd in dezelfde volgorde: Neus → Kop → Nek → Romp → Kruis → Been. Bij LKL volgt uitloop tot half Been; een harder lopende bal hoort bij het afzonderlijke patroon 6–7 banden. Eerst de Neus, daarna pas de Kop, daarna de Nek enzovoort. Geen keuzevragen of willekeurige lijnkeuze. De bal rolt langs de actieve lijn; ik kan pauzeren, herhalen en naar de vorige of volgende stap. Les 1 volgt VIJF voorwaarts. Les 2 werkt terug vanaf de Romp van hetzelfde gemeten VIJF: eerst Rood, dan bal 1, daarna de Neus ter controle. Les 3 vergelijkt VIJF−1, +1, +2 en +3, ook via hun aankomsten. Les 4 herhaalt of bal 1 op hetzelfde spoor ligt als Rood. Naar tafel en Terug naar mijn les houden dezelfde tekening en stap vast. Na deze VIJF-reeks vormt de waaier de brug naar ZES en volgende basissporen. Eigen metingen en mijn Kop A komen later. Schuivende bal is voor het latere Pro-niveau.','Start with LKL and one base track, for example FIVE on Small. Enter measurements for Nose, Head and Body before the framework is complete. Other patterns follow later.'],
      'lesson-framework':['Lijn na lijn · het karkas Neus en Romp','Ik volg eerst Neus, Kop, Nek, Romp, Kruis en Been. LKL loopt uit tot half Been; harder gaat naar het afzonderlijke patroon 6–7 banden. De bal bouwt het spoor in die vaste volgorde op, zonder keuzevragen. Het karkas is wat je ziet: Neus en Romp. Herken eerst op welk spoor Rood ligt en of bal 1 op de bijbehorende Neus ligt. Daar komt later bij wat je doet: je eigen afstoot en de vraag waar jouw Kop A ligt. Voor een complete eigen meetbasis zijn Neus, Romp en aanvullend Kop R of A nodig. Meet eerst de gekozen basislijn op je tafel en voer de meetgegevens van alle drie in. Kop V voert je niet in: die wordt berekend. Voor Kop meet je R of A. Voor de Romp observeert je je eigen afstoot: meet V langs het bekende kijkpunt A, dan berekent de app R; een aparte R-meting is dan niet nodig. Het gaat om je eigen waarnemingen; de Kruinwaarden zijn het startvoorbeeld. Je mag tussentijds bewaren als concept. Zolang je eigen metingen van alle drie niet compleet zijn, blijft Kruin voor dit spoor actief.','LKL requires measured Nose, Head and Body. Head V is calculated; measure Head R or A. Observe Body V from the known viewing point A to calculate R; a separate R measurement is not required. Only your own recorded measurements complete the User framework. Partial work is saved as a draft while Kruin remains active.'],
      'lesson-head-measure':['Latere meetles · waar ligt mijn Kop A?','Het zichtbare karkas is Neus en Romp. Nu onderzoek je wat je eigen afstoot doet: waar ligt mijn Kop A op de noordelijke stiplijn? Tot die eigen meting bekend is, blijft Kruins Kop het aangegeven uitgangspunt. '+instructions.kop,'Measure Head R with markers on the north cushion edge: the marker falling perpendicular to the cushion identifies the contact. Enter R to calculate A. Alternatively walk alongside and sight along Head V–A, enter A to calculate R. Head V is always calculated.'],
      'lesson-record-body':['Romp meten · kijken vanaf de zuidband',instructions.romp,'Your shot supplies the actual Body line. Observe Body V on the east diamond line from the known viewing point A at the south cushion. Enter V to calculate R with that known A; no separate R measurement is required. Record A if the viewing point changes.'],
      'lesson-neck-departure':['Eigen meetbasis compleet? Dan de afgeleide waarden','Controleer de meetgegevens van Neus, Kop en Romp. Zonder Kop R of A ontbreekt een meetanker, ook als de app al een voorbeeld tekent. Met de complete meetgegevens berekent de app onder meer Kop V en de Nek-waarden. Handmatige invoer staat vet; berekende waarden normaal. De lijnen delen steeds dezelfde bandbal.','Check measurements for Nose, Head and Body. Without Head R or A an anchor is missing, even if an example is drawn. Complete measurements determine Head V and Neck values. Manual input is bold; calculated values are regular.'],
      'lesson-five-finish':['LKL · is je eigen meetbasis compleet?','Controleer op de basislijn: Neus gemeten, Kop R of A gemeten, je Romp V gemeten vanuit bekend kijkpunt A (of je gemeten R ingebracht). Kop V blijft berekend. Bewaar het spoor en herhaal de stoot aan tafel. Vergelijk de meting, de getekende lijn en de herkomstmarkering. Als deze werkwijze goed werkt, onderzoeken we andere patronen afzonderlijk.','Check the base track: measured Nose, measured Head R or A, and your measured Body V with known viewing point A, or your measured R. Head V remains calculated. Save and repeat on the real table before extending to other patterns.']
    };
    changes['lesson-roll-at-first']=['Romp waarnemen · je afstoot',instructions.romp,'Observe your actual shot from the known viewing point A at the south cushion. Record Body V at the east diamond line; calculate R with known A.'];
    changes['lesson-repeat-body']=['Herhaal de metingen van je karkas','Herhaal dezelfde LKL-basislijn vanuit dezelfde startpositie en met zo gelijk mogelijke afstoot. Controleer Neus, meet Kop R of A en observeer je Romp V vanaf het bekende kijkpunt A. Vergelijk de werkelijk gespeelde lijnen met de ingevoerde meetgegevens. Berekende waarden hoef je niet opnieuw als losse metingen in te voeren.','Repeat the same LKL base track from the same start with comparable shots. Check Nose, measure Head R or A, and observe Body V from known viewing point A. Compare actual lines with the recorded measurements.'];
    const lklLevel=(course.levels||[]).find(l=>l.key==='LKL');if(lklLevel&&!lklLevel.slides.some(s=>s.key==='lesson-kruin-transfer'))lklLevel.slides.push({key:'lesson-kruin-transfer',title:{nl:'Na je basis · één vervolg kiezen',en:'After your base · transfer Kruin’s measured +/− series'},text:{nl:'Meet eerst je eigen LKL-basis, bijvoorbeeld VIJF op Klein: Neus, Kop en Romp. Tot je eigen verplichte meetinvoer compleet is, blijft de Kruinconfiguratie voor dat spoor gelden. Kruin heeft ook de +/−-sporen uitgemeten. Met Kruin VIJF, Kruin VIJF+2 en jouw gemeten VIJF berekent de app een voorstel voor jouw VIJF+2: jouw basis plus het gemeten verschil bij Kruin. Kies één vervolg: bijvoorbeeld VIJF+1 laten uitrekenen of een zelfgekozen spoor meten. Bekijk het voorstel en neem alleen dat spoor over. Een berekend spoor is afgeleid uit je basis en Kruins meetserie; het is geen nieuwe eigen meting. Eén vervolg per tafelbezoek is genoeg; je kunt later een ander spoor, korte of lange Neus kiezen. Wil je meer weten, kies dan gericht extra metingen. Bestaande eigen meetinvoer wordt niet vervangen. Bij ontbrekende referenties of een bandwissel vraagt het voorstel om een eigen meting. Verander je later je basis, dan moet je het voorstel opnieuw beoordelen.',en:'First measure your own LKL base: Nose, Head and Body. Until complete, Kruin remains active. Kruin has measured the +/− tracks. Review and explicitly accept a proposal: your base plus Kruin’s measured difference. Transferred values are derived, not new personal measurements. Inspect arrivals first and optionally add targeted tests. Existing personal measurements are preserved; changed bases require a new proposal.'},image:{source:'text'}});
    const routeCard=(course.levels||[]).find(l=>l.key==='LKL')?.slides?.find(s=>s.key==='route-names-three-minus-plus');if(routeCard)changes[routeCard.key]=[routeCard.title.nl,routeCard.text.nl.replace('LKL gebruikt Neus–Romp als karkas.','LKL gebruikt Neus en Romp als zichtbaar karkas; Kop R of A is een aanvullende meting voor je eigen verloop.'),routeCard.text.en.replace('LKL uses the Nose–Body framework.','LKL uses the measured Nose–Head–Body framework.')];
    for(const level of course.levels||[])if(level.key==='LKL')for(const slide of level.slides||[]){const change=changes[slide.key];if(!change)continue;course.previousCardsLklMeasurements[slide.key]=JSON.parse(JSON.stringify(slide));slide.title={...slide.title,nl:change[0]};slide.text={nl:change[1],en:change[2]};if(['lesson-framework','lesson-five-finish'].includes(slide.key)&&slide.image)slide.image.parts=['neus','romp'];if(slide.key==='lesson-five-goal'&&slide.image)slide.image.parts=['neus'];if(['lesson-roll-at-first','lesson-repeat-body'].includes(slide.key)&&slide.image)delete slide.image.measurement;if(slide.key==='lesson-head-measure'&&slide.image){slide.image.parts=['neus','kop'];delete slide.image.measurement;}}
  }
  return {status,entered,routeStatus,prepareUserState,kruinRoute,signature,validTransfer,invalidateTransfers,proposal,accept,instructions,applyCourse};
})();
if(typeof window!=='undefined')window.ThreeBLklKarkas=ThreeBLklKarkas;
if(typeof module!=='undefined')module.exports=ThreeBLklKarkas;

/* qrcode-generator 1.4.4 (npm), MIT
MIT License

Copyright (c) 2009 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
IN THE SOFTWARE.
*/
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

/* A small, allowlisted view snapshot. No measurements, files, tokens or account state. */
window.ThreeBMobileView=(()=>{
  const enums={t:['klein','groot','beide'],e:['klein','groot'],s:['tables','balls','tracks'],p:['lkl','sixSeven','vrij'],d:['west','oost'],f:['parallel','waaier'],w:['whole','line','arrivals','bandballs']};
  function clean(raw){if(!raw||raw.v!==1)return null;const out={v:1};for(const [key,values]of Object.entries(enums)){if(!values.includes(raw[key]))return null;out[key]=raw[key];}if(typeof raw.k!=='string'||!/^[-A-Z0-9_+]{1,40}$/.test(raw.k)||typeof raw.r!=='boolean'||!Number.isInteger(raw.n)||raw.n<0||raw.n>6)return null;out.k=raw.k;out.r=raw.r;out.n=raw.n;return out;}
  function encode(raw){const value=clean(raw);if(!value)throw Error('Ongeldige tafel-view.');return btoa(JSON.stringify(value)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
  function decode(value){try{if(typeof value!=='string'||value.length>1800||!/^[A-Za-z0-9_-]+$/.test(value))return null;return clean(JSON.parse(atob(value.replace(/-/g,'+').replace(/_/g,'/'))));}catch(_){return null;}}
  function image(url){const code=qrcode(0,'M');code.addData(url);code.make();return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(code.createSvgTag({cellSize:5,margin:20,scalable:true}));}
  function link(url,view){const target=new URL(url);const hash=new URLSearchParams(target.hash.slice(1));hash.set('tableView',encode(view));target.hash=hash.toString();return target.href;}
  function qrPage(){const raw=new URLSearchParams(location.hash.slice(1)).get('tableView'),view=decode(raw);if(!view)return;const open=document.querySelector('a[href*="open.html"]'),img=document.querySelector('img');if(!open||!img)return;open.href=link(open.href,view);img.src=image(open.href);img.alt='QR-code met de gekozen tafel-view';const p=document.createElement('p');p.textContent='Deze QR neemt tafelkeuze, spoor en schaal mee. Metingen en toegangstokens worden niet verstuurd.';document.body.append(p);}
  return {clean,encode,decode,image,link,qrPage};
})();

/* Physical phone testing: show the project's published QR, without changing app state. */
if(typeof window!=='undefined'){
  window.installMobileTestQr=function({button,imageUrl,testUrl,qrPageUrl,getView}){
    if(!button)return;
    let dialog=document.getElementById('mobileQrDialog');
    if(!dialog){
      const style=document.createElement('style');style.textContent='#mobileQrDialog{width:min(94vw,440px);max-height:92dvh;box-sizing:border-box;overflow:auto;padding:16px;border:1px solid #82958b;border-radius:12px;background:#fff;color:#142e24;font:16px system-ui;text-align:center}#mobileQrDialog::backdrop{background:#0006}#mobileQrDialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}#mobileQrDialog h2{font:700 20px system-ui;margin:0}#mobileQrDialog button{min-width:44px;min-height:44px;font:20px system-ui;color:#142e24;background:#f1f5f2;border:1px solid #82958b;border-radius:6px}#mobileQrDialog img{display:block;width:100%;height:auto;max-width:410px;margin:12px auto;background:#fff}#mobileQrDialog p{font:14px/1.4 system-ui;margin:10px 0}#mobileQrDialog a{color:#1552a0;text-decoration:underline}';document.head.append(style);
      dialog=document.createElement('dialog');dialog.id='mobileQrDialog';dialog.setAttribute('aria-labelledby','mobileQrTitle');
      const header=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.id='mobileQrTitle';title.textContent='Test op je telefoon';close.type='button';close.textContent='×';close.setAttribute('aria-label','QR sluiten');close.onclick=()=>dialog.close();header.append(title,close);
      const img=document.createElement('img');img.id='mobileViewQrImage';img.src=imageUrl;img.alt='QR-code om dit project op je telefoon te openen';
      const instruction=document.createElement('p');instruction.textContent='Scan met de camera van je telefoon. Test staand én liggend.';
      const links=document.createElement('p'),large=document.createElement('a'),open=document.createElement('a');large.id='mobileViewQrLarge';large.href=qrPageUrl;large.textContent='QR groot openen';large.target='_blank';large.rel='noopener';open.id='mobileViewQrOpen';open.href=testUrl;open.textContent='Open de site';open.target='_blank';open.rel='noopener';links.append(large,document.createTextNode(' · '),open);
      const note=document.createElement('p');note.id='mobileViewQrNote';note.textContent='De QR opent de site; eigen gegevens en instellingen worden niet automatisch overgenomen.';
      dialog.append(header,instruction,img,links,note);document.body.append(dialog);
    }
    button.textContent='QR · Test op telefoon';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','mobileQrDialog');button.onclick=()=>{if(getView){try{const view=getView(),url=window.ThreeBMobileView.link(testUrl,view),page=new URL(qrPageUrl);page.hash=new URLSearchParams({tableView:window.ThreeBMobileView.encode(view)}).toString();dialog.querySelector('#mobileViewQrImage').src=window.ThreeBMobileView.image(url);dialog.querySelector('#mobileViewQrOpen').href=url;dialog.querySelector('#mobileViewQrLarge').href=page.href;dialog.querySelector('#mobileViewQrNote').textContent='Deze mobiele test neemt de huidige tafel-view over: tafelkeuze, spoor en schaal. De indeling past zich aan je telefoon aan. Metingen en toegangstokens worden niet verstuurd; gebruik dezelfde meetbasis op beide apparaten.';}catch(e){dialog.querySelector('#mobileViewQrImage').src=imageUrl;dialog.querySelector('#mobileViewQrOpen').href=testUrl;dialog.querySelector('#mobileViewQrLarge').href=qrPageUrl;dialog.querySelector('#mobileViewQrNote').textContent='De tafel-view kon niet worden meegenomen. Deze QR opent alleen de site, zonder je huidige tafel-view.';if(!dialog.open)dialog.showModal();return;}}if(!dialog.open)dialog.showModal();};
  };
  const script=document.currentScript;
  if(script?.dataset.testUrl){
    const setup=()=>{const button=document.createElement('button');button.id='openMobileQr';button.type='button';button.style.cssText='position:fixed;right:12px;top:12px;z-index:3000;min-height:44px;padding:8px 14px;border:1px solid #82958b;border-radius:8px;background:white;color:#142e24;font:700 15px system-ui';document.body.append(button);window.installMobileTestQr({button,imageUrl:new URL(script.dataset.qrImage,script.src).href,testUrl:script.dataset.testUrl,qrPageUrl:new URL(script.dataset.qrPage,script.src).href});};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
  }
}

/* Test release freshness, separate from the SQLite blob revision. No automatic reload. */
(() => {
 'use strict';let last=null,pending;
 const latestUrl=()=>{const u=new URL('open.html',location.href);if(new URLSearchParams(location.search).get('mode')==='user')u.searchParams.set('mode','user');u.hash=location.hash;return u.href;};
 function paint(){if(!document.body)return;let box=document.getElementById('testUpdateNotice');if(last?.ok){box?.remove();return;}if(!last)return;if(!box){box=document.createElement('section');box.id='testUpdateNotice';box.setAttribute('role','alert');box.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:7000;max-width:760px;margin:auto;padding:12px;box-sizing:border-box;background:#fff0c2;color:#142e24;border:2px solid #a66b14;border-radius:8px;font:15px/1.4 system-ui;box-shadow:0 3px 16px #0004';const text=document.createElement('span');text.className='version-message';const button=document.createElement('button');button.type='button';button.textContent='Nieuwste versie openen';button.style.cssText='min-height:44px;margin:8px 0 0;padding:8px';button.onclick=()=>{if(window.hasThreeBSpoorChanges?.()&&!confirm('Nieuwste versie openen? Invoer die nog niet is bewaard kan verloren gaan.'))return;location.assign(latestUrl());};box.append(text,document.createElement('br'),button);document.body.append(box);}box.querySelector('.version-message').textContent=last.message;}
 async function check(){if(!(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS))return {ok:true};if(pending)return pending;pending=(async()=>{const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);try{const u=new URL('RELEASE.json',location.href);u.searchParams.set('check',String(Date.now()));const response=await fetch(u,{cache:'no-store',credentials:'omit',signal:abort.signal});if(!response.ok)throw Error();const release=await response.json();if(!/^v\d+-r\d+$/.test(release.version))throw Error();const current=window.THREEB_RELEASE?.version;last={ok:release.version===current,version:release.version,message:release.version===current?'':'Deze tab gebruikt '+current+'; op de website staat '+release.version+'. Bewaren op GitHub is geblokkeerd. Je werk blijft behouden; open de nieuwste versie.'};}catch(_){last={ok:false,message:'De actuele appversie kan niet worden gecontroleerd. Bewaren op GitHub is tijdelijk geblokkeerd; je werk blijft behouden. Controleer de verbinding en probeer opnieuw.'};}finally{clearTimeout(timer);pending=null;}paint();return last;})();return pending;}
 async function assertCurrent(){const result=await check();if(!result.ok)throw Object.assign(Error(result.message),{stale:true});}
 window.ThreeBReleaseGuard={check,assertCurrent,get status(){return last;}};
 const init=()=>{if(!(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS))return;const u=new URL(location.href);if(window.THREEB_TEST_ENVIRONMENT&&(u.searchParams.has('v')||u.searchParams.has('_refresh'))){u.searchParams.delete('v');u.searchParams.delete('_refresh');history.replaceState(history.state,'',u.href);}setTimeout(()=>{if(document.body.classList.contains('database-not-open')){const style=document.createElement('style');style.textContent='body.test-status-hidden #testEnvironmentBanner{display:none!important}';document.head.append(style);document.body.classList.add('test-status-hidden');document.documentElement.style.setProperty('--threeb-test-banner-height','0px');}},7000);check();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();window.addEventListener('focus',()=>{if(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS)check();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS))check();});
})();

/* Fixed private SQLite endpoint; token stays in this page's memory only. */
(() => {
 'use strict';
 const endpoint='https://api.github.com/repos/kruin/3b-kruin-beheer/contents/Kruinconfig.sqlite3',limit=32*1024*1024;let token='';
 const fail=(message,status)=>Object.assign(Error(message),{status});
 async function request(method='GET',body,raw=false){
  if(!token)throw fail('Verbind eerst met GitHub via je toegangstoken.',401);
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),30000);
  try{const r=await fetch(endpoint+(method==='GET'?'?ref=main':''),{method,headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:'omit',cache:'no-store',redirect:'error',signal:abort.signal});
   if(!r.ok){if(r.status===401)token='';throw fail(r.status===401?'GitHub-toegang verlopen of ongeldig. Verbind opnieuw.':r.status===403?'GitHub weigert toegang. Controleer repositorykeuze, Contents: Read and write en eventuele token-goedkeuring.':r.status===404?'Private database niet toegankelijk. Controleer eigenaar en repositorykeuze van je token.':[409,422].includes(r.status)?'GitHub is intussen gewijzigd. Er is niets overschreven. Open eerst de actuele GitHub-versie.':'GitHub-aanvraag mislukt ('+r.status+').',r.status);}
   return raw?new Uint8Array(await r.arrayBuffer()):await r.json();
  }catch(e){if(e.status)throw e;throw fail('GitHub niet bereikbaar. Controleer je verbinding en probeer opnieuw.',0);}finally{clearTimeout(timer);}
 }
 const decode=text=>Uint8Array.from(atob(text.replace(/\s/g,'')),c=>c.charCodeAt(0));
 const encode=bytes=>{let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(text);};
 const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 async function read(){const info=await request();if(!info.sha||info.type!=='file'||info.size>limit)throw fail('GitHub-bestand ontbreekt of is groter dan 32 MB.',0);const bytes=info.encoding==='base64'&&info.content?decode(info.content):await request('GET',null,true);if(bytes.length>limit)throw fail('GitHub-bestand is groter dan 32 MB.',0);return {bytes,sha:info.sha};}
 async function write(bytes,sha,message){
  await window.ThreeBReleaseGuard?.assertCurrent();
  const current=await read();if(equal(current.bytes,bytes))return {...current,verified:true};
  if(current.sha!==sha)throw fail('GitHub is intussen gewijzigd. Je werk is behouden; er is niets overschreven. Open eerst de actuele GitHub-versie.',409);
  try{const result=await request('PUT',{message,content:encode(bytes),sha,branch:'main'});if(!result.content?.sha)throw fail('GitHub-bevestiging ontbreekt.',0);return {sha:result.content.sha,commit:result.commit?.sha,verified:true};}
  catch(error){if(error.status)throw error;try{const actual=await read();if(equal(actual.bytes,bytes))return {...actual,verified:true};}catch(_){}error.uncertain=true;error.message='Uitkomst GitHub-bewaring onbekend. Je wijzigingen zijn lokaal behouden. Verbind opnieuw om de GitHub-versie te controleren; niet blind opnieuw uploaden.';throw error;}
 }
 window.ThreeBGitHub={async connect(value){token=String(value||'').trim();try{return await read();}catch(e){token='';throw e;}},read,write,disconnect(){token='';},get connected(){return Boolean(token);}};
})();

/* Owner-only SQLite file workspace. No server, credentials, or database upload. */
(() => {
  'use strict';
  const key='3b-canonical-west-v2',clone=x=>JSON.parse(JSON.stringify(x)),parts=['neus','kop','nek','romp','kruis','been','hiel','voet','teen'],bands=['west','noord','oost','zuid'],arrivals=['west','noord','oost','zuid','west','oost','noord','zuid','west'];
  const fields={band:'band',value:'waarde',kind:'kind',status:'status',source:'herkomst',userAdjusted:'bewerkt',measurement:'meting',calculationBasis:'berekenbasis'};
  let sql,db,record,store,busy=false,contentFingerprint=null;
  const enabled=()=>Boolean(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS)&&new URLSearchParams(location.hash.slice(1)).get('owner')==='kruin';
  const ready=()=>sql??=window.initSqlJs();
  const rows=(query,args=[])=>{const s=db.prepare(query);try{s.bind(args);const out=[];while(s.step())out.push(s.getAsObject());return out;}finally{s.free();}};
  const setting=name=>rows('SELECT waarde FROM instellingen WHERE sleutel=?',[name])[0]?.waarde;
  const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
  async function storage(){if(store)return store;store=await new Promise((ok,no)=>{const r=indexedDB.open('3b-sqlite-workspace:'+location.pathname,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('Werkbestandopslag is niet beschikbaar.'));});return store;}
  async function get(){const s=await storage();return new Promise((ok,no)=>{const r=s.transaction('files').objectStore('files').get('active');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
  async function put(value,archive,context={}){const s=await storage();return new Promise((ok,no)=>{const t=s.transaction('files','readwrite'),o=t.objectStore('files');if(archive){const createdAt=new Date().toISOString(),backupName=window.ThreeBVersionSafety?.filename({tableName:'Kruin-db',createdAt,appVersion:window.THREEB_RELEASE?.version,context:{table:context.table||'alle-tafels',direction:'west-oost',track:context.track||'alle-sporen'}},'sqlite3','reserve-'+(context.reason||'werkbestand'))||'Kruin-db_'+Date.now()+'.sqlite3';o.put({...archive,backupName,backupCreatedAt:createdAt},'archive:'+Date.now()+':'+crypto.randomUUID());}value?o.put(value,'active'):o.delete('active');t.oncomplete=ok;t.onerror=()=>no(Error('Werkdatabase kon niet duurzaam in de browser worden opgeslagen. Download je bestaande bestand.'));t.onabort=()=>no(Error('Databaseopslag afgebroken.'));});}
  function validate(){if(rows('PRAGMA quick_check')[0]?.quick_check!=='ok')throw Error('SQLite-bestand is beschadigd.');for(const name of ['basissen','instellingen','sporen','lijnpunten','menu','patronen','neuscorrectie','overzichten'])if(!rows("SELECT name FROM sqlite_master WHERE type='table' AND name=?",[name]).length)throw Error('Dit is geen volledige Kruinconfig-database.');if(rows('PRAGMA foreign_key_check').length)throw Error('Database bevat ongeldige verwijzingen.');db.run('PRAGMA foreign_keys=ON');}
  function point(r){if(!r||r.is_null&&r.band===null&&r.waarde===null&&r.start===null)return null;const p=JSON.parse(r.extra_json||'{}');for(const [field,col] of Object.entries(fields)){const v=r[col];if(field==='value')p.value=r.kind==='acquit'?r.start:v;else if(v!==null)p[field]=['measurement','userAdjusted'].includes(field)?Boolean(v):v;}return p;}
  async function source(){
    const basis=setting('standaard_basis'),b=rows('SELECT * FROM basissen WHERE id=?',[basis])[0];if(!b)throw Error('De standaardbasis ontbreekt.');
    const k={release:Number(window.THREEB_RELEASE?.version.match(/^v(\d+)/)?.[1]||208),source:'SQLite-werkbestand',beheerBasis:basis,beheerRevision:'werkbestand:'+await hash(record.bytes),tracks:{klein:{},groot:{}},savedSpoorValues:[],onscreenMenu:{safeGapPx:b.veilige_afstand,zones:['top','left','right','bottom'],groups:{}}};
    for(const name of ['startAcquitRoutes','startAcquitLengths','spoorLineNotes']){const text=setting(name+':'+basis);if(text)k[name]=JSON.parse(text);}
    k.startAcquitOffset=0;k.noseLengthCorrection={};for(const r of rows('SELECT * FROM neuscorrectie WHERE basis_id=?',[basis]))k.noseLengthCorrection[r.tafel]=JSON.parse(r.config_json);
    k.patternSettings={};for(const r of rows('SELECT * FROM patronen WHERE basis_id=?',[basis]))k.patternSettings[r.patroon]={labels:{nl:r.naam},endLine:r.eindlijn,extraRunOutCm:r.uitloop_cm,framework:JSON.parse(r.karkas_json)};
    for(const r of rows('SELECT * FROM sporen WHERE basis_id=?',[basis])){
      if(!k.tracks[r.tafel])throw Error('Onbekende tafel in werkbestand.');const spec=JSON.parse(r.extra_json||'{}');Object.assign(spec,{crossAngleDeg:r.kruis_hoek,crossArrivalBand:r.kruis_band});if(r.kruis_loop)spec.crossLoopOverride=r.kruis_loop;
      const raw=rows('SELECT * FROM lijnpunten WHERE basis_id=? AND tafel=? AND spoor=?',[basis,r.tafel,r.spoor]),p={};for(const row of raw)p[row.lijn+row.kant]=point(row);
      for(let i=0;i<parts.length;i++){const line=parts[i];let a=p[line+'A'];if(!a)a={band:line==='kruis'?r.kruis_band:arrivals[i],value:null,status:['nek','kruis','hiel','voet','teen'].includes(line)?'calculated':'approved',source:'automatic'};else if(!a.band)a.band=line==='kruis'?r.kruis_band:arrivals[i];if(a.source==='automatic'&&line==='kruis')a.band=r.kruis_band;p[line+'A']=a;if(i){let v=p[line+'V'];const prev=p[parts[i-1]+'A'];if(!v)v={band:prev.band,value:null,status:'calculated',source:'automatic'};else if(v.status==='calculated'&&!v.userAdjusted||!v.band)v.band=prev.band;p[line+'V']=v;}}
      spec.linePoints={};for(const line of parts){const pair={};if(p[line+'V'])pair.from=p[line+'V'];if(p[line+'A'])pair.to=p[line+'A'];if(Object.keys(pair).length)spec.linePoints[line]=pair;}
      for(const [name,line,side] of [['neusA','neus','to'],['kopA','kop','to'],['nekA','nek','to'],['rompV','romp','from'],['rompA','romp','to'],['beenA','been','to']])if(spec.linePoints[line]?.[side])spec[name]=clone(spec.linePoints[line][side]);
      k.tracks[r.tafel][r.spoor]=spec;if(r.afstoot_cm!==null){k.strokeLengthsCm??={};(k.strokeLengthsCm[r.tafel]??={})[r.spoor]=r.afstoot_cm;}
    }
    for(const r of rows('SELECT * FROM menu WHERE basis_id=?',[basis]))k.onscreenMenu.groups[r.groep]={zone:r.zone,order:r.volgorde,visible:Boolean(r.zichtbaar)};
    for(const r of rows('SELECT snapshot FROM overzichten WHERE basis_id=?',[basis]))k.savedSpoorValues.push(JSON.parse(r.snapshot));return k;
  }
  async function fingerprint(){const content=[];for(const {name} of rows("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")){const quoted='"'+name.replaceAll('"','""')+'"';let result;try{result=db.exec('SELECT * FROM '+quoted+' ORDER BY rowid')[0];}catch(_){result=db.exec('SELECT * FROM '+quoted)[0];}const columns=rows('PRAGMA table_info('+quoted+')').map(r=>r.name),values=(result?.values||[]).filter(r=>name!=='instellingen'||r[0]!=='approval_notices_v208');content.push([name,columns,values]);}return hash(new TextEncoder().encode(JSON.stringify(content)));}
  function originStatus(){const badge=document.getElementById('databaseOriginBadge');if(!badge)return;const ref=window.THREEB_DB_SOURCE;if(record?.github){const g=record.github;badge.textContent=g.conflict?'GitHub gewijzigd · heropenen vereist':!window.ThreeBGitHub.connected?'GitHub-werkbestand · opnieuw verbinden':g.pending?'Niet op GitHub bevestigd · werk behouden':'GitHub-werkbestand · gecontroleerd/bewaard';badge.style.background=g.conflict||!window.ThreeBGitHub.connected||g.pending?'#fff0c2':'#dcefe0';badge.title='GitHub-bestandsrevisie: '+g.sha;const detail=document.getElementById('databaseOriginDetail');if(detail)detail.textContent='GitHub-revisie '+g.sha.slice(0,12)+' · gecontroleerd '+new Date(g.verifiedAt).toLocaleString()+'. Bewaar spoor controleert op wijzigingen voordat het op GitHub schrijft.';return;}if(!record){badge.textContent='Nog geen database gekozen';badge.style.background='#e4ece5';return;}const same=contentFingerprint&&contentFingerprint===ref?.fingerprint;badge.textContent=same?'GitHub-bron · ongewijzigde werkkopie — upload niet nodig':record.savedAt?'Lokale wijzigingen · GitHub niet gecontroleerd':'Andere databaseversie · GitHub niet gecontroleerd';badge.style.background=same?'#dcefe0':'#fff0c2';badge.title='Vergelijking met de bron bij bouwen van '+(ref?.version||'de testversie')+' ('+(ref?.date||'')+'). Geen live GitHub-controle. Bron: '+(ref?.fingerprint||'onbekend')+'; werkdatabase: '+(contentFingerprint||'onbekend');const detail=document.getElementById('databaseOriginDetail');if(detail)detail.textContent='Bron bij '+(ref?.version||'deze testversie')+': '+(ref?.fingerprint?.slice(0,12)||'onbekend')+' · geen live GitHub-controle. Bewaren op dit apparaat is geen upload.';}
  function compactUi(){
    const panel=document.getElementById('databaseWorkspace');if(!panel)return;const connected=Boolean(record?.github&&window.ThreeBGitHub.connected),needsConnection=!record||!connected;
    document.getElementById('databaseConnectArea').hidden=!needsConnection;document.getElementById('databaseIntro').hidden=Boolean(record);
    const badge=document.getElementById('databaseOriginBadge');badge.hidden=!record||Boolean(record.github&&connected&&!record.github.pending&&!record.github.conflict);
    const status=document.getElementById('databaseWorkspaceStatus');status.hidden=connected&&!record.github.pending&&!record.github.conflict&&!/mislukt|geblokkeerd|onbekend|weigert|verlopen|kon niet|afwijkt|intussen/i.test(status.textContent);
    const tools=document.getElementById('databaseTools'),button=document.getElementById('databaseManage');button.setAttribute('aria-expanded',String(tools.open));
  }
  function notify(message){const node=document.getElementById('databaseWorkspaceStatus');if(node)node.textContent=message;const modalStatus=document.getElementById('githubConnectionStatus');if(modalStatus)modalStatus.textContent=message;originStatus();compactUi();window.dispatchEvent(new Event('threeb-database-state'));}
  async function restore(){if(!enabled())return;try{record=await get();if(record){const SQL=await ready();db?.close();db=new SQL.Database(new Uint8Array(record.bytes));validate();contentFingerprint=await fingerprint();window.THREEB_KRUIN_VALUES=await source();}}catch(e){db?.close();db=null;record=null;window.ThreeBDatabaseWorkspace.error=e.message;}document.body.classList.toggle('database-not-open',!record);document.body.classList.toggle('database-workspace',Boolean(record));if(!record)window.THREEB_KRUIN_VALUES=null;mount();}
  async function open(file,{github=null,startInPlace=false}={}){if(window.hasThreeBSpoorChanges?.())throw Error('Bewaar je spoorwijzigingen of kies Herlaad voordat je een database opent.');if(busy)return;busy=true;const old=db,oldRecord=record;try{const bytes=new Uint8Array(await file.arrayBuffer());if(bytes.byteLength>32*1024*1024)throw Error('Database is groter dan 32 MB.');const SQL=await ready();db=new SQL.Database(bytes);validate();record={bytes,name:file.name,openedAt:new Date().toISOString(),backupState:oldRecord?oldRecord.backupState:localStorage.getItem(key),backupSession:oldRecord?.backupSession??Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)).filter(k=>k.includes('experiment:')).map(k=>[k,sessionStorage.getItem(k)])};await source();if(github){contentFingerprint=await fingerprint();record.github={...github,syncedFingerprint:contentFingerprint};}await put(record,oldRecord);for(const k of Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)))if(k.includes('experiment:'))sessionStorage.removeItem(k);localStorage.removeItem(key);document.getElementById('githubConnectionDialog')?.close();if(startInPlace){document.getElementById('databaseWorkspace')?.remove();document.getElementById('databaseMobileToggle')?.remove();const src=[...document.scripts].find(s=>s.src.includes('/app-v208.js'))?.src;if(!src)throw Error('Heropen de testpagina om de database te starten.');const script=document.createElement('script');script.src=src;document.body.append(script);}else location.reload();}catch(e){if(db!==old)db?.close();db=old;record=oldRecord;notify(e.message);throw e;}finally{busy=false;}}
  function download(bytes,name){let state;try{state=JSON.parse(localStorage.getItem('3b-canonical-west-v2')||'{}');}catch(_){state={};}if(!name?.startsWith('3B_'))name=window.ThreeBVersionSafety?.filename({tableName:'Kruin-db',createdAt:new Date().toISOString(),appVersion:window.THREEB_RELEASE?.version,context:window.ThreeBVersionSafety.context(state)},'sqlite3','reservekopie')||name;const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.sqlite3'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
  async function backupCopies(){if(!enabled())throw Error('Reservekopieën zijn voor Kruin.');const database=await storage();return new Promise((resolve,reject)=>{const store=database.transaction('files').objectStore('files'),keys=store.getAllKeys(),values=store.getAll();let k,v;const done=()=>{if(k&&v)resolve(k.flatMap((id,i)=>String(id).startsWith('archive:')?[{id,...v[i]}]:[]).sort((a,b)=>String(b.backupCreatedAt||b.id).localeCompare(String(a.backupCreatedAt||a.id))));};keys.onsuccess=()=>{k=keys.result;done();};values.onsuccess=()=>{v=values.result;done();};keys.onerror=values.onerror=()=>reject(Error('Reservekopieën niet leesbaar.'));});}
  async function showBackupCopies(){let dialog=document.getElementById('databaseBackupDialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='databaseBackupDialog';dialog.innerHTML='<header><h2>Database-reservekopieën</h2><button type="button">Sluiten</button></header><p>Lokale kopieën op dit apparaat. Download belangrijke kopieën ook naar je bestanden. Downloaden verandert GitHub niet.</p><div class="database-backup-list"></div>';dialog.style.cssText='box-sizing:border-box;width:min(680px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;background:#faf8ef;color:#173b30;padding:16px;border:2px solid #176f4f;border-radius:10px;font:16px system-ui';dialog.querySelector('button').onclick=()=>dialog.close();document.body.append(dialog);}const target=dialog.querySelector('.database-backup-list');target.replaceChildren();for(const copy of await backupCopies()){const when=copy.backupCreatedAt||new Date(Number(String(copy.id).split(':')[1])).toISOString(),name=copy.backupName||window.ThreeBVersionSafety.filename({tableName:'Kruin-db',createdAt:when,context:{table:'alle-tafels',track:'alle-sporen',direction:'west-oost'}},'sqlite3','oudere-reservekopie'),row=document.createElement('section'),label=document.createElement('p'),button=document.createElement('button');label.textContent=name;label.style.overflowWrap='anywhere';button.textContent='Download reservekopie';button.style.minHeight='44px';button.onclick=()=>download(copy.bytes,name);row.append(label,button);target.append(row);}if(!target.children.length)target.textContent='Nog geen reservekopieën.';if(!dialog.open)dialog.showModal();}
  function putPoint(basis,table,track,line,side,p){
    const extra=Object.fromEntries(Object.entries(p).filter(([k])=>!Object.hasOwn(fields,k)));const values=[basis,table,track,line,side,p.band??null,p.kind==='acquit'?null:p.value??null,p.kind==='acquit'?String(p.value):null,p.kind??null,p.status??null,p.source??null,p.userAdjusted===undefined?null:Number(p.userAdjusted),p.measurement===undefined?null:Number(p.measurement),p.calculationBasis??null,0,JSON.stringify(extra)];
    db.run('INSERT INTO lijnpunten VALUES('+values.map(()=>'?').join(',')+') ON CONFLICT(basis_id,tafel,spoor,lijn,kant) DO UPDATE SET band=excluded.band,waarde=excluded.waarde,start=excluded.start,kind=excluded.kind,status=excluded.status,herkomst=excluded.herkomst,bewerkt=excluded.bewerkt,meting=excluded.meting,berekenbasis=excluded.berekenbasis,is_null=excluded.is_null,extra_json=excluded.extra_json',values);
  }
  function showConnection(){
    let dialog=document.getElementById('githubConnectionDialog');if(dialog?.open)return;
    const form=document.querySelector('.db-github-connect');if(!form)return;
    if(!dialog){dialog=document.createElement('dialog');dialog.id='githubConnectionDialog';dialog.style.cssText='width:min(94vw,480px);max-height:90dvh;overflow:auto;box-sizing:border-box;padding:16px;background:#f4effc;color:#142e24;border:1px solid #8064a6;border-radius:10px;font:16px/1.5 system-ui';const heading=document.createElement('h2');heading.textContent='GitHub verbinden';heading.style.fontSize='20px';const close=document.createElement('button');close.type='button';close.textContent='Sluiten';close.onclick=()=>dialog.close();const status=document.createElement('p');status.id='githubConnectionStatus';status.setAttribute('role','status');dialog.append(heading,close,status);document.body.append(dialog);}
    const anchor=document.createComment('github-connection-home');form.before(anchor);dialog.append(form);dialog.addEventListener('close',()=>{document.getElementById('githubAccessToken').value='';anchor.replaceWith(form);},{once:true});dialog.showModal();document.getElementById('githubAccessToken').focus();
  }
  async function connectGithub(){
    if(busy)throw Error('Wacht tot de databasebewerking klaar is.');if(window.hasThreeBSpoorChanges?.()&&!record?.github)throw Error('Bewaar of herlaad eerst je openstaande spoorwijzigingen.');
    try{await window.ThreeBReleaseGuard?.assertCurrent();}catch(e){notify(e.message);throw e;}const field=document.getElementById('githubAccessToken'),value=field.value;field.value='';busy=true;
    try{notify('GitHub-database openen…');const remote=await window.ThreeBGitHub.connect(value),SQL=await ready(),old=db;let remoteFingerprint;try{db=new SQL.Database(remote.bytes);validate();remoteFingerprint=await fingerprint();}finally{if(db!==old)db?.close();db=old;}
      if(record){if(contentFingerprint!==remoteFingerprint&&record.github?.sha!==remote.sha){if(record.github){record={...record,github:{...record.github,conflict:true}};await put(record);}throw Error('Deze werkstand wijkt af van GitHub. Maak zo nodig een back-up en sluit het werkbestand; open daarna de actuele GitHub-database. Er is niets overschreven.');}record={...record,github:{sha:remote.sha,syncedFingerprint:remoteFingerprint,verifiedAt:new Date().toISOString(),pending:contentFingerprint!==remoteFingerprint}};await put(record);document.getElementById('githubConnectionDialog')?.close();notify(record.github.pending?'Verbonden; lokale wijzigingen zijn nog niet op GitHub bewaard.':'GitHub-database gecontroleerd en verbonden. Bewaar spoor bewaart rechtstreeks op GitHub.');return;}
      busy=false;await open(new File([remote.bytes],'Kruinconfig.sqlite3'),{github:{sha:remote.sha,verifiedAt:new Date().toISOString(),pending:false},startInPlace:true});
    }catch(e){notify(e.message);throw e;}finally{busy=false;}
  }
  function lineReferenceValues({table,track,line}){
    if(!db||!record)throw Error('Open eerst de werkdatabase.');
    if(!['klein','groot'].includes(table)||!/^(VIER|VIJF|ZES|ZEVEN|ACHT|NEGEN)([+-]\d+)?$/.test(track||'')||!['neus','kop','nek','romp','kruis','been'].includes(line))throw Error('Onbekende LKL-lijn.');
    const basis=setting('standaard_basis'),points={V:null,A:null,R:null};
    for(const row of rows('SELECT * FROM lijnpunten WHERE basis_id=? AND tafel=? AND spoor=? AND lijn=?',[basis,table,track,line]))if(['V','A','R'].includes(row.kant))points[row.kant]=point(row);
    const recordRow=rows('SELECT extra_json FROM sporen WHERE basis_id=? AND tafel=? AND spoor=?',[basis,table,track])[0],extra=JSON.parse(recordRow?.extra_json||'{}'),a=points.A;
    if(!Number.isFinite(points.R?.value))points.R=(a?.inputMethod==='contact'?a.manualContact:null)||a?.observedContact||extra.railContactMeasurements?.[line]||null;
    return {basis,table,track,line,...points};
  }
  function measurementLog(){return db?JSON.parse(setting('lkl-meetlog-v1')||'[]'):[];}
  function validateMeasurement(m){
    if(!m||!/^[-a-zA-Z0-9]{8,100}$/.test(m.id||'')||!['klein','groot'].includes(m.table)||!/^(VIER|VIJF|ZES|ZEVEN|ACHT|NEGEN)([+-]\d+)?$/.test(m.track||'')||!['neus','kop','nek','romp','kruis','been'].includes(m.line)||!['V','A','R'].includes(m.kind)||!bands.includes(m.band)||typeof m.value!=='number'||!Number.isFinite(m.value)||m.value<0||m.value>(['west','oost'].includes(m.band)?80:40)||!Number.isFinite(Date.parse(m.measuredAt))||typeof m.note!=='string'||m.note.length>1000)throw Error('Ongeldige LKL-meting. Controleer tafel, spoor, lijn, band en stipwaarde.');
    return {id:m.id,table:m.table,track:m.track,line:m.line,kind:m.kind,band:m.band,value:m.value,measuredAt:m.measuredAt,note:m.note,source:'kruin-measured',direction:'west',basis:setting('standaard_basis')};
  }
  async function recordLklMeasurement(entry){return recordLklMeasurements([entry]);}
  async function recordLklMeasurements(entries){
    if(!db||!record)throw Error('Open eerst je werkdatabase.');
    if(!Array.isArray(entries)||!entries.length||entries.length>3)throw Error('Bewaar één lijn met maximaal drie waarnemingen.');
    const validated=entries.map(validateMeasurement),first=validated[0],ids=new Set(),kinds=new Set(),fresh=[],log=measurementLog();
    for(const m of validated){if(m.table!==first.table||m.track!==first.track||m.line!==first.line||ids.has(m.id)||kinds.has(m.kind))throw Error('Bewaar telkens één lijn, met één waarneming per V/R/A.');ids.add(m.id);kinds.add(m.kind);const old=log.find(r=>r.id===m.id);if(old){if(JSON.stringify(old)!==JSON.stringify(m))throw Error('Deze meting bestaat al met een andere inhoud.');}else fresh.push(m);}
    if(!fresh.length)return {duplicate:true,...window.ThreeBDatabaseWorkspace.syncState};
    if(record?.github?.pending||record?.github?.conflict)throw Error('De vorige opslag is nog niet bevestigd. Controleer of heropen eerst het GitHub-werkbestand; je invoer blijft bewaard.');
    await commit({table:first.table,track:first.track,measurement:fresh});return window.ThreeBDatabaseWorkspace.syncState;
  }
  async function commit({table,track,routeKey,route,length,changes=[],notes,runOutCm,measurement,patternComment}){
    if(!db||!record)throw Error('Open eerst het GitHub-werkbestand.');if(record.github&&!window.ThreeBGitHub.connected)throw Error('Verbind opnieuw met GitHub om rechtstreeks te bewaren. Je spoorwijzigingen blijven staan.');if(busy)throw Error('Database wordt al bijgewerkt.');busy=true;const before=db.export(),oldRecord=record,oldFingerprint=contentFingerprint;let staged=false,keepPending=false;
    try{const basis=setting('standaard_basis');db.run('BEGIN');if(measurement){const batch=Array.isArray(measurement)?measurement:[measurement];if(!rows('SELECT spoor FROM sporen WHERE basis_id=? AND tafel=? AND spoor=?',[basis,table,track]).length)throw Error('Dit LKL-spoor ontbreekt in de werkdatabase.');const log=measurementLog();log.push(...batch);db.run('INSERT OR REPLACE INTO instellingen(sleutel,waarde) VALUES(?,?)',['lkl-meetlog-v1',JSON.stringify(log)]);}else{const trackRow=rows('SELECT * FROM sporen WHERE basis_id=? AND tafel=? AND spoor=?',[basis,table,track])[0];if(!trackRow)throw Error('Dit spoor ontbreekt in de database.');const extra=JSON.parse(trackRow.extra_json);if(patternComment!==undefined){if(typeof patternComment!=='string'||patternComment.length>1000)throw Error('Commentaar: maximaal 1000 tekens.');extra.patternComment=patternComment;}if(runOutCm!==undefined){if(!track.startsWith('ZESZEVEN')||!Number.isFinite(runOutCm)||runOutCm<0||runOutCm>100)throw Error('Uitloop moet tussen 0 en 100 cm liggen.');extra.sixSevenRunOutCm=runOutCm;}
      for(const change of changes){if(change.side==='L'||change.side==='N')continue;const side=change.side==='V'?'V':'A';if(!parts.includes(change.line)||!bands.includes(change.point.band)||change.point.value!==null&&!Number.isFinite(change.point.value))throw Error('Ongeldig gemeten punt.');if(!routeKey.endsWith(':oost')){putPoint(basis,table,track,change.line,side,route[change.line][side==='V'?'from':'to']);if(extra.lineApprovals?.[change.line])extra.lineApprovals[change.line]=false;}}
      db.run('UPDATE sporen SET extra_json=? WHERE basis_id=? AND tafel=? AND spoor=?',[JSON.stringify(extra),basis,table,track]);
      for(const [name,value] of [['startAcquitRoutes',route],['startAcquitLengths',length]]){if(value===undefined)continue;const saved=JSON.parse(setting(name+':'+basis)||'{}');saved[routeKey]=value;db.run('INSERT OR REPLACE INTO instellingen(sleutel,waarde) VALUES(?,?)',[name+':'+basis,JSON.stringify(saved)]);}
      if(notes&&Object.keys(notes).length){const all=JSON.parse(setting('spoorLineNotes:'+basis)||'{}');all[routeKey]={...all[routeKey],...notes};db.run('INSERT OR REPLACE INTO instellingen(sleutel,waarde) VALUES(?,?)',['spoorLineNotes:'+basis,JSON.stringify(all)]);}
      }
      if(rows('PRAGMA foreign_key_check').length)throw Error('Opslag bevat ongeldige verwijzingen.');db.run('COMMIT');record={...record,bytes:db.export(),savedAt:new Date().toISOString()};contentFingerprint=await fingerprint();if(record.github)record.github={...record.github,pending:true};await put(record,oldRecord,{table,track,reason:'voor-bewaren'});staged=true;
      if(record.github){let result;try{result=await window.ThreeBGitHub.write(record.bytes,oldRecord.github.sha,'Kruin: '+(measurement?'Mijn spoor · ':'')+table+' '+track+' bewaren ('+(window.THREEB_RELEASE?.version||'test')+')');}catch(error){if(error.uncertain||error.stale){keepPending=true;notify(error.message);}throw error;}
        record={...record,github:{sha:result.sha,commit:result.commit||null,syncedFingerprint:contentFingerprint,verifiedAt:new Date().toISOString(),pending:false}};
        let cacheWarning=false;try{await put(record);}catch(_){cacheWarning=true;}
        notify('Op GitHub bewaard · '+result.sha.slice(0,8)+(cacheWarning?' · browsercache niet bijgewerkt; verbind na herladen opnieuw.':'. Geen download nodig.'));
      }else notify('Lokale back-up bijgewerkt op dit apparaat; niet op GitHub bewaard.');
    }catch(e){if(keepPending)throw e;try{db.run('ROLLBACK');}catch(_){}db.close();const SQL=await ready();db=new SQL.Database(before);record=oldRecord;contentFingerprint=oldFingerprint;validate();if(record.github&&[409,422].includes(e.status))record={...record,github:{...record.github,conflict:true}};if(staged||record.github?.conflict)try{await put(record);}catch(_){e.message+=' De browsercache kon niet worden hersteld; controleer de werkstand na herladen.';}notify(e.message);throw e;}finally{busy=false;}
  }
  async function close(){if(window.hasThreeBSpoorChanges?.())throw Error('Bewaar je spoorwijzigingen of kies Herlaad voordat je het werkbestand sluit.');if(!record)return;const old=record;await put(null,old);old.backupState===null?localStorage.removeItem(key):localStorage.setItem(key,old.backupState);for(const k of Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)))if(k.includes('experiment:'))sessionStorage.removeItem(k);for(const [k,v] of old.backupSession||[])sessionStorage.setItem(k,v);location.reload();}
  function mount(){if(!enabled()||!document.body||document.getElementById('databaseWorkspace'))return;const style=document.createElement('style');style.textContent='#databaseWorkspace .db-compact-header{display:flex;align-items:center;justify-content:space-between;gap:8px}#databaseWorkspace .db-compact-header button{min-height:40px;margin:0;padding:6px 12px}#databaseWorkspace [hidden]{display:none!important}#databaseWorkspace #databaseTools>summary{display:none}#databaseWorkspace #databaseOriginBadge{margin:8px 0 0}#databaseWorkspace #databaseWorkspaceStatus{margin:8px 0;font-size:14px}#databaseWorkspace .db-github-primary,#githubConnectionDialog .db-github-primary{display:block;box-sizing:border-box;padding:12px;min-height:44px;background:#176f4f;color:white;font-weight:700;text-align:center;text-decoration:none;border-radius:7px;margin:12px 0}#databaseWorkspace .db-source-help{margin:14px 0}body.database-workspace .table-file-tools{display:none!important}body.database-not-open{background:#eee9f7!important;min-height:100dvh}body.database-not-open> :not(#databaseWorkspace):not(#openSpoorEditorMain):not(#githubConnectionDialog):not(#databaseBackupDialog):not(#testEnvironmentBanner):not(#mobileQrDialog):not(#userCourseQrDialog):not(#testUpdateNotice):not(#malDialog):not(#uPlusDialog){display:none!important}body.database-not-open #databaseWorkspace{position:fixed!important;top:90px;left:50%;transform:translateX(-50%);width:min(520px,calc(100vw - 24px))!important;max-height:calc(100dvh - 110px);overflow:auto;margin:0!important;line-height:1.5;font:15px system-ui!important}body.database-not-open #testEnvironmentBanner{background:#4e347a!important;color:white!important;font:600 14px system-ui!important;padding:12px!important;text-align:center}body.database-not-open #testEnvironmentBanner a{color:white}body.database-not-open .db-workfile-actions{display:none}#databaseStartQr{width:100%;min-height:40px;margin-top:12px}.db-workfile-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch;margin:12px 0}.db-workfile-actions button,.db-workfile-actions a{box-sizing:border-box;min-height:40px;margin:0!important}.db-workfile-actions a{display:flex;align-items:center;justify-content:center;padding:6px 8px;border:1px solid #b9accc;border-radius:8px;background:#fff;color:#142e24;text-align:center;text-decoration:none}.db-workfile-actions #closeDatabaseWorkspace{grid-column:1/-1}@media(max-width:999px),(pointer:coarse){body.database-workspace #databaseWorkspace{display:none;position:fixed!important;top:calc(var(--threeb-test-banner-height,48px) + 60px)!important;left:8px!important;right:8px!important;width:auto!important;max-width:none!important;max-height:calc(100dvh - var(--threeb-test-banner-height,48px) - 76px);overflow:auto;z-index:4000;margin:0!important;font:16px system-ui!important}body.database-workspace.database-panel-open #databaseWorkspace{display:block}#databaseMobileToggle{position:fixed;top:calc(var(--threeb-test-banner-height,48px) + 8px);left:8px;z-index:4001;min-height:44px;padding:8px 12px;border:1px solid #8064a6;border-radius:8px;background:#f4effc;color:#142e24;font:600 15px system-ui}#databaseWorkspace input[type=file]{min-height:48px;width:100%;font:16px system-ui}#databaseWorkspace summary{min-height:44px;cursor:pointer}#databaseWorkspace .db-workfile-actions{grid-template-columns:1fr}body.database-not-open #databaseWorkspace{top:70px!important;left:50%!important;right:auto!important;max-height:calc(100dvh - 86px)}}@media(min-width:1000px) and (pointer:fine){#databaseMobileToggle{display:none}}';document.head.append(style);const panel=document.createElement('section');panel.id='databaseWorkspace';panel.style.cssText='position:relative;margin:8px 8px 8px auto;width:360px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:10px;border:1px solid #8064a6;border-radius:8px;background:#f4effc;color:#142e24;font:14px system-ui';panel.innerHTML='<header class="db-compact-header"><strong>GitHub-werkbestand</strong><button id="databaseManage" type="button" aria-expanded="false">Beheer</button></header><p id="databaseOriginBadge" role="status" style="padding:8px;border-radius:6px;font-weight:700;line-height:1.35"></p><p id="databaseIntro">Verbind om te starten. Bewaar spoor schrijft daarna rechtstreeks op GitHub.</p><div id="databaseConnectArea"><section class="db-github-connect"><label><strong>GitHub-toegangstoken</strong><input id="githubAccessToken" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" style="display:block;width:100%;box-sizing:border-box;min-height:44px;font:16px system-ui" aria-label="GitHub-toegangstoken"></label><button id="openGithubDatabase" class="db-github-primary" type="button">GitHub-werkbestand openen / verbinden</button><small>Eenmalig per pagina-sessie. Token blijft alleen in het geheugen van deze pagina.</small><a id="createGithubPhoneToken" href="https://github.com/settings/personal-access-tokens/new?name=Kruin%20telefoon&amp;target_name=kruin&amp;contents=write&amp;expires_in=30" target="_blank" rel="noopener noreferrer" style="display:block;min-height:44px;padding:12px 0;box-sizing:border-box">Token maken voor deze telefoon</a><p style="margin:0 0 10px">Nieuwe telefoon? Log op GitHub in als <strong>kruin</strong>. Kies alleen <strong>3b-kruin-beheer</strong> en controleer <strong>Contents: Read and write</strong>. Maak het token, kopieer het en keer terug naar dit tabblad om het hierboven te plakken.</p><details><summary>Token instellen op GitHub</summary><p>Maak een fine-grained token voor eigenaar kruin, alleen repository 3b-kruin-beheer, met Contents: Read and write en een korte vervaldatum. Plak het alleen hier; nooit in chat of een bestand.</p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Toegangstoken maken op GitHub</a></details></section></div><p id="databaseWorkspaceStatus" role="status"></p><details id="databaseTools"><summary>Back-up en details</summary><button id="databaseReconnect" type="button">Opnieuw verbinden</button><details class="db-source-help"><summary>2 · Lokale back-up terugzetten</summary><p>Een lokale kopie is een back-up. Terugzetten vervangt de werkstand in deze browser; GitHub verandert niet.</p><label><strong>Kies de lokale back-up</strong><input id="openDatabaseWorkspace" type="file" style="display:block;max-width:100%"></label></details><div class="db-workfile-actions"><button id="databaseBackupCopies" type="button">Reservekopieën</button><button id="downloadDatabaseWorkspace" type="button">Bewaar db lokaal · back-up</button>  <button id="closeDatabaseWorkspace" type="button">Sluit GitHub-werkbestand</button></div><p><small id="databaseAppVersion"></small><br><small id="databaseOriginDetail"></small></p><small>Productie apart. Lokale bestanden zijn alleen back-ups.</small></details>';(document.getElementById('testEnvironmentBanner')||document.body.firstChild)?.after(panel);document.getElementById('databaseManage').onclick=()=>{const tools=document.getElementById('databaseTools');tools.open=!tools.open;compactUi();};document.getElementById('databaseTools').ontoggle=compactUi;document.getElementById('databaseReconnect').onclick=showConnection;document.getElementById('databaseAppVersion').textContent='App '+(window.THREEB_RELEASE?.version||'');const transfer=document.getElementById('testTransfer');if(transfer)transfer.hidden=true;document.getElementById('openDatabaseWorkspace').onchange=e=>{const file=e.target.files[0];if(file)open(file).catch(()=>{});};document.getElementById('openGithubDatabase').onclick=()=>connectGithub().catch(()=>{});document.getElementById('databaseBackupCopies').onclick=()=>showBackupCopies().catch(e=>notify(e.message));document.getElementById('downloadDatabaseWorkspace').onclick=()=>download(record.bytes,'Kruinconfig.sqlite3');document.getElementById('closeDatabaseWorkspace').onclick=()=>close().catch(e=>notify(e.message));for(const id of ['downloadDatabaseWorkspace','closeDatabaseWorkspace'])document.getElementById(id).disabled=!record;if(record){const toggle=document.createElement('button');toggle.id='databaseMobileToggle';toggle.type='button';toggle.textContent='GitHub-werkbestand';toggle.setAttribute('aria-controls','databaseWorkspace');toggle.setAttribute('aria-expanded','false');toggle.onclick=()=>{const shown=document.body.classList.toggle('database-panel-open');toggle.setAttribute('aria-expanded',String(shown));toggle.textContent=shown?'Paneel sluiten':'GitHub-werkbestand';};panel.after(toggle);}if(!record){const version=window.THREEB_RELEASE?.version||'';const banner=document.getElementById('testEnvironmentBanner');if(banner?.firstChild?.nodeType===3)banner.firstChild.textContent='TEST '+version+' · Open je GitHub-werkbestand ';document.title='De Waaier · '+version+' · GitHub-werkbestand openen';const qr=document.createElement('button');qr.id='databaseStartQr';qr.type='button';qr.textContent='QR · Open op telefoon';panel.append(qr);window.installMobileTestQr?.({button:qr,imageUrl:new URL('qr-test-neus.png?v='+version,location.href).href,testUrl:'https://kruin.github.io/3b/test3b/open.html#owner=kruin',qrPageUrl:new URL('qr.html?v='+version,location.href).href});}window.ThreeBUCourseQr?.mount(panel);notify(window.ThreeBDatabaseWorkspace.error||(record?'GitHub-werkbestand: '+record.name:'Verbind met GitHub; een lokaal bestand is niet nodig.'));}
  function patternComment(table,track){if(!db||!record)throw Error('Open eerst de werkdatabase.');const row=rows('SELECT extra_json FROM sporen WHERE basis_id=? AND tafel=? AND spoor=?',[setting('standaard_basis'),table,track])[0];if(!row)throw Error('Patroon ontbreekt in de werkdatabase.');return JSON.parse(row.extra_json).patternComment||'';}
  window.ThreeBDatabaseWorkspace={patternComment,restore,open,commit,backupCopies,showBackupCopies,recordLklMeasurement,recordLklMeasurements,lineReferenceValues,get measurements(){return measurementLog();},get syncState(){return {remote:Boolean(record?.github),connected:Boolean(window.ThreeBGitHub?.connected),pending:Boolean(record?.github?.pending),conflict:Boolean(record?.github?.conflict),sha:record?.github?.sha||null};},connectGithub,showConnection,get busy(){return busy;},get active(){return Boolean(db&&record);},get required(){return enabled();},get remote(){return Boolean(record?.github);},get saveMessage(){return document.getElementById('databaseWorkspaceStatus')?.textContent||'';},get sourceStatus(){if(record?.github)return record.github.conflict?'GitHub gewijzigd · heropenen':!window.ThreeBGitHub.connected?'GitHub · opnieuw verbinden':record.github.pending?'GitHub · niet bevestigd':'GitHub-werkbestand';return !record?'Geen werkdatabase':contentFingerprint===window.THREEB_DB_SOURCE?.fingerprint?'GitHub-bron ongewijzigd':record.savedAt?'Lokaal gewijzigd':'Andere databaseversie';},mount};
})();

'use strict';
// R uses the cushion numbering (0–80 / 0–40). Its tangential coordinate
// is the ball centre's coordinate; the normal coordinate is the cushion edge.
const SpoorGeometry = (() => {
  const bands=['west','noord','oost','zuid'];
  const known=p=>p&&(p.kind==='acquit'||p.value!==null&&p.value!==''&&Number.isFinite(Number(p.value))&&bands.includes(p.band));
  function point(p,g){
    if(!known(p))throw Error('V of A is nog onbekend.');
    const {widthCm:w,heightCm:h,dotOffsetCm:d}=g,v=Number(p.value);
    if(p.kind==='acquit')return {x:w/2,y:h*(.75-((Number(p.offset)||0)+(Number(g.startAcquitOffset)||0))/8)};
    return {west:{x:-d,y:(1-v/80)*h},oost:{x:w+d,y:v/80*h},noord:{x:v/40*w,y:-d},zuid:{x:(1-v/40)*w,y:h+d}}[p.band];
  }
  function value(band,p,g){return {west:(1-p.y/g.heightCm)*80,oost:p.y/g.heightCm*80,noord:p.x/g.widthCm*40,zuid:(1-p.x/g.widthCm)*40}[band];}
  function contact(v,a,g){
    const from=point(v,g),to=point(a,g),vertical=['west','oost'].includes(a.band);
    const axis=vertical?'x':'y',target={west:g.inset,oost:g.widthCm-g.inset,noord:g.inset,zuid:g.heightCm-g.inset}[a.band];
    const delta=from[axis]-to[axis];if(Math.abs(delta)<1e-9)throw Error('Geen uniek raakpunt.');
    const u=(target-to[axis])/delta,p={x:to.x+u*(from.x-to.x),y:to.y+u*(from.y-to.y)};
    if(p.x<g.inset-1e-6||p.x>g.widthCm-g.inset+1e-6||p.y<g.inset-1e-6||p.y>g.heightCm-g.inset+1e-6)throw Error('Raakpunt ligt buiten de band.');
    return {band:a.band,value:value(a.band,p,g)};
  }
  function arrival(v,r,g){return arrivalFromBall(point(v,g),r,g);}
  function arrivalFromBall(from,r,g){
    if(!bands.includes(r.band)||!Number.isFinite(r.value))throw Error('Kies een band en een geldig raakpunt.');
    const w=g.widthCm,h=g.heightCm,d=g.dotOffsetCm,i=g.inset;
    const ball={west:{x:i,y:(1-r.value/80)*h},oost:{x:w-i,y:r.value/80*h},noord:{x:r.value/40*w,y:i},zuid:{x:(1-r.value/40)*w,y:h-i}}[r.band];
    if(ball.x<i-1e-6||ball.x>w-i+1e-6||ball.y<i-1e-6||ball.y>h-i+1e-6)throw Error('Raakpunt ligt buiten de band.');
    const axis=['west','oost'].includes(r.band)?'x':'y',target={west:-d,oost:w+d,noord:-d,zuid:h+d}[r.band],delta=from[axis]-ball[axis];
    if(Math.abs(delta)<1e-9)throw Error('Geen unieke aankomst.');
    const u=(target-ball[axis])/delta,p={x:ball.x+u*(from.x-ball.x),y:ball.y+u*(from.y-ball.y)};
    return {band:r.band,value:value(r.band,p,g)};
  }
  function departureFromBall(ball,a,band,g){
    const aim=point(a,g),axis=['west','oost'].includes(band)?'x':'y',target={west:-g.dotOffsetCm,oost:g.widthCm+g.dotOffsetCm,noord:-g.dotOffsetCm,zuid:g.heightCm+g.dotOffsetCm}[band],delta=aim[axis]-ball[axis];
    if(Math.abs(delta)<1e-9)throw Error('Geen uniek vertrek.');const u=(target-ball[axis])/delta,p={x:ball.x+u*(aim.x-ball.x),y:ball.y+u*(aim.y-ball.y)};return {band,value:value(band,p,g)};
  }
  return {contact,arrival,arrivalFromBall,departureFromBall,point};
})();

/* Translate a launch ray, then find its real cushion sequence. Coordinates are
   ball centres; stip values are projections on the original diamond lines. */
const ThreeBStartRay=(()=>{
  function trace(nose,g,offset,count=9){
    const w=g.widthCm,h=g.heightCm,d=g.dotOffsetCm,r=g.inset;
    if(!nose?.from||!nose?.to||nose.to.value===null||nose.to.value===undefined||nose.to.value===''||!Number.isFinite(Number(nose.to.value)))return {error:'Neusrichting nog onbekend',pattern:'?'};
    const from=SpoorGeometry.point(nose.from,{...g,startAcquitOffset:Number(g.referenceOffset)||0}),aim=SpoorGeometry.point(nose.to,{...g,startAcquitOffset:0});
    let p={x:from.x,y:from.y-h*offset/8},v={x:aim.x-from.x,y:aim.y-from.y};
    const heading={...v},origin={...p},hits=[],segments=[];
    if(!Object.values(v).every(Number.isFinite)||Math.hypot(v.x,v.y)<1e-9)return {error:'Neusrichting nog onbekend',pattern:'?'};
    if(p.x<=r||p.x>=w-r||p.y<=r||p.y>=h-r)return {error:'Vertrekpunt ligt buiten het speelvlak',pattern:'?'};
    function stip(band,at,dir){
      const vertical=band==='west'||band==='oost',axis=vertical?'x':'y',target={west:-d,oost:w+d,noord:-d,zuid:h+d}[band];
      const u=(target-at[axis])/dir[axis],q={x:at.x+u*dir.x,y:at.y+u*dir.y};
      const value={west:(1-q.y/h)*80,oost:q.y/h*80,noord:q.x/w*40,zuid:(1-q.x/w)*40}[band];
      return {band,value,status:'calculated',source:'start_acquit_geometry',calculationBasis:'translated_launch_ray'};
    }
    for(let i=0;i<count;i++){
      const times=[['west',v.x<0?(r-p.x)/v.x:Infinity],['oost',v.x>0?(w-r-p.x)/v.x:Infinity],['noord',v.y<0?(r-p.y)/v.y:Infinity],['zuid',v.y>0?(h-r-p.y)/v.y:Infinity]].filter(([,t])=>t>1e-9).sort((a,b)=>a[1]-b[1]);
      if(!times.length||!Number.isFinite(times[0][1]))return {error:'Geen volgende band',pattern:'?',hits,segments,heading,origin};
      if(Math.abs(times[0][1]-times[1]?.[1])<1e-8)return {error:'Hoekpunt: geen eenduidige bandvolgorde',pattern:'?',hits,segments,heading,origin};
      const [band,t]=times[0],end={x:p.x+t*v.x,y:p.y+t*v.y};
      segments.push({from:i?stip(hits[i-1].band,p,v):{...nose.from},to:stip(band,end,v)});
      hits.push({band,center:end});p=end;v={x:(band==='west'||band==='oost')?-v.x:v.x,y:(band==='noord'||band==='zuid')?-v.y:v.y};
    }
    return {pattern:hits.slice(0,3).map(hit=>['west','oost'].includes(hit.band)?'L':'K').join(''),hits,segments,heading,origin};
  }
  return {trace};
})();

/* Screen-size appearance only. Physical radii and contact geometry stay unchanged. */
window.ThreeBUniformBalls=(()=>{
  const diameter=20,observed=new WeakSet();let pending=false;
  function mode(){return window.ThreeBTableText?.get().scaleMode||'tracks';}
  function dimensions(){return window.ThreeBTableText?.dimensions()||{groot:{widthCm:142,heightCm:284},klein:{widthCm:115,heightCm:230}};}
  function targetDiameter(svg,unit){
    const tables=dimensions(),table=svg.dataset.viewTable||svg.dataset.courseTable||'klein',maxW=Math.max(tables.groot.widthCm,tables.klein.widthCm),ratio=tables[table].widthCm/maxW;
    const fieldUnits=svg.id==='lklLessonTable'?Number(svg.dataset.courseWidth)||tables[table].widthCm:340,fieldPixels=fieldUnits*unit;
    const referencePixels=mode()==='balls'?fieldPixels/ratio:fieldPixels,physicalDiameter=(window.THREEB_START_CONFIG?.ballDiameterMm||61.5)/10;
    const base=Math.min(diameter,referencePixels*physicalDiameter/maxW);
    return mode()==='tables'?base/ratio:base;
  }
  function courseFrame(svg,g,table){
    const tables=dimensions(),maxW=Math.max(tables.groot.widthCm,tables.klein.widthCm),maxH=Math.max(tables.groot.heightCm,tables.klein.heightCm),ratio=g.widthCm/maxW;
    const w=mode()==='balls'?maxW+64:g.widthCm+64*ratio,h=mode()==='balls'?maxH+64:g.heightCm+64*ratio;
    svg.dataset.courseTable=table;svg.dataset.courseWidth=String(g.widthCm);svg.setAttribute('viewBox',`${(g.widthCm-w)/2} ${(g.heightCm-h)/2} ${w} ${h}`);
  }
  function trackBadge(svg,g,label,mirrored=false){
    let badge=svg.querySelector('.course-track-name');if(!label){badge?.remove();return;}
    const ns='http://www.w3.org/2000/svg',matrix=svg.getScreenCTM(),unit=matrix?Math.hypot(matrix.a,matrix.b)||1:1;
    if(!badge){badge=document.createElementNS(ns,'g');badge.setAttribute('class','course-track-name');badge.style.pointerEvents='none';badge.append(document.createElementNS(ns,'rect'),document.createElementNS(ns,'text'));svg.append(badge);}
    Object.assign(badge.dataset,{label,w:String(g.widthCm),h:String(g.heightCm),mirrored:String(mirrored)});
    const [rect,text]=badge.children;if(text.textContent!==label)text.textContent=label;
    text.style.cssText='font:800 '+(19/unit)+'px system-ui;fill:#173b30;stroke:none;transform:none';text.setAttribute('text-anchor','middle');text.setAttribute('dominant-baseline','central');
    const width=(text.getComputedTextLength()||label.length*12/unit)+8/unit,height=29/unit,angle=Number(svg.dataset.desktopAngle)||0,quarter=Math.abs(angle)%180===90;
    const cx=mirrored?(quarter?height:width)/2+2/unit:g.widthCm-(quarter?height:width)/2-2/unit,cy=g.heightCm-(quarter?width:height)/2-4/unit;
    badge.setAttribute('transform',`translate(${cx} ${cy}) rotate(${-angle}) translate(${-width/2} ${-height/2})`);
    for(const [k,v]of Object.entries({width,height,rx:4/unit,fill:'#fff6d6',stroke:'#173b30','stroke-width':1/unit}))rect.setAttribute(k,v);
    text.setAttribute('x',width/2);text.setAttribute('y',height/2);
  }
  function apply(svg){
    const m=svg?.getScreenCTM();if(!m)return;const unit=Math.hypot(m.a,m.b),target=targetDiameter(svg,unit);if(!Number.isFinite(unit)||unit<=0)return;
    for(const group of svg.querySelectorAll('g.uniform-ball')){
      const ball=group.querySelector('.ball-visible'),radius=Number(group.dataset.geometryRadius);if(!ball||!radius)continue;
      const x=Number(ball.getAttribute('cx')),y=Number(ball.getAttribute('cy')),scale=target/(2*radius*unit);
      group.setAttribute('transform',`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`);
      ball.setAttribute('vector-effect','non-scaling-stroke');ball.style.strokeWidth=Math.min(2,target/8)+'px';
    }
    for(const ball of svg.querySelectorAll('.lesson-ball,.lesson-target,.course-arrival')){ball.setAttribute('r',target/(2*unit));ball.setAttribute('vector-effect','non-scaling-stroke');ball.style.strokeWidth=Math.min(2,target/8)+'px';}
    for(const number of svg.querySelectorAll('.ball-number'))number.style.fontSize=(9*target/diameter/unit)+'px';
    for(const label of svg.querySelectorAll('.rood-label'))label.style.fontSize=(11/unit)+'px';
    const numbers=[...svg.querySelectorAll('.south-offset-number')];if(numbers.length){
      const points=numbers.map(group=>new DOMPoint(Number(group.dataset.x),Number(group.dataset.y)).matrixTransform(m));let spacing=Infinity,width=0,height=0;
      for(const [i,group]of numbers.entries()){const text=group.querySelector('text');text.setAttribute('x','0');text.setAttribute('y','0');text.setAttribute('text-anchor','middle');text.setAttribute('dominant-baseline','central');text.style.cssText='font:800 '+(12/unit)+'px system-ui;fill:#fff8df;stroke:#176548;stroke-width:'+(2/unit)+'px;paint-order:stroke;transform:none';const box=text.getBBox();width=Math.max(width,box.width*unit);height=Math.max(height,box.height*unit);if(i)spacing=Math.min(spacing,Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));}
      const along=width*Math.abs(m.a/unit)+height*Math.abs(m.b/unit)+2,gap=width*Math.abs(m.c/unit)+height*Math.abs(m.d/unit)+3,rows=Math.min(numbers.length,Math.max(1,Math.ceil(along/Math.max(.01,spacing)))),angle=Math.atan2(m.b,m.a)*180/Math.PI;
      for(const [i,group]of numbers.entries()){const screen=new DOMPoint(points[i].x,points[i].y),offset=target/2+8+(i%rows)*gap;screen.x-=m.c/unit*offset;screen.y-=m.d/unit*offset;const local=screen.matrixTransform(m.inverse());group.setAttribute('transform',`translate(${local.x} ${local.y}) rotate(${-angle})`);}
    }
    const badge=svg.querySelector('.course-track-name');if(badge)trackBadge(svg,{widthCm:Number(badge.dataset.w),heightCm:Number(badge.dataset.h)},badge.dataset.label,badge.dataset.mirrored==='true');
  }
  function refresh(){pending=false;for(const svg of document.querySelectorAll('#svgMount .table-svg,#lklLessonTable')){if(!observed.has(svg)){observed.add(svg);resize.observe(svg);}apply(svg);}}
  function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
  const resize=new ResizeObserver(schedule);
  function start(){new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});window.addEventListener('resize',schedule);schedule();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  return {apply,diameter,courseFrame,trackBadge};
})();

/* Introductory explanation. Reads table dimensions; never edits measurements. */
window.ThreeBMeetsysteemIntro={create({geometry,route,onContinue,onClose}){
  const key='3b-meetsysteem-intro-v1',ns='http://www.w3.org/2000/svg';let step=0,view='W',exampleP=0,exampleW=5,parallelLesson=false,mirrored=false,drawWidth=0,demo=false,demoFrame=0;
  const dialog=document.createElement('dialog');dialog.id='meetsysteemIntro';dialog.setAttribute('aria-labelledby','meetIntroTitle');
  dialog.innerHTML='<header><h2 id="meetIntroTitle">De Waaier<small style="display:block;font-size:15px;font-weight:500">Van Top tot Teen</small><small style="display:block;font-size:13px;font-weight:500">Kruins tafel · metingen van Kruin</small></h2><button id="closeMeetIntro" type="button" aria-label="Introductie sluiten">×</button></header><div class="meet-intro-layout"><section class="meet-intro-stage"><p id="meetIntroOrientation">Links is west, rechts is oost; boven is noord, onder is zuid.</p><button type="button" id="meetIntroMirror" aria-pressed="false">Spiegelen · naar oost</button><svg id="meetIntroTable" role="img" aria-label="Benedenacquit 0 en de eerste lijnen"></svg></section><section class="meet-intro-info"><div class="course-progress-row"><p id="meetIntroProgress"></p><button type="button" id="meetIntroTableSize"></button></div><button type="button" id="meetIntroSystem">Meetsysteem</button><h3 id="meetIntroHeading"></h3><div id="meetIntroText"></div><nav id="meetIntroViews" aria-label="Twee views"><button type="button" data-meet-view="P">P · Parallel</button><button type="button" data-meet-view="W">Waaier</button></nav><label id="meetIntroExampleControl">Voorbeeld <select id="meetIntroExample" aria-label="Voorbeeld kiezen"></select></label><button type="button" id="meetIntroDemo" hidden>▶ Demo opnieuw</button><p id="meetIntroViewDescription"></p><nav class="meet-intro-navigation"><button id="previousMeetIntro" type="button">← Vorige</button><button id="nextMeetIntro" type="button">Volgende →</button></nav></section></div>';
  const style=document.createElement('style');style.textContent='#meetsysteemIntro{box-sizing:border-box;width:min(940px,calc(100vw - 16px));max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);padding:14px;margin:auto;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;font:16px/1.5 system-ui;overflow:auto}#meetsysteemIntro::backdrop{background:#0008}#meetsysteemIntro header{position:sticky;top:-14px;z-index:3;background:#faf8ef;display:flex;align-items:center;justify-content:space-between;gap:10px}#meetsysteemIntro h2{font-size:20px;margin:0}#meetsysteemIntro h3{font-size:19px}#meetsysteemIntro button{min-height:44px;padding:7px 12px;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30;font:inherit;cursor:pointer}#meetsysteemIntro button:disabled{opacity:.45}#meetsysteemIntro [aria-pressed=true]{background:#176f4f;color:white}.meet-intro-layout{display:grid;grid-template-columns:minmax(220px,1fr) minmax(240px,1.2fr);gap:18px}.meet-intro-stage{min-width:0;position:sticky;top:var(--meet-intro-header,64px);align-self:start}#meetIntroOrientation{font-size:13px;margin:3px 0}#meetIntroMirror{font-size:13px!important;margin-bottom:5px}#resumeMeetIntro[hidden]{display:none}#meetIntroTable{display:block;width:100%;height:min(66dvh,600px);background:#704725;border-radius:8px}.meet-intro-navigation,#meetIntroViews{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#meetIntroExercise{padding:10px;background:#e4eee6;border-radius:6px;font-weight:600}#meetIntroProgress{font-size:14px}#meetIntroViewDescription{font-size:14px}#meetIntroViews[hidden],#meetIntroExampleControl[hidden]{display:none}#meetIntroExample{font:inherit;min-height:44px;max-width:100%;padding:6px}@media(max-width:650px){#meetsysteemIntro{padding:10px}.meet-intro-layout{grid-template-columns:minmax(0,1fr);gap:6px}#meetIntroTable{height:36dvh;min-height:180px}.meet-intro-stage{z-index:1;background:#faf8ef}.meet-intro-info h3{margin:8px 0}.meet-intro-info p{margin:8px 0}}';
  // Keep navigation outside the scrolling explanation, as in the line lessons.
  dialog.append(dialog.querySelector('.meet-intro-navigation'));
  style.textContent+=`
  #meetsysteemIntro{width:min(1120px,calc(100dvw - 16px));height:calc(100dvh - 16px);max-height:calc(100dvh - 16px);padding:12px;overflow:hidden}
  #meetsysteemIntro[open]{display:grid;grid-template-rows:76px minmax(0,1fr) auto;gap:10px}
  #meetsysteemIntro>header{position:static;min-width:0;min-height:0;height:76px;box-sizing:border-box;padding:0 0 8px;border-bottom:1px solid #b6c7bd}
  #meetsysteemIntro>header h2{font-size:19px;line-height:1.2;min-width:0}
  #meetsysteemIntro>header>button{min-width:44px;height:44px;flex-shrink:0;padding:4px;font-size:22px}
  #meetsysteemIntro .meet-intro-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.85fr);gap:16px;min-height:0;overflow:hidden}
  #meetsysteemIntro .meet-intro-stage{position:static;display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:6px;min-height:0;align-self:stretch;overflow:hidden}
  #meetsysteemIntro #meetIntroOrientation{margin:0}
  #meetsysteemIntro #meetIntroMirror{justify-self:start;margin:0}
  #meetsysteemIntro #meetIntroTable{width:100%;height:100%;min-height:0;max-height:100%}
  #meetsysteemIntro .meet-intro-info{min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-right:8px}
  #meetsysteemIntro>.meet-intro-navigation{display:grid;grid-template-columns:1fr 1fr;position:static;margin:0;padding:8px 0 0;border-top:1px solid #b6c7bd;gap:8px;min-width:0}
  #meetsysteemIntro>.meet-intro-navigation button{box-sizing:border-box;margin:0;min-width:0;height:44px;min-height:44px;font-size:15px;padding:4px;white-space:nowrap}
  @media(max-width:600px) and (orientation:portrait){
    #meetsysteemIntro{padding:8px}
    #meetsysteemIntro[open]{gap:6px}
    #meetsysteemIntro .meet-intro-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1.3fr) minmax(0,1fr);gap:10px}
    #meetsysteemIntro .meet-intro-info{border-top:1px solid #b6c7bd;padding-top:6px}
  }
  @media(orientation:landscape) and (max-height:500px){
    #meetsysteemIntro{padding:6px}
    #meetsysteemIntro[open]{grid-template-rows:60px minmax(0,1fr) auto;gap:4px}
    #meetsysteemIntro>header{height:60px;padding-bottom:3px}
    #meetsysteemIntro>header h2{font-size:16px;line-height:1.1}
    #meetsysteemIntro .meet-intro-layout{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
    #meetsysteemIntro>.meet-intro-navigation{padding-top:4px}
  }`;
  style.textContent+='#meetsysteemIntro #meetIntroSystem{display:inline-flex;align-items:center;min-height:44px;margin:0;padding:0 2px;border:0;background:transparent;color:#176f4f;font-size:15px;text-decoration:underline}';
  document.head.append(style);document.body.append(dialog);const $=id=>dialog.querySelector('#'+id),svg=$('meetIntroTable');
  const introSteps=[
    {title:'De Waaier vanuit benedenacquit 0',text:'<p><strong>Meten is weten.</strong> Kruin begon aan de echte tafel: VIJF, de +/−-standen, daarna ZES. Je bekijkt eerst zijn resultaten, daarna meet je jouw LKL-patroon.</p><p>Het benedenacquit is jouw vaste vertrekpunt <strong>0</strong>. Links is west, rechts oost; boven noord en onder zuid.</p><p>Kijk hoe de eerste lijnen vanuit 0 naar de lange band uitwaaieren.</p>'},
    {title:'Waaier · probeer ZES en ZEVEN',text:'<p>Het vertrek blijft 0; de richting verandert. Kies <strong>ZES</strong> en daarna <strong>ZEVEN</strong>.</p><p>De getallen 40, 50, 60 enzovoort zijn A-waarden van de Neuslijnen. <a href="?cursus=les&amp;les=13&amp;leerspoor=VIJF" data-explanation-lesson="13">Uitleg: lijnen · V, R en A</a>.</p>'},
    {title:'VIJF · volg de Neus',text:'<p>Kijk naar de Neus van <strong>VIJF</strong> en zijn verlenging naar A = 50. Volg daarna het hele spoor lijn voor lijn.</p><p><a href="?cursus=les&amp;les=7&amp;leerspoor=VIJF" data-explanation-lesson="7">Uitleg: Neus en neuslengte</a>.</p>'},
    {title:'VIJF · herken de Romp',text:'<p>De <strong>doelbal (de rode bal)</strong> noemen we vanaf nu <strong>Rood</strong>. Rood ligt hier op de Romp van VIJF.</p><p>Bekijk de Romp; de Neus blijft gedempt zichtbaar. <a href="?cursus=les&amp;les=8&amp;leerspoor=VIJF" data-explanation-lesson="8">Uitleg: Karkas</a>.</p>'}
  ];
  const parallelSteps=[
    {title:'Parallel · verschuif de Neus',text:'<p>Vergelijk de Neuslijnen. Kies een +/−-stand; bekijk daarna het volledige spoor.</p>'},
    {title:'Probeer + en −',text:'<p>Kies <strong>VIJF+1</strong> en daarna <strong>VIJF−1</strong>. Vergelijk ze met VIJF. + en − benoemen de parallelstand.</p>'},
    {title:'Wissel tussen Parallel en Waaier',text:'<p>Gebruik de twee knoppen. Wat verandert er bij P, en wat bij Waaier? Probeer het vóór je verdergaat.</p>'}
  ];
  function el(tag,attrs={},text){if(mirrored){attrs={...attrs};for(const k of ['cx','x1','x2'])if(attrs[k]!==undefined)attrs[k]=drawWidth-Number(attrs[k]);if(attrs.x!==undefined)attrs.x=drawWidth-Number(attrs.x)-(tag==='rect'?Number(attrs.width||0):0);if(attrs['text-anchor']==='start')attrs['text-anchor']='end';else if(attrs['text-anchor']==='end')attrs['text-anchor']='start';}const node=document.createElementNS(ns,tag);for(const [name,value]of Object.entries(attrs))node.setAttribute(name,value);if(text!==undefined)node.textContent=text;svg.append(node);return node;}
  function draw(){cancelAnimationFrame(demoFrame);for(const a of svg.getAnimations({subtree:true}))a.cancel();const g=geometry(),w=g.widthCm,h=g.heightCm,m=Math.max(13,(g.dotOffsetCm||0)+14),x=route?.('VIJF',g.table)?.neusPart?.from?.x,y=route?.('VIJF',g.table)?.neusPart?.from?.y,unit=Math.max(.1,Math.min(svg.clientWidth/(w+2*m)||1,svg.clientHeight/(h+2*m)||1)),numberSize=Math.max(4,10/unit),labelSize=Math.max(5,13/unit);drawWidth=w;dialog.style.setProperty('--meet-intro-header',(dialog.querySelector('header').getBoundingClientRect().height+6)+'px');svg.dataset.demoProgress='0';svg.replaceChildren();svg.setAttribute('viewBox',[-m,-m,w+2*m,h+2*m].join(' '));svg.dataset.table=g.table;svg.dataset.view=view;
    el('rect',{x:0,y:0,width:w,height:h,fill:'#176f4f',stroke:'#e7c66e','stroke-width':1});window.ThreeBTableMarks.drawHalves(svg,g);const defs=document.createElementNS(ns,'defs');for(const [id,fill]of [['introArrowSelected','#ffdc68'],['introArrowOther','#82dcd4']]){const marker=document.createElementNS(ns,'marker');for(const [k,v]of Object.entries({id,viewBox:'0 0 6 6',refX:6,refY:3,markerWidth:4,markerHeight:4,orient:'auto'}))marker.setAttribute(k,v);const path=document.createElementNS(ns,'path');path.setAttribute('d','M0 0 L6 3 L0 6 Z');path.setAttribute('fill',fill);marker.append(path);defs.append(marker);}svg.append(defs);
    for(const band of ['west','noord','oost','zuid'])for(let value=0;value<=(band==='west'||band==='oost'?80:40);value+=10){const p=SpoorGeometry.point({band,value},g);el('circle',{cx:p.x,cy:p.y,r:1.1,fill:'#fff8dc','data-intro-band':band,'data-value':value});el('text',{x:p.x+(band==='west'?-3:band==='oost'?3:0),y:p.y+(band==='noord'?-3:band==='zuid'?5:1.5),'font-size':numberSize,'text-anchor':band==='west'?'end':band==='oost'?'start':'middle',fill:'#fff8dc','data-stipnummer':value},String(value));}
    {const choices=view==='P'?[-2,-1,0,1,2,3].map(offset=>({example:offset,track:'VIJF'+(offset>0?'+'+offset:offset<0?offset:'')})):[4,5,6,7,8].map(example=>({example,track:{4:'VIER',5:'VIJF',6:'ZES',7:'ZEVEN',8:'ACHT'}[example]}));for(const choice of choices){const selected=choice.example===(view==='P'?exampleP:exampleW);if(view==='W'&&!parallelLesson&&(step>=2||step===1&&demo&&selected))continue;let actual;try{actual=route?.(choice.track,g.table);}catch(_){}const part=actual?.neusPart;if(!part)continue;el('line',{'data-intro-line':view,'data-source-track':choice.track,'data-example':choice.example,'data-highlighted':String(selected),'marker-end':selected?'url(#introArrowSelected)':'url(#introArrowOther)',x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:selected?'#ffdc68':'#82dcd4','stroke-width':selected?2.1:1,opacity:selected?1:.7});}
      if(!parallelLesson&&(step>=2||step===1&&demo)){let measured;try{measured=route?.();}catch(_){}for(const part of (measured?.journey||[]).filter(p=>step===1&&demo||p.key==='neus'||step===3&&p.key==='romp'))el('line',{'data-intro-spoor':part.key,x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:'#ffdc68',opacity:step===3&&part.key==='neus'?.35:1,'stroke-width':2.1,'marker-end':'url(#introArrowSelected)'});for(const [key,side] of (step===3?[['romp','from'],['romp','to']]:[['neus','to']])){const ref=measured?.route?.[key]?.[side],part=measured?.journey?.find(p=>p.key===key);if(!ref||!part)continue;const p=SpoorGeometry.point(ref,g),anchor=side==='from'?part.from:part.fullTo||part.to;el('line',{'data-intro-reference':key,'data-side':side,'data-value':ref.value,x1:anchor.x,y1:anchor.y,x2:p.x,y2:p.y,stroke:'#ffdc68','stroke-width':1,'stroke-dasharray':'2 2'});el('circle',{cx:p.x,cy:p.y,r:2.2,fill:'none',stroke:'#ffdc68','stroke-width':1});}}
      if(demo){const parts=[...svg.querySelectorAll(parallelLesson?'[data-intro-line][data-highlighted=true]':step===0?'[data-intro-line=W]':step===3?'[data-intro-spoor=romp]':'[data-intro-spoor]')].map(node=>{const p={node,x1:+node.getAttribute('x1'),y1:+node.getAttribute('y1'),x2:+node.getAttribute('x2'),y2:+node.getAttribute('y2')};node.setAttribute('x2',p.x1);node.setAttribute('y2',p.y1);return p;}),start=performance.now();const tick=now=>{const progress=(now-start)/700;parts.forEach((p,i)=>{const t=Math.max(0,Math.min(1,progress-i));p.node.setAttribute('x2',p.x1+(p.x2-p.x1)*t);p.node.setAttribute('y2',p.y1+(p.y2-p.y1)*t);});svg.dataset.demoProgress=String(Math.min(1,progress/parts.length));if(progress<parts.length)demoFrame=requestAnimationFrame(tick);};demoFrame=requestAnimationFrame(tick);}
      if(!parallelLesson&&step===3){let measured;try{measured=route?.();}catch(_){}const body=measured?.rompPart||measured?.journey?.find(p=>p.key==='romp');if(body){const p={x:body.from.x+(body.to.x-body.from.x)*.55,y:body.from.y+(body.to.y-body.from.y)*.55};el('circle',{cx:p.x,cy:p.y,r:measured.radiusCm,fill:'#f34d4d',stroke:'#222','stroke-width':.4,'data-intro-rood':'true'});el('text',{x:p.x+measured.radiusCm+2,y:p.y,'font-size':Math.max(4.4,11/unit),fill:'white','data-rood-label':'true'},'doelbal');}}
      el('text',{x:w/2,y:8,'font-size':labelSize,'text-anchor':'middle',fill:'#ffdc68','font-weight':800},!parallelLesson&&step===0?'Waaier · VIER–ACHT':demo&&step===1&&!parallelLesson?'Demo VIJF · LKL':!parallelLesson&&step>=2?'VIJF · '+(step===3?'Romp':'Neus'):view==='P'?'P · VIJF'+(exampleP?(exampleP>0?'+':'−')+Math.abs(exampleP):''):'Waaier · '+exampleW+' · '+['NUL','EEN','TWEE','DRIE','VIER','VIJF','ZES','ZEVEN','ACHT'][exampleW]);
    }
    el('circle',{'data-intro-zero':'',cx:x,cy:y,r:Math.max(3.6,10/unit),fill:'#ffdc68',stroke:'#173b30','stroke-width':.7});el('text',{x,y:y+labelSize*.35,'font-size':labelSize,'font-weight':800,'text-anchor':'middle',fill:'#173b30'},'0');el('text',{x:x+Math.max(6,14/unit),y:y+2,'font-size':Math.max(4.4,11/unit),fill:'white'},'acquit 0');
    if(!parallelLesson&&(step>=2||step===1&&demo))window.ThreeBUniformBalls.trackBadge(svg,g,'VIJF',mirrored);
  }
  function render(){const s=(parallelLesson?parallelSteps:introSteps)[step];dialog.querySelector('.meet-intro-info').scrollTop=0;dialog.dataset.step=step;dialog.dataset.view=view;$('meetIntroProgress').textContent=(parallelLesson?'Parallel · stap ':'Introductie · stap ')+(step+1)+' van '+(parallelLesson?parallelSteps:introSteps).length+' · '+(geometry().table==='groot'?'Groot':'Klein');$('meetIntroProgress').textContent=$('meetIntroProgress').textContent.replace(/ · (Klein|Groot)$/,'');$('meetIntroTableSize').textContent=(geometry().table==='groot'?'Groot':'Klein')+' ⇄';$('meetIntroTableSize').setAttribute('aria-label','Wissel cursustafel');$('meetIntroHeading').textContent=s.title;Kaart3B.mark($('meetIntroProgress'),(parallelLesson?'IP':'IW')+(step+1),'./',{cursus:'waaier',stap:step,parallelIntro:parallelLesson?1:0,uCourse:1});$('meetIntroText').innerHTML=s.text;const later=$('meetIntroLater');if(later){const content=document.createElement('template');content.innerHTML=window.THREEB_SYSTEM_GUIDE_HTML||'';const corrections=content.content.querySelector('.course-corrections');if(corrections){later.replaceChildren();const summary=document.createElement('summary');summary.textContent='Later: correcties';later.append(summary,corrections.cloneNode(true));}}$('meetIntroViews').hidden=!parallelLesson;$('meetIntroDemo').hidden=false;$('meetIntroExampleControl').hidden=!parallelLesson&&(step===0||step>=2);const select=$('meetIntroExample');select.replaceChildren();for(const value of view==='P'?[-2,-1,0,1,2,3]:[4,5,6,7,8]){const name=view==='P'?'VIJF'+(value?(value>0?'+':'−')+Math.abs(value):''):value+' · '+['NUL','EEN','TWEE','DRIE','VIER','VIJF','ZES','ZEVEN','ACHT'][value];select.add(new Option(name,String(value)));}select.value=String(view==='P'?exampleP:exampleW);$('meetIntroMirror').setAttribute('aria-pressed',String(mirrored));$('meetIntroMirror').textContent=mirrored?'Spiegelen · terug naar west':'Spiegelen · naar oost';$('previousMeetIntro').disabled=step===0;$('nextMeetIntro').textContent='Volgende →';$('meetIntroViewDescription').textContent=step||parallelLesson?(view==='P'?'Probeer een +/−-stand.':'Probeer ZES en ZEVEN.'):'Ik houd mijn vaste referentiepunt in het zicht.';if(step||parallelLesson)$('meetIntroViewDescription').textContent+=' Voorbeeld: '+select.selectedOptions[0].textContent+'.';if(!parallelLesson&&step>=2)$('meetIntroViewDescription').textContent=step===3?'Bekijk waar Rood ligt.':'Volg de getoonde lijn.';for(const button of dialog.querySelectorAll('[data-meet-view]'))button.setAttribute('aria-pressed',String(button.dataset.meetView===view));draw();window.ThreeBLinkNamedTerms?.(dialog);}
  $('meetIntroTableSize').onclick=()=>{window.ThreeBTableText.update({courseTable:geometry().table==='klein'?'groot':'klein'});render();};
  $('meetIntroSystem').onclick=()=>window.openThreeBMeetsysteem?.();
  $('meetIntroDemo').onclick=()=>{demo=true;if(!parallelLesson&&step===1)exampleW=5;render();};$('meetIntroMirror').onclick=()=>{mirrored=!mirrored;render();};
  $('meetIntroExample').onchange=e=>{demo=false;if(view==='P')exampleP=Number(e.target.value);else exampleW=Number(e.target.value);render();};window.addEventListener('resize',()=>{if(dialog.open)requestAnimationFrame(draw);});
  const close=()=>{cancelAnimationFrame(demoFrame);for(const a of svg.getAnimations({subtree:true}))a.cancel();dialog.close();onClose?.();};$('closeMeetIntro').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});$('previousMeetIntro').onclick=()=>{if(step){step--;demo=true;render();dialog.scrollTop=0;}};$('nextMeetIntro').onclick=()=>{if(step<(parallelLesson?parallelSteps:introSteps).length-1){step++;demo=true;dialog.scrollTop=0;if(!parallelLesson&&step>=2){view='W';exampleW=5;}render();}else{if(!parallelLesson)try{localStorage.setItem(key,'1');}catch(_){}cancelAnimationFrame(demoFrame);dialog.close();onContinue({parallel:parallelLesson});}};for(const button of dialog.querySelectorAll('[data-meet-view]'))button.onclick=()=>{view=button.dataset.meetView;render();};
  return {pause(){cancelAnimationFrame(demoFrame);for(const a of svg.getAnimations({subtree:true}))a.pause();},completed(){try{return localStorage.getItem(key)==='1';}catch(_){return false;}},open({parallel=false,at=0}={}){mirrored=false;parallelLesson=parallel;step=Math.max(0,Math.min((parallel?parallelSteps:introSteps).length-1,Number(at)||0));demo=true;view=parallel?'P':'W';exampleP=0;exampleW=5;render();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;requestAnimationFrame(()=>{draw();dialog.scrollTop=0;});}};
}};

/* Read-only KZ matching: finite measured centre paths, contact at r1+r3. */
window.ThreeBKzSolver=(()=>{
  function distance(p,part){
    if(!part)return Infinity;const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y,l2=dx*dx+dy*dy;if(!l2)return Infinity;
    const u=Math.max(0,Math.min(1,((p.x-part.from.x)*dx+(p.y-part.from.y)*dy)/l2));
    return Math.hypot(p.x-part.from.x-u*dx,p.y-part.from.y-u*dy);
  }
  function contact(part,center,D){
    if(!part||!Number.isFinite(D)||D<=0)return null;
    const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y,length=Math.hypot(dx,dy);if(length<1e-9)return null;
    const ux=dx/length,uy=dy/length,along=(center.x-part.from.x)*ux+(center.y-part.from.y)*uy,perp=(center.x-part.from.x)*uy-(center.y-part.from.y)*ux;
    if(Math.abs(perp)>D)return null;
    const travel=along-Math.sqrt(Math.max(0,D*D-perp*perp));
    return travel>=0&&travel<=length?{x:part.from.x+travel*ux,y:part.from.y+travel*uy}:null;
  }
  function solutions(tracks,center,targetRadius){
    const result=[];
    for(const track of tracks){
      const body=track.rompPart,cross=track.kruisPart,D=track.radiusCm+targetRadius;
      const bodyContact=contact(body,center,D);
      if(bodyContact)result.push({track:track.track,kind:'romp',contact:bodyContact,part:body,trackData:track,distance:distance(center,body)});
      // A route that hits Rood on Romp cannot first reach it on Kruis.
      if(body&&cross&&distance(center,body)>D+1e-8&&Math.hypot(body.to.x-cross.from.x,body.to.y-cross.from.y)<1e-4){
        const crossContact=contact(cross,center,D);
        if(crossContact)result.push({track:track.track,kind:'kruis',contact:crossContact,part:cross,trackData:track,distance:distance(center,cross)});
      }
    }
    return result.sort((a,b)=>a.distance-b.distance||a.track.localeCompare(b.track,'nl',{numeric:true}));
  }
  return {distance,contact,solutions};
})();

/* Fixed course sequence. Animation reads shared band-ball positions, never writes measurements. */
window.installThreeBLklLesson=adapter=>{
  const showKruinTopics=new URLSearchParams(location.hash.slice(1)).get('owner')==='kruin';
  const actions=document.querySelector('#explanationCarousel .course-header-actions');if(!actions)return;
  const names={neus:'Neus',kop:'Kop',nek:'Nek',romp:'Romp',kruis:'Kruis',been:'Been',hiel:'Hiel',uitloop:'Uitloop na Hiel'},order=['neus','kop','nek','romp','kruis','been'],colors={neus:'#59bdec',kop:'#edb55b',nek:'#ad9be5',romp:'#37d3b2',kruis:'#ed88b6',been:'#d2dd68',hiel:'#edb55b',uitloop:'#edb55b'};
  const explanations={neus:'Ik volg mijn speelbal vanaf de afstoot naar de eerste lange band: West.',kop:'Volg de Kop van West naar Noord.',nek:'Na de Kop volgt de Nek, van de noordband naar de lange oostband. De Nek verbindt Kop en Romp.',romp:'Volg de Romp van dit spoor vanaf de oostband.',kruis:'Na de Romp volgt het Kruis. Ik blijf dezelfde bal volgen; ik spring niet naar een andere lijn.',been:'Na het Kruis volgt het Been. De schematische LKL-weergave eindigt op 45% van Been; aan tafel speel je tot hoogstens half Been.',hiel:'Na Been volgt Hiel. In het afzonderlijke 6–7-patroon wordt de hele Hiel doorlopen.'};
  const lessons=[{track:'VIJF',title:'H1 · VIJF lijn na lijn'},{track:'VIJF',title:'H1 · Romp en Neus'},{track:'VIJF',title:'H2 · De Parallel van VIJF'},{track:'VIJF',title:'H2 · Kruis-zones'},{track:'VIJF',title:'Later · Via bal 2'},{track:'VIJF',title:'H3 · Correctie'},{track:'VIJF',title:'Aankomsten op ZUID'},{track:'ZES',title:'H2 · Neuzen'},{track:'VIJF',title:'H1 · Karkas'},{track:'VIER-1',title:'H2 · BIBU / BUBI'},{track:'VIJF',title:'H4 · Vergelijk Klein en Groot'},{track:'ACHT',title:'H4 · ACHT: Romp V 45/48'},{track:'VIJF',title:'H1 · Patroon en meetbasis'},{track:'VIJF',title:'Lijnen · V, R en A'},{track:'VIJF',title:'Zelf · jouw LKL-patroon'},{track:'VIJF',title:'Metingen en stippellijnen'},{track:'VIJF',title:'Aankomsten op ZUID'}];
  const southOverviewLesson=lessons.length-1;
  const coursePatterns=['VIJF','VIER','ZES','ZEVEN','ACHT'],courseParams=new URLSearchParams(location.search);
  const legacyBrief=!coursePatterns.includes(courseParams.get('leerspoor'))&&courseParams.get('cursus')==='les'&&courseParams.get('les')==='2'&&Number(courseParams.get('stap'))>=6?['VIER','ZES','ZEVEN','ACHT'][Number(courseParams.get('stap'))-6]:null;
  const guidedUser=adapter.inputOwner?.()==='user';let referenceView=false,referenceReturn=null;
  const activeCourse=coursePatterns.includes(courseParams.get('leerspoor'))?courseParams.get('leerspoor'):legacyBrief||((courseParams.get('les')==='11')?'ACHT':courseParams.get('les')==='7'?'ZES':courseParams.get('les')==='9'||courseParams.get('tip')==='bibu'?(courseParams.get('patroon')==='ZEVEN'?'ZEVEN':'VIER'):courseParams.get('h3')==='correctie'&&coursePatterns.includes(courseParams.get('patroon'))?courseParams.get('patroon'):'VIJF');
  const chapter=(number,title,lessons,standalone=false)=>({number,title,lessons,standalone});
  const coursePrograms={
    VIJF:[chapter(5,'Lijnen · V, R en A',[13],true),chapter(1,'Herkennen',[0,1,8]),chapter(2,'Kiezen',[2,7,3]),chapter(6,'Aankomsten op ZUID',[6,southOverviewLesson],true),chapter(3,'Correctie',[5]),chapter(4,'Vergelijk Klein en Groot',[10])],
    VIER:[chapter(5,'Lijnen · V, R en A',[13],true),chapter(1,'VIER herkennen',[12]),chapter(2,'VIER gebruiken',[7,9]),chapter(6,'Aankomsten op ZUID',[6],true)],
    ZES:[chapter(5,'Lijnen · V, R en A',[13],true),chapter(1,'ZES herkennen',[12]),chapter(2,'ZES gebruiken',[7,3]),chapter(6,'Aankomsten op ZUID',[6],true),chapter(3,'Correctie bij ZES',[5])],
    ZEVEN:[chapter(5,'Lijnen · V, R en A',[13],true),chapter(1,'ZEVEN herkennen',[12]),chapter(2,'ZEVEN gebruiken',[7,9,3]),chapter(6,'Aankomsten op ZUID',[6],true)],
    ACHT:[chapter(5,'Lijnen · V, R en A',[13],true),chapter(1,'ACHT herkennen',[12]),chapter(2,'ACHT gebruiken',[7,3]),chapter(6,'Aankomsten op ZUID',[6],true),chapter(4,'Vergelijk Klein en Groot',[11])]
  };
  const referenceOnlyLessons=new Set([8,13,...(activeCourse==='VIJF'?[7,3,5,10]:[])]);
  const courseChapters=coursePrograms[activeCourse],courseOrder=activeCourse==='VIJF'?[0,1,6,15,14,2,southOverviewLesson]:courseChapters.flatMap(chapter=>chapter.lessons).filter(number=>!referenceOnlyLessons.has(number)).flatMap(number=>number===6?[number,15,14]:[number]),chapterOf=number=>number===14||number===15?1:courseChapters.find(chapter=>chapter.lessons.includes(number))?.number||0;
  const isReferenceLesson=number=>referenceOnlyLessons.has(number)&&courseChapters.some(chapter=>chapter.lessons.includes(number));
  const plainLessonTitle=title=>String(title).replace(/^(?:H\d+|Les \d+) · /,'');const courseLessonLabel=n=>'Les '+(courseOrder.indexOf(n)+2)+' · '+plainLessonTitle(activeCourse==='VIJF'&&n===6?'Romp op Zuid':lessons[n].title);
  const nextLesson=()=>courseOrder.includes(lesson)?courseOrder[courseOrder.indexOf(lesson)+1]:undefined,previousLesson=()=>courseOrder.includes(lesson)?courseOrder[courseOrder.indexOf(lesson)-1]:undefined;
  function courseUrl(pattern,number=null,extra={}){const url=new URL(location.href),version=url.searchParams.get('v'),isolatedCourse=url.searchParams.get('uCourse'),profile=url.searchParams.get('meetprofiel'),config=url.searchParams.get('config');url.search='';url.searchParams.set('cursus',number===null?'inhoud':'les');url.searchParams.set('leerspoor',pattern);if(number!==null)url.searchParams.set('les',String(number));for(const [key,value]of Object.entries(extra))url.searchParams.set(key,String(value));if(isolatedCourse==='1')url.searchParams.set('uCourse','1');if(profile)url.searchParams.set('meetprofiel',profile);if(version)url.searchParams.set('v',version);if(config)url.searchParams.set('config',config);if(window.ThreeBUserSpace?.id)url.searchParams.set('ruimte',window.ThreeBUserSpace.id);return url.href;}
  let courseScreenSynced=false;function syncCourseScreen(){if(courseScreenSynced)return;adapter.selectCoursePattern?.(activeCourse);courseScreenSynced=true;}
  function lessonCourse(number){return ({0:'VIJF',1:'VIJF',2:'VIJF',4:'VIJF',6:'VIJF',8:'VIJF',10:'VIJF',11:'ACHT',9:(activeCourse==='ZEVEN'?'ZEVEN':'VIER'),3:'VIJF',5:'VIJF'})[number]||activeCourse;}


  let lesson=0,index=0,data=null,frame=0,progress=0,started=0,running=false,demoAnimations=[],reference=false,lineNode,ballNode,markNode;
  const d=document.createElement('dialog');d.id='lklLesson1';d.setAttribute('aria-labelledby','lklLessonTitle');
  d.innerHTML=`<header><h2 id="lklLessonTitle"></h2><button type="button" id="closeLklLesson" aria-label="Cursus sluiten">×</button></header><p id="lklLessonSource"></p><p id="lklCourseBasis">Je kijkt naar Kruins tafel. Eerst bekijk je Kruins meetresultaten op Zuid. Daarna meet je zelf, spoor voor spoor.</p><p id="lklLessonProgress"></p><p id="lklDiamondCaption" hidden></p><div class="lkl-lesson-layout"><svg id="lklLessonTable" role="img" aria-label="De bal volgt het LKL-spoor lijn na lijn"></svg><section><p id="lklFixedQuestions"><strong>LKL · lang–kort–lang</strong></p><h3 id="lklExerciseTitle"></h3><p id="lklExerciseText"></p><p id="lklRouteSequence" aria-label="Lijnvolgorde"></p><p id="lklApproach">De bal volgt het spoor lijn na lijn.</p><p id="lklAnimationStatus" role="status" aria-live="polite"></p><p id="lklGeometryNotice"></p><fieldset id="courseRunOutConfig" hidden><legend>Config · uitloop van dit basisspoor</legend><label>Na Hiel (cm) <input id="courseRunOutCm" required type="number" min="0" max="100" step="1"></label><button type="button" id="saveCourseRunOut">Bewaar uitloop</button><p id="courseRunOutStatus" role="status"></p></fieldset><button type="button" id="harderLkl">Harder lopende bal → 6–7 banden</button><button type="button" id="lklRoll">Pauze</button><button type="button" id="repeatLklLine">Demo opnieuw</button><p id="lklCourseSimulationNote">Dit is een weergave van het actieve spoor, geen voorspelling van snelheid. Rood staat alvast op de Romp; bal 2 en de volledige carambole komen later.</p></section></div><nav id="lklStepNavigation" aria-label="Lesstappen"><button type="button" id="previousLklExercise">← Vorige stap</button><button type="button" id="nextLklExercise">Volgende stap →</button><button type="button" id="repeatLklLesson">Les opnieuw</button></nav><nav id="lklLessonNavigation" aria-label="Lessen"><button type="button" id="previousLklLesson">← Vorige les</button><button type="button" id="nextLklLesson">Volgende les →</button><button type="button" id="lessonToIndependent">Naar tafel ↔</button></nav>`;
  document.body.append(d);const $=id=>d.querySelector('#'+id),svg=$('lklLessonTable'),ns='http://www.w3.org/2000/svg';
  const layout=d.querySelector('.lkl-lesson-layout'),info=layout.querySelector('section');info.className='lkl-course-info';
  const stage=document.createElement('section');stage.className='lkl-course-stage';stage.setAttribute('aria-label','Vaste cursustafel');layout.prepend(stage);stage.append(svg,$('lklDiamondCaption'));
  let courseFullscreen=false,courseOwnFullscreen=false;
  const courseFullscreenButton=document.createElement('button');courseFullscreenButton.id='courseFullscreen';courseFullscreenButton.type='button';stage.append(courseFullscreenButton);
  const fullscreenNavigation=document.createElement('nav');fullscreenNavigation.id='courseFullscreenNavigation';fullscreenNavigation.hidden=true;fullscreenNavigation.setAttribute('aria-label','Volgende stap in fullscreen');fullscreenNavigation.innerHTML='<button type="button" id="courseFullscreenPrevious">← Vorige</button><button type="button" id="courseFullscreenNext">Volgende →</button>';stage.append(fullscreenNavigation);
  function syncFullscreenNavigation(){
    fullscreenNavigation.hidden=true;
    if(!courseFullscreen||!d.open||!matchMedia('(max-width:1000px),(pointer:coarse)').matches)return;
    const matrix=svg.getScreenCTM(),box=svg.viewBox.baseVal,bounds=stage.getBoundingClientRect(),viewport=window.visualViewport;
    if(!matrix||!box.width||!box.height)return;
    const tableBottom=new DOMPoint(box.x+box.width/2,box.y+box.height).matrixTransform(matrix).y;
    let bottom=Math.min(bounds.bottom,(viewport?.offsetTop||0)+(viewport?.height||innerHeight));
    const dock=document.getElementById('correctionTargetDock');if(dock&&!dock.hidden&&getComputedStyle(dock).display!=='none'){const r=dock.getBoundingClientRect();bottom=Math.min(bottom,r.top-6);}
    bottom-=parseFloat(getComputedStyle(fullscreenNavigation).marginBottom)||0;const free=bottom-tableBottom;fullscreenNavigation.dataset.freeBottom=String(free);fullscreenNavigation.dataset.tableBottom=String(tableBottom);
    if(free<56)return;
    const previous=$('previousLklExercise'),next=$('nextLklExercise');$('courseFullscreenPrevious').disabled=previous.disabled;$('courseFullscreenNext').disabled=next.disabled;$('courseFullscreenNext').setAttribute('aria-label',next.textContent.trim());$('courseFullscreenNext').textContent=next.textContent.trim();
    fullscreenNavigation.style.top=(Math.max(tableBottom+6,bottom-50)-bounds.top)+'px';fullscreenNavigation.hidden=false;
  }
  $('courseFullscreenPrevious').onclick=()=>{$('previousLklExercise').click();requestAnimationFrame(syncFullscreenNavigation);};$('courseFullscreenNext').onclick=()=>{$('nextLklExercise').click();requestAnimationFrame(syncFullscreenNavigation);};
  window.addEventListener('resize',()=>requestAnimationFrame(syncFullscreenNavigation));window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(syncFullscreenNavigation));new MutationObserver(()=>requestAnimationFrame(syncFullscreenNavigation)).observe(svg,{attributes:true,attributeFilter:['viewBox','preserveAspectRatio']});
  function fitCourseFullscreen(){requestAnimationFrame(()=>{const m=svg.getScreenCTM();if(m)for(const label of svg.querySelectorAll('[data-place-label]'))label.style.fontSize=(10/Math.hypot(m.a,m.b))+'px';window.dispatchEvent(new Event('resize'));});}
  function courseFullscreenTable(active){
    if(active){if(!svg.hasAttribute('data-course-fs-label'))svg.setAttribute('data-course-fs-label',svg.getAttribute('aria-label')||'');svg.setAttribute('aria-label','Biljarttafel in volledig scherm. Sleep de ballen; gebruik Terug voor de instellingen.');svg.setAttribute('preserveAspectRatio','xMidYMid meet');}else if(svg.hasAttribute('data-course-fs-label')){svg.setAttribute('aria-label',svg.getAttribute('data-course-fs-label'));svg.removeAttribute('data-course-fs-label');}
  }
  function setCourseFullscreen(active){courseFullscreen=active;d.classList.toggle('course-fullscreen',active);d.dataset.fullscreen=String(active);courseFullscreenTable(active);courseFullscreenButton.textContent=active?'Terug':'⛶';courseFullscreenButton.setAttribute('aria-label',active?'Terug naar normaal scherm':'Volledig scherm');courseFullscreenButton.title=active?'Terug naar normaal scherm':'Volledig scherm · alleen de tafel';courseFullscreenButton.setAttribute('aria-pressed',String(active));if(!active)fullscreenNavigation.hidden=true;requestAnimationFrame(syncFullscreenNavigation);if(active)courseFullscreenButton.focus({preventScroll:true});fitCourseFullscreen();}
  async function leaveCourseFullscreen(){if(courseOwnFullscreen&&document.fullscreenElement)try{await document.exitFullscreen();}catch(_){}courseOwnFullscreen=false;setCourseFullscreen(false);}
  courseFullscreenButton.onclick=async()=>{if(courseFullscreen){await leaveCourseFullscreen();return;}setCourseFullscreen(true);if(document.fullscreenEnabled&&typeof document.documentElement.requestFullscreen==='function'){try{await document.documentElement.requestFullscreen();courseOwnFullscreen=true;if(!courseFullscreen||!d.open){await leaveCourseFullscreen();return;}}catch(_){/* The viewport layout remains available on browsers without native fullscreen. */}}fitCourseFullscreen();};
  document.addEventListener('fullscreenchange',()=>{if(courseOwnFullscreen&&!document.fullscreenElement){courseOwnFullscreen=false;setCourseFullscreen(false);}});
  d.addEventListener('close',()=>{if(courseFullscreen)leaveCourseFullscreen();});
  d.addEventListener('cancel',event=>{if(courseFullscreen){event.preventDefault();event.stopImmediatePropagation();leaveCourseFullscreen();}});
  window.addEventListener('resize',()=>{const m=svg.getScreenCTM();if(m)for(const label of svg.querySelectorAll('[data-place-label]'))label.style.fontSize=(10/Math.hypot(m.a,m.b))+'px';});
  setCourseFullscreen(false);
  info.prepend($('lklLessonProgress'));const playback=document.createElement('nav');playback.className='lkl-course-playback';playback.setAttribute('aria-label','Rollende bal');$('lklExerciseText').after(playback);playback.append($('lklRoll'),$('repeatLklLine'));
  d.querySelector('header').insertBefore($('lessonToIndependent'),$('closeLklLesson'));
  $('lklLessonNavigation').hidden=true;$('repeatLklLesson').hidden=true;
  info.append($('lklLessonSource'),$('lklCourseBasis'),$('lklLessonNavigation'),$('repeatLklLesson'));
  const style=document.createElement('style');style.textContent=`#lklLesson1,#lklUseChoice{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(940px,96vw);max-width:calc(100dvw - 16px);max-height:calc(100dvh - 16px);overflow:auto;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;padding:16px;font:16px/1.45 system-ui}#lklLesson1::backdrop,#lklUseChoice::backdrop{background:#0008}#lklLesson1 header,#lklUseChoice header{display:flex;align-items:center;justify-content:space-between;gap:12px}#lklLesson1 header{position:sticky;top:-16px;z-index:2;background:#faf8ef;border-bottom:1px solid #b6c7bd;padding:6px 0}#lklLesson1 h2,#lklUseChoice h2{font-size:21px;margin:0}#lklLesson1 button,#lklUseChoice button{min-height:44px;padding:9px 12px;margin:4px;border:1px solid #78988b;border-radius:7px;background:white;color:#173b30;font:inherit}#lklLesson1 button:disabled{opacity:.45}#closeLklLesson{flex-shrink:0;font-weight:700!important}.lkl-lesson-layout{display:grid;grid-template-columns:minmax(210px,1fr) 1.3fr;gap:20px}#lklLessonTable{width:100%;height:min(60vh,580px);background:#76502c;border-radius:8px}#lklLessonTable text{font-family:system-ui;font-weight:700;paint-order:stroke;stroke:#176548;stroke-width:1.5px;fill:white}#lklStepNavigation{position:sticky;bottom:-16px;z-index:2;display:flex;flex-wrap:wrap;gap:4px;padding:8px 0;background:#faf8ef;border-top:1px solid #b6c7bd}#lklLessonNavigation{display:flex;flex-wrap:wrap;gap:4px;padding:8px 0;border-top:1px solid #b6c7bd}#lklLessonSource{background:#e4eee6;padding:8px;border-radius:6px}#lklRouteSequence{display:flex;gap:5px;flex-wrap:wrap}#lklRouteSequence button{min-height:44px;margin:0;padding:4px 7px;border:1px solid #78988b;border-radius:5px;font-size:14px;cursor:pointer}#lklRouteSequence [aria-current=step]{background:#176f4f;color:white;font-weight:800}#lklDiamondCaption{font-weight:800;color:#173b30;background:#fff0ad;padding:7px;border-radius:6px;margin:8px 0}#lklDiamondCaption[hidden]{display:none}#lklApproach{font-size:14px}#lklAnimationStatus{font-weight:700}#courseRunOutConfig{min-width:0;margin:12px 0}#courseRunOutConfig input{box-sizing:border-box;width:100px;max-width:100%;min-height:44px;font:inherit}#changeCourseAssessment{display:none!important}#lklUseChoice{width:min(560px,94vw)}#chooseLklCourse,#chooseLklPractice{display:block;text-align:left;width:100%;margin:12px 0!important}#lklUseChoice strong,#lklUseChoice span{display:block}#lklUseModes{pointer-events:auto;grid-column:1/-1;display:grid;gap:6px;margin:8px 0;padding:10px;background:#f7f4e9;border-radius:8px;color:#173b30}#lklUseModes button{white-space:normal;min-height:44px;font:600 15px system-ui;padding:8px}#lklUseModes p{font:14px/1.4 system-ui;margin:0}#lklLevelBar{position:fixed;top:calc(var(--threeb-test-banner-height,0px) + 6px);left:50%;transform:translateX(-50%);z-index:2401;display:flex;align-items:center;gap:8px;box-sizing:border-box;max-width:calc(100vw - 16px);padding:6px 10px;border-radius:9px;border:1px solid #729081;background:#faf8ef;color:#173b30;box-shadow:0 2px 8px #0003;font:600 14px system-ui}#lklLevelBar strong{white-space:nowrap}#lklLevelBar button{min-height:44px;padding:6px 10px;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30;font:inherit}#lklLevelBar button[aria-pressed=true]{background:#176f4f;color:white}body.table-only #onscreenLayout{box-sizing:border-box;padding-top:72px!important}body.test-desktop-workbench #lklLevelBar{left:calc((100vw - var(--test-workbench-width) - 24px)/2)}@media(max-width:600px){.lkl-lesson-layout{display:block}#lklLessonTable{height:38dvh}#lklLesson1{padding:10px}#lklLesson1 h2{font-size:18px}#lklLesson1 header{top:-10px}#lklStepNavigation{bottom:-10px}#lklLevelBar{gap:5px;padding:5px;font-size:12px;width:calc(100vw - 16px)}#lklLevelBar button{flex:1;padding:4px 6px}}`;
  style.textContent+=`
  #lklLessonNavigation[hidden],#repeatLklLesson[hidden]{display:none!important}
  #lklLesson1{width:min(1120px,calc(100dvw - 16px));height:calc(100dvh - 16px);max-height:calc(100dvh - 16px);padding:12px;overflow:hidden}
  #lklLesson1[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px}
  #lklLesson1>header{position:static;padding:0 0 8px;min-width:0;box-sizing:border-box;height:60px;min-height:60px}
  #lklLesson1>header h2{font-size:19px;line-height:1.2;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  #lklLesson1 .lkl-lesson-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.85fr);gap:16px;min-height:0;overflow:hidden}
  #lklLesson1 .lkl-course-stage{display:grid;grid-template-rows:minmax(0,1fr) 36px;gap:6px;min-width:0;min-height:0;overflow:hidden}
  #lklLesson1 #lklLessonTable{display:block;width:100%;height:100%;min-height:0;max-height:100%}
  #lklLesson1 #lklDiamondCaption{margin:0;padding:5px 8px;font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #lklLesson1 #lklDiamondCaption[hidden]{display:block;visibility:hidden}
  #lklLesson1 .lkl-course-info{min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-right:8px}
  #lklLesson1 #lklLessonProgress{margin:0 0 8px;font-size:14px;font-weight:700}
  #lklLesson1 #lklExerciseTitle{margin:8px 0;font-size:19px}
  #lklLesson1 .lkl-course-info p{margin:8px 0}
  #lklLesson1 #lklFixedQuestions{font-size:14px}
  #lklLesson1 .lkl-course-playback{display:flex;flex-wrap:wrap;gap:4px}
  #lklLesson1 #lklStepNavigation{position:static;display:grid;grid-template-columns:1fr 1fr;padding:8px 0 0;margin:0;gap:8px;min-width:0}
  #lklLesson1 #lklStepNavigation button{margin:0;min-width:0;height:44px;min-height:44px;font-size:15px;padding:4px;white-space:nowrap}
  #lklLesson1 #lklStepNavigation .next-chapter{white-space:normal;line-height:1.1;font-size:13px}
  #lklLesson1 #lklLessonNavigation{margin-top:12px}
  #lklLesson1 #lklLessonSource{font-size:13px}
  @media(max-width:600px) and (orientation:portrait){
    #lklLesson1{padding:8px;gap:6px}
    #lklLesson1>header h2{font-size:17px}
    #lklLesson1>header button{font-size:14px;padding:6px;margin:0}
    #lklLesson1 .lkl-lesson-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1.3fr) minmax(0,1fr);gap:10px}
    #lklLesson1 .lkl-course-stage{grid-template-rows:minmax(0,1fr) 30px;gap:4px}
    #lklLesson1 .lkl-course-info{border-top:1px solid #b6c7bd;padding-top:6px}
  }
  @media(orientation:landscape) and (max-height:500px){
    #lklLesson1{padding:6px;gap:4px}
    #lklLesson1>header{padding-bottom:3px;height:46px;min-height:46px}
    #lklLesson1>header h2{font-size:16px}
    #lklLesson1>header button{font-size:14px;padding:4px 8px;margin:0}
    #lklLesson1 .lkl-lesson-layout{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
    #lklLesson1 #lklStepNavigation{padding-top:4px}
  }`;
  style.textContent+='#lklLesson1 .lkl-course-stage{position:relative}#lklLesson1 #courseFullscreen{position:absolute;right:6px;top:6px;z-index:1;min-width:44px;min-height:44px;padding:2px 6px;margin:0;font-size:23px;background:#faf8eff2}#lklLesson1 #courseFullscreen[aria-pressed=true]{font-size:13px;font-weight:700}#lklLesson1.course-fullscreen{inset:0;margin:0;width:100dvw;max-width:100dvw;height:100dvh;max-height:100dvh;border:0;border-radius:0;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}#correctionSetup .correction-red-position output{min-width:6.5em;font-size:.9em}';
  style.textContent+='#lklLesson1.course-fullscreen[open]{display:block!important;padding:0;gap:0;background:#76502c}#lklLesson1.course-fullscreen>:not(.lkl-lesson-layout){display:none!important}#lklLesson1.course-fullscreen .lkl-lesson-layout{display:block!important;width:100%;height:100%;margin:0;padding:0;gap:0}#lklLesson1.course-fullscreen .lkl-course-info,#lklLesson1.course-fullscreen #lklDiamondCaption{display:none!important}#lklLesson1.course-fullscreen .lkl-course-stage{display:block!important;width:100%;height:100%;margin:0;padding:0}#lklLesson1.course-fullscreen #lklLessonTable{width:100%;height:100%;max-height:none;border-radius:0;pointer-events:auto;touch-action:none}#lklLesson1.course-fullscreen #courseFullscreen{top:max(6px,env(safe-area-inset-top));right:max(6px,env(safe-area-inset-right))}';
  style.textContent+=`#courseBridge{position:fixed;right:8px;top:calc(var(--threeb-test-banner-height,0px) + 6px);z-index:1200;display:flex;gap:4px;max-width:calc(100vw - 16px)}#courseBridge[hidden],#courseBridge button[hidden]{display:none!important}#courseBridge button{min-height:44px;min-width:0;white-space:normal;border:0;border-radius:5px;background:#173b30e6;color:white;font:600 13px system-ui;padding:6px 8px}#svgMount #lklLessonTable{position:absolute;background:transparent}#lklLesson1 #lessonToIndependent{font-size:14px;min-height:44px;flex-shrink:0}#lklLesson1 #closeLklLesson{font-size:22px;min-width:44px;padding:4px;margin:0}#lklLesson1 #vijfParallelViews{display:flex;flex-wrap:wrap;gap:4px}#lklLesson1 #vijfParallelViews[hidden],#lklLesson1 #checkVijfExercise[hidden]{display:none!important}#lklLesson1 [data-vijf-view][aria-pressed=true]{background:#176f4f;color:white}`;
  style.textContent+='#courseFullscreenNavigation[hidden]{display:none!important}#courseFullscreenNavigation{position:absolute;left:8px;right:8px;z-index:3;display:flex;justify-content:center;gap:8px;height:44px;padding:0;margin-bottom:env(safe-area-inset-bottom,0px);pointer-events:auto}#courseFullscreenNavigation button{min-height:44px;height:44px;min-width:100px;max-width:45%;margin:0;padding:6px 14px;font:600 15px system-ui;background:#faf8eff5;color:#173b30;border:1px solid #b6c7bd;border-radius:7px}';
  style.textContent+='.course-progress-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.course-progress-row>p{margin:0!important;min-width:0;flex:1}.course-progress-row>button{flex-shrink:0;margin:0!important;font-size:14px!important;padding:6px 8px!important}';document.head.append(style);
  function el(tag,attrs={},label){const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(label)n.textContent=label;svg.append(n);return n;}
  const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function stop(){cancelAnimationFrame(frame);frame=0;running=false;for(const a of demoAnimations)a.cancel();demoAnimations=[];}
  function position(t){const part=data.journey[index],p=lerp(part.from,part.to,t);lineNode.setAttribute('x2',p.x);lineNode.setAttribute('y2',p.y);ballNode.setAttribute('cx',p.x);ballNode.setAttribute('cy',p.y);d.dataset.progress=String(t);}
  function roll(){if(!d.open||lesson!==0)return;if(!introductoryExample()&&window.ThreeBDrawingMode?.get(data.table)!=='model'&&window.ThreeBLineBasis.drawing(data.route,data.journey[index]?.key).model)return;stop();if(progress>=1)progress=0;const duration=window.studio3B?.duration(d)||1800;started=performance.now()-progress*duration;running=true;$('lklRoll').textContent='Pauze';$('lklAnimationStatus').textContent='Ik volg de bal langs de '+names[data.journey[index].key]+'.';const tick=now=>{progress=Math.max(0,Math.min(1,(now-started)/duration));position(progress);if(progress<1)frame=requestAnimationFrame(tick);else{running=false;frame=0;$('lklRoll').textContent='Opnieuw rollen';$('lklAnimationStatus').textContent=index<data.journey.length-1?'De bal is bij de band. Volgende stap: '+names[data.journey[index+1].key]+'.':(data.pattern==='LKL'?(data.unavailable?'Einde van de beschikbare meetlijn. Voor '+(names[data.unavailable]||data.unavailable)+' ontbreekt een aankomstmeting.':'De bal is uitgelopen tot 45% van Been. Ik bekijk VIJF opnieuw aan tafel.'):'De bal is uitgelopen: hele Hiel + '+data.runOutCm+' cm.');}};frame=requestAnimationFrame(tick);}
  function drawAllCourseDiamonds(g){
    if(guidedUser&&!referenceView&&lesson===0){window.ThreeBTableMarks.frame(svg,g);window.ThreeBTableMarks.draw(svg,g,{zero:true});return;}

    for(const band of ['west','noord','oost','zuid']){const group=el('g',{class:'course-diamonds','data-band':band,'aria-label':'Stiplijn '+band}),maximum=['west','oost'].includes(band)?80:40;
      for(let value=0;value<=maximum;value+=10){const p=SpoorGeometry.point({band,value},g),circle=document.createElementNS(ns,'circle'),text=document.createElementNS(ns,'text');for(const [k,v]of Object.entries({cx:p.x,cy:p.y,r:1.8,fill:'#fff8dc',stroke:'#382918','stroke-width':.5,'data-diamond':value}))circle.setAttribute(k,v);
        const pos=band==='west'?{x:p.x-6,y:p.y+3,'text-anchor':'end'}:band==='oost'?{x:p.x+6,y:p.y+3,'text-anchor':'start'}:band==='noord'?{x:p.x,y:p.y-7,'text-anchor':'middle'}:{x:p.x,y:p.y+11,'text-anchor':'middle'};
        for(const [k,v]of Object.entries({...pos,'font-size':8.5,style:'fill:#fff8dc;stroke:#593c21;stroke-width:1.5px','data-number':value}))text.setAttribute(k,v);text.textContent=String(value);group.append(circle,text);
      }
    }
  }
  function drawKarkasDiamonds(part,g,referenceOverride=null){
    const reference=referenceOverride||(part.key==='neus'?data.route.neus?.to:data.pattern==='LKL'&&part.key==='romp'?data.route.romp?.from:data.route[part.key]?.to);
    if(!reference||reference.value===null||reference.value===undefined||reference.value===''||!Number.isFinite(Number(reference.value))||!['west','oost','noord','zuid'].includes(reference.band))return;
    const band=reference.band,value=Number(reference.value),maximum=['west','oost'].includes(band)?80:40,existing=svg.querySelector('.course-diamonds[data-band='+band+']'),group=existing||el('g',{'class':'course-diamonds','data-band':band,'data-active-value':value,'aria-label':'Stiplijn '+band+' · '+SpoorScreenFormat.format(value)});
    group.dataset.activeValue=String(value);const tick=group.querySelector('[data-number="'+value+'"]');if(tick){tick.classList.add('active-diamond-label');tick.style.fill='#ffdc62';}
    function add(tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;group.append(n);return n;}
    function labelAt(p){return band==='west'?{x:p.x-6,y:p.y+3,'text-anchor':'end'}:band==='oost'?{x:p.x+6,y:p.y+3,'text-anchor':'start'}:band==='noord'?{x:p.x,y:p.y-7,'text-anchor':'middle'}:{x:p.x,y:p.y+11,'text-anchor':'middle'};}
    if(!existing)for(let v=0;v<=maximum;v+=10){const p=SpoorGeometry.point({band,value:v},g);add('circle',{cx:p.x,cy:p.y,r:1.8,fill:'#fff8dc',stroke:'#382918','stroke-width':.5,'data-diamond':v});if(Math.abs(v-value)>=4||Math.abs(v-value)<1e-8){const active=Math.abs(v-value)<1e-8;add('text',{...labelAt(p),'font-size':8.5,style:'fill:'+(active?'#ffdc62':'#fff8dc')+';stroke:#593c21;stroke-width:1.5px','data-number':v,...(active?{class:'active-diamond-label'}:{})},String(v));}}
    const p=SpoorGeometry.point(reference,g);add('circle',{cx:p.x,cy:p.y,r:3,fill:'none',stroke:'#ffdc62','stroke-width':1.3,class:'active-diamond'});if(Math.abs(value-Math.round(value/10)*10)>1e-8)add('text',{...(band==='west'?{x:p.x+6,y:p.y+3,'text-anchor':'start'}:band==='oost'?{x:p.x-6,y:p.y+3,'text-anchor':'end'}:band==='noord'?{x:p.x,y:p.y+10,'text-anchor':'middle'}:{x:p.x,y:p.y-6,'text-anchor':'middle'}),'font-size':8.5,style:'fill:#ffdc62;stroke:#593c21;stroke-width:1.5px',class:'active-diamond-label'},SpoorScreenFormat.format(value));

    $('lklDiamondCaption').textContent=names[part.key]+' · '+({west:'West',oost:'Oost',noord:'Noord',zuid:'Zuid'}[band])+' · '+SpoorScreenFormat.format(value);$('lklDiamondCaption').hidden=false;
  }
  const progressRow=document.createElement('div');progressRow.className='course-progress-row';$('lklLessonProgress').before(progressRow);const tableToggle=document.createElement('button');tableToggle.id='courseTableToggle';tableToggle.type='button';progressRow.append($('lklLessonProgress'),tableToggle);
  const measurementChoice=document.createElement('select');measurementChoice.id='courseMeasurementTable';measurementChoice.setAttribute('aria-label','Meetgegevens kleine tafel');measurementChoice.style.cssText='max-width:100%;min-width:0;flex:1 1 160px';progressRow.style.flexWrap='wrap';progressRow.append(measurementChoice);
  function syncMeasurementChoice(){const api=window.ThreeBMeasurementTables,t=data?.table||'klein',options=(api?.options(t)||[]).filter(p=>p.pattern==='lkl');measurementChoice.hidden=lesson===10||lesson===11||t!=='klein'||options.length<2;measurementChoice.replaceChildren(...options.map(p=>new Option(p.label,p.id)));measurementChoice.value=api?.selected(t)||'';}
  measurementChoice.onchange=()=>{stop();const track=data.track;window.ThreeBMeasurementTables.select(measurementChoice.value);if(lesson===6&&activeCourse!=='VIJF'){const at=southArrivals().findIndex(row=>row.track===track);index=at>=0?at:0;}data=readLessonData();render();remember();};
  tableToggle.onclick=()=>{const fraction=progress,wasRunning=running;stop();const track=data.track;window.ThreeBTableText.update({courseTable:data.table==='klein'?'groot':'klein'});if(lesson===6&&activeCourse!=='VIJF'){const at=southArrivals().findIndex(row=>row.track===track);index=at>=0?at:0;}data=readLessonData();render();if(lesson===0){stop();progress=fraction;position(progress);if(wasRunning)roll();else $('lklRoll').textContent=progress===1?'Opnieuw rollen':'Verder rollen';}remember();};
  const allKzDefinitions=[
    {romp:'VIJF',kruis:'ACHT',miss:'ZEVEN'},
    {romp:'VIJF',kruis:'ZEVEN',miss:'ZES'},
    {romp:'VIJF-1',kruis:'ZES',miss:'ZES-2'}
  ];
  const kzDefinitions=allKzDefinitions.filter(example=>example.romp.replace(/[+-].*$/,'')===activeCourse||example.kruis===activeCourse);
  const parallelTracks=['VIJF-2','VIJF-1','VIJF','VIJF+1','VIJF+2','VIJF+3'],crossTracks=kzDefinitions.map(c=>c.miss);
  const briefPatterns=[],parallelStepCount=()=>parallelTracks.length+briefPatterns.length;
  const correctionNoseCases=[{base:'VIJF',track:'VIJF+2',lengthKind:'midden',delta:-5},{base:'ZES',track:'ZES-1',lengthKind:'midden',delta:5}];
  const allBibuExamples=[{base:'VIER',track:'VIER-1',kind:'bibu',word:'BUBI',sides:['buiten','binnen','buiten','binnen']},{base:'ZEVEN',track:'ZEVEN+1',kind:'bibu',word:'BIBU',sides:['binnen','buiten','binnen','buiten']}];
  const bibuExamples=allBibuExamples.filter(example=>example.base===activeCourse);
  const correctionCases=correctionNoseCases;
  let correctionChoice={pattern:activeCourse,mode:'fixed',offset:1,lengthKind:'midden',redLine:'romp',redPosition:.9};
  const correctionPatternNames=['VIER','VIJF','ZES','ZEVEN','ACHT'];
  let correctionDrag=null,correctionLastPlaces=null,correctionGridUpdating=false;
  function correctionGridState(){let grid=correctionChoice.grid;if(!grid||typeof grid!=='object')grid=correctionChoice.grid={step:10,visible:true,selected:'white'};if(![10,5,2.5,1].includes(grid.step))grid.step=10;return grid;}
  const correctionPlaceText=p=>'('+[p.x,p.y].map(v=>Number(v.toFixed(2)).toLocaleString('nl-NL',{maximumFractionDigits:2})).join(';')+')';
  const correctionPlaceValue=(p,g)=>({x:p.x/g.widthCm*40,y:(1-p.y/g.heightCm)*80});
  const correctionPlacePoint=(p,g)=>({x:p.x/40*g.widthCm,y:(1-p.y/80)*g.heightCm});
  function correctionSnap(p,g,r){const step=correctionGridState().step,lowX=Math.ceil(r/g.widthCm*40/step)*step,highX=Math.floor((g.widthCm-r)/g.widthCm*40/step)*step,lowY=Math.ceil(r/g.heightCm*80/step)*step,highY=Math.floor((g.heightCm-r)/g.heightCm*80/step)*step;return {x:Math.max(lowX,Math.min(highX,Math.round(p.x/step)*step)),y:Math.max(lowY,Math.min(highY,Math.round(p.y/step)*step))};}
  function correctionPlacedBall(key,fallback,g,r){const value=correctionGridState()[key];return value&&Number.isFinite(value.x)&&Number.isFinite(value.y)?correctionPlacePoint(correctionSnap(value,g,r),g):fallback;}
  function correctionEditPlace(key,value){if(!correctionLastPlaces||![value.x,value.y].every(Number.isFinite))return;const grid=correctionGridState();const next=correctionSnap(value,correctionLastPlaces.geometry,correctionLastPlaces.radius);if(grid[key]?.x===next.x&&grid[key]?.y===next.y)return;grid[key]=next;grid.selected=key;updateCorrectionRed();}
  function renderCorrectionGrid(white,red,g,r){
    const grid=correctionGridState();correctionLastPlaces={white,red,geometry:g,radius:r};
    const panel=correctionSetup.querySelector('#correctionGrid'),w=correctionPlaceValue(white,g),b=correctionPlaceValue(red,g);panel.querySelector('summary').textContent='Plaats W'+correctionPlaceText(w)+' · R'+correctionPlaceText(b);
    panel.querySelector('#correctionGridStep').value=String(grid.step);panel.querySelector('#correctionGridVisible').checked=grid.visible!==false;
    for(const [key,value]of [['white',w],['red',b]])for(const axis of ['x','y']){const input=panel.querySelector('[data-place-ball="'+key+'"][data-place-axis="'+axis+'"]');input.step=String(grid.step);input.value=String(Number(value[axis].toFixed(2)));input.min=String(Math.ceil(r/(axis==='x'?g.widthCm:g.heightCm)*(axis==='x'?40:80)/grid.step)*grid.step);input.max=String(Math.floor(((axis==='x'?g.widthCm:g.heightCm)-r)/(axis==='x'?g.widthCm:g.heightCm)*(axis==='x'?40:80)/grid.step)*grid.step);}
    if(grid.visible!==false){const group=el('g',{'data-placement-grid':grid.step,'pointer-events':'none'});for(const [axis,max,size]of [['x',40,g.widthCm],['y',80,g.heightCm]])for(let value=0;value<=max+1e-7;value+=grid.step){const p=axis==='x'?value/40*g.widthCm:(1-value/80)*g.heightCm,major=Math.abs(value/10-Math.round(value/10))<1e-7,line=document.createElementNS(ns,'line');for(const [name,val]of Object.entries(axis==='x'?{x1:p,y1:0,x2:p,y2:g.heightCm}:{x1:0,y1:p,x2:g.widthCm,y2:p}))line.setAttribute(name,val);for(const [name,val]of Object.entries({stroke:'#e7e5c8','stroke-width':major?.35:.18,opacity:major?.38:.2,'data-grid-axis':axis,'data-grid-value':Number(value.toFixed(3))}))line.setAttribute(name,val);group.append(line);}const cloth=[...svg.querySelectorAll('rect')].find(n=>n.getAttribute('fill')==='#176548');if(cloth)cloth.after(group);}
    for(const [key,p,value,selector]of [['white',white,w,'.lesson-ball'],['red',red,b,'.lesson-target']]){let circle=svg.querySelector(selector);if(!circle)circle=numberedBall(p,key==='white'?1:3,key==='white'?'white':'#f34d4d',key==='white'?'lesson-ball':'lesson-target',key==='white'?'W':undefined);circle.dataset.placeBall=key;circle.setAttribute('tabindex','0');circle.setAttribute('role','button');circle.setAttribute('aria-description','Plaats '+(key==='white'?'W':'R')+correctionPlaceText(value)+'. Sleep of gebruik de pijltoetsen.');circle.style.cursor='grab';circle.onfocus=()=>{grid.selected=key;};if(key==='red')svg.querySelector('.rood-label')?.remove();const end=p.x>g.widthCm/2,label=el('text',{x:p.x+(end?-r-2:r+2),y:Math.max(5,p.y-r-2),'text-anchor':end?'end':'start','font-size':5.5,style:'fill:white;stroke:#176548;stroke-width:1;pointer-events:none','data-place-label':key},(key==='white'?'W':'R')+correctionPlaceText(value));requestAnimationFrame(()=>{const m=svg.getScreenCTM();if(m)label.style.fontSize=(10/Math.hypot(m.a,m.b))+'px';});}
    svg.style.touchAction='none';svg.setAttribute('tabindex','0');svg.setAttribute('aria-label','Raster voor Wit en Rood. x volgt Noord, y volgt West. Sleep een bal naar een knooppunt.');
    const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.onpointerdown=e=>{if(lesson!==5||e.button!==0)return;const p=local(e),m=svg.getScreenCTM(),limit=Math.max(r*2,22/Math.hypot(m.a,m.b)),nearest=[['white',white],['red',red]].sort((a,b)=>Math.hypot(p.x-a[1].x,p.y-a[1].y)-Math.hypot(p.x-b[1].x,p.y-b[1].y))[0];if(Math.hypot(p.x-nearest[1].x,p.y-nearest[1].y)>limit)return;e.preventDefault();correctionDrag={id:e.pointerId,key:nearest[0],dx:p.x-nearest[1].x,dy:p.y-nearest[1].y};grid.selected=nearest[0];svg.setPointerCapture(e.pointerId);svg.focus({preventScroll:true});};
    svg.onpointermove=e=>{if(lesson!==5||correctionDrag?.id!==e.pointerId)return;e.preventDefault();const p=local(e);correctionEditPlace(correctionDrag.key,correctionPlaceValue({x:p.x-correctionDrag.dx,y:p.y-correctionDrag.dy},g));};
    svg.onpointerup=svg.onpointercancel=e=>{if(correctionDrag?.id===e.pointerId){correctionDrag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);}};
    svg.onkeydown=e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!delta||lesson!==5)return;e.preventDefault();const key=grid.selected==='red'?'red':'white',current=correctionPlaceValue(correctionLastPlaces[key],g);correctionEditPlace(key,{x:current.x+delta[0]*grid.step,y:current.y+delta[1]*grid.step});};
    if(courseFullscreen)courseFullscreenTable(true);
  }

  function correctionCase(){const offset=correctionChoice.mode==='fixed'?[2,-1][Math.min(index,1)]:correctionChoice.offset;const base=correctionChoice.pattern;return {base,track:base+(offset?(offset>0?'+':'')+offset:''),offset,lengthKind:correctionChoice.lengthKind,delta:offset>0?-5:5};}
  function correctionData(track){try{return adapter.lesson1Data(track);}catch(_){return null;}}
  const correctionRedLines=['romp','kruis','been'];
  function correctionRedLine(){return correctionRedLines.includes(correctionChoice.redLine)?correctionChoice.redLine:'romp';}
  function correctionRedPlacement(base,key=correctionRedLine(),requested=correctionChoice.redPosition){
    const part=base?.[key+'Part'];if(!part)return null;
    const g=base.geometry,r=base.radiusCm;let lo=0,hi=1;
    for(const [axis,size]of [['x',g.widthCm],['y',g.heightCm]]){const from=part.from[axis],v=part.to[axis]-from;if(Math.abs(v)<1e-9){if(from<r||from>size-r)return null;continue;}const a=(r-from)/v,b=(size-r-from)/v;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
    const min=Math.ceil(lo*100),max=Math.floor(hi*100);if(min>max)return null;
    const fraction=Number.isFinite(requested)?requested:.9,percent=Math.max(min,Math.min(max,Math.round(fraction*100)));
    return {key,part,min,max,percent,point:lerp(part.from,part.to,percent/100)};
  }

  function correctionNoseZones(candidate,kind=correctionCase().lengthKind){
    const n=candidate?.neusPart,g=candidate?.geometry,r=candidate?.radiusCm;if(!n)return null;
    const length=Math.hypot(n.from.x-n.to.x,n.from.y-n.to.y);if(!length)return null;
    const v={x:(n.from.x-n.to.x)/length,y:(n.from.y-n.to.y)/length};let lo=0,hi=Infinity;
    for(const [axis,size]of [['x',g.widthCm],['y',g.heightCm]]){if(Math.abs(v[axis])<1e-9){if(n.to[axis]<r||n.to[axis]>size-r)return null;continue;}const a=(r-n.to[axis])/v[axis],b=(size-r-n.to[axis])/v[axis];lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
    if(!Number.isFinite(hi)||hi<=lo)return null;
    const acquit=(g.widthCm/2-n.to.x)/v.x,cut1=Math.max(lo,Math.min(hi,.65*acquit)),cut2=Math.max(cut1,Math.min(hi,1.35*acquit));
    const at=t=>({x:n.to.x+t*v.x,y:n.to.y+t*v.y});
    const zones=[{kind:'kort',lo,hi:cut1},{kind:'midden',lo:cut1,hi:cut2},{kind:'lang',lo:cut2,hi}].map(z=>({...z,from:at(z.lo),to:at(z.hi),available:z.hi-z.lo>=2*r}));
    const selected=zones.find(z=>z.kind===kind),distance=selected?.kind==='midden'&&acquit>=selected.lo&&acquit<=selected.hi?acquit:selected?(selected.lo+selected.hi)/2:0;
    return {zones,start:at(distance),onAcquit:Math.abs(at(distance).x-g.widthCm/2)<1e-6,selected,at};
  }
  function drawCorrectionNoseZones(candidate,zones,kind=correctionCase().lengthKind){for(const zone of zones.zones){if(!zone.available)continue;const color={kort:'#f3d776',midden:'#88d8de',lang:'#c9a8ef'}[zone.kind];el('line',{x1:zone.from.x,y1:zone.from.y,x2:zone.to.x,y2:zone.to.y,stroke:color,'stroke-width':2*candidate.radiusCm,opacity:zone.kind===kind ? .4 : .22,'data-neus-zone':zone.kind});const q=lerp(zone.from,zone.to,.5);el('text',{x:q.x+(zone.kind==='midden'?-3:3),y:q.y+(zone.kind==='midden'?5:-3),'text-anchor':zone.kind==='midden'?'end':'start','font-size':5.2,'data-zone-label':zone.kind},zone.kind);}}

  const correctionTrackKeys=()=>adapter.courseTrackKeys(true).filter(track=>new RegExp('^(?:HALF)?'+activeCourse+'(?:[+-]\\d+)?$').test(track));
  let bibuFocus='neus';
  const courseScopeTracks=()=>lesson===6?southRows().map(row=>row.track):lesson===13||lesson===12||lesson===7?[activeCourse]:lesson===11?['ACHT']:lesson===4?['VIJF']:lesson===5||lesson===9?correctionTrackKeys():lesson===3?adapter.courseTrackKeys():[...new Set([...parallelTracks,...briefPatterns])];
  const parallelViews=document.createElement('nav');parallelViews.id='vijfParallelViews';parallelViews.setAttribute('aria-label','Tafelviews');parallelViews.innerHTML='<button type="button" data-vijf-view="whole">Spoor</button><button type="button" data-vijf-view="framework">Karkas</button><button type="button" data-vijf-view="arrivals">Aankomst</button>';parallelViews.hidden=true;$('lklExerciseText').after(parallelViews);
  const checkExercise=document.createElement('button');checkExercise.id='checkVijfExercise';checkExercise.type='button';checkExercise.textContent='Toon Karkas · controle';checkExercise.hidden=true;$('lklExerciseText').after(checkExercise);checkExercise.onclick=()=>{checked=!checked;render();};
  const karkasExamples=['VIJF'];
  function courseTrack(){if(lesson===15)return comparisonTrack;if(lesson===14)return measurementCase().track;if(lesson===13)return activeCourse;if(lesson===12)return activeCourse;if(lesson===11)return 'ACHT';if(lesson===9)return bibuExamples[index]?.track||'VIER-1';if(lesson===8)return karkasExamples[index]||'VIJF';if(lesson===7)return activeCourse;if(lesson===6)return southArrivals()[Math.min(index,Math.max(0,southArrivals().length-1))]?.track||activeCourse;if(lesson===5)return d.dataset.targetTrack||correctionCase().track;if(lesson===3)return kzSelected?.table===(adapter.tableTextSettings?.().courseTable||'klein')?kzSelected.track:activeCourse;return lesson===2?(parallelTracks[index]||briefPatterns[index-parallelTracks.length]||'VIJF'):'VIJF';}
  function readLessonData(){if(lesson===14){const track=measurementCase().track;return readMeasurementData(track);}if(lesson===6)return southArrivals()[Math.min(index,Math.max(0,southArrivals().length-1))]||adapter.lesson1Data(activeCourse);if(lesson===10||lesson===11)return adapter.comparisonData(lesson===11?'ACHT':'VIJF').find(row=>row.table===(adapter.tableTextSettings?.().courseTable||'klein'));if(lesson===5)return correctionData(courseTrack())||adapter.lesson1Data(correctionCase().base);const result=lesson===1?adapter.lesson2Data(courseTrack()):adapter.lesson1Data(courseTrack());if(lesson===1)result.rompChoices=result.rompChoices.filter(choice=>choice.track==='VIJF');if(lesson!==15&&lesson!==13&&lesson!==12&&lesson!==3&&lesson!==2&&lesson!==6&&lesson!==7&&lesson!==8&&lesson!==9&&lesson!==5&&!result.journey.length)throw Error(lesson===3?'Het Kruis is nog niet berekenbaar.':'Het Karkas van VIJF is nog onvolledig.');return result;}
  const angleSketch=document.createElement('div');angleSketch.id='lklCrossAngle';angleSketch.hidden=true;angleSketch.innerHTML='<svg viewBox="0 0 150 105" width="150" height="105" style="width:150px;height:105px;max-width:100%" role="img" aria-label="45 graden: gelijke horizontale en verticale verplaatsing"><path d="M15 85H100V0" fill="none" stroke="#80988a" stroke-dasharray="4 4"/><path d="M15 85L100 0" stroke="#9b356c" stroke-width="4"/><text x="42" y="76" fill="#173b30" font-size="18">45°</text><path d="M89 85V74H100" fill="none" stroke="#80988a"/></svg><p class="hint">45°: horizontaal en verticaal even ver.</p>';$('lklExerciseTitle').after(angleSketch);
  function field(){const g=data.geometry;svg.replaceChildren();window.ThreeBUniformBalls.courseFrame(svg,g,data.table||'klein');el('rect',{x:0,y:0,width:g.widthCm,height:g.heightCm,fill:'#176548',stroke:'#f7df98','stroke-width':1.4});$('lklDiamondCaption').hidden=true;drawAllCourseDiamonds(g);window.ThreeBTableMarks.drawHalves(svg,g,data.table);}
  function extendCourseLine(part,source=data,stroke=colors[part.key]){
    const pair=source.route?.[part.key],g=source.geometry;
    if(!pair||!g)return;
    const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y;
    for(const [side,anchor]of [['from',part.from],['to',part.to]]){
      const ref=pair[side];
      if(!['west','oost','noord','zuid'].includes(ref?.band)||ref.value==null)continue;
      const vertical=ref.band==='west'||ref.band==='oost',delta=vertical?dx:dy;
      if(Math.abs(delta)<1e-8)continue;
      const outside=ref.band==='west'||ref.band==='noord'?-g.dotOffsetCm:(vertical?g.widthCm:g.heightCm)+g.dotOffsetCm;
      const scale=(outside-(vertical?anchor.x:anchor.y))/delta;
      if(side==='from'?scale>=0:scale<=0)continue;
      const x=anchor.x+scale*dx,y=anchor.y+scale*dy;
      if(vertical?(y<0||y>g.heightCm):(x<0||x>g.widthCm))continue;
      el('line',{x1:anchor.x,y1:anchor.y,x2:x,y2:y,stroke,'stroke-width':.85,
        'data-part':part.key,'data-extension-line':part.key,'data-extension-track':source.track||'','data-course-stiplijn':side,'data-stiplijn-band':ref.band,'pointer-events':'none'});
    }
  }
  function courseEndpointLabels(p){
    const prefs=adapter.tableTextSettings?.()||{showEndpoints:true,endpointSize:15};if(!prefs.showEndpoints)return;
    const pair=data.route[p.key],dx=p.to.x-p.from.x,dy=p.to.y-p.from.y,len=Math.hypot(dx,dy);if(!pair||!len)return;
    for(const [side,ref,a,b]of [['V',p.key==='neus'?data.neusDeparture:pair.from,p.from,p.to],...(p.fraction<1?[]:[['A',pair.to,p.to,p.from]])]){
      if(ref?.value===null||ref?.value===undefined||ref?.value==='')continue;const t=.16;
      el('text',{class:'endpoint-value','data-part':p.key,'data-side':side,'data-value':ref.value,'data-value-band':ref.band,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,'text-anchor':'middle','dominant-baseline':'middle',style:'fill:#173b30;stroke:#fff8df;stroke-width:1.2px;pointer-events:none'},p.key==='neus'&&side==='A'&&adapter.neusArrivalLabel?adapter.neusArrivalLabel(ref.value,data.track):SpoorScreenFormat.format(ref.value));
    }
    requestAnimationFrame(()=>{const m=svg.getScreenCTM();if(!m)return;const unit=Math.hypot(m.a,m.b);for(const text of svg.querySelectorAll('.endpoint-value'))text.style.fontSize=(prefs.endpointSize/unit)+'px';});
  }
  const canConfigureCourse=()=>!!window.ThreeBParallelDisplay?.isKruin();
  const parallelAttrs=(track,part)=>window.ThreeBParallelDisplay?.attrs(track,part,colors[part]||'#e6d9ad')||{stroke:colors[part]||'#e6d9ad'};
  function courseSegment(p,thin=false,track=null,source=data){const line=el('line',{x1:p.from.x,y1:p.from.y,x2:p.to.x,y2:p.to.y,stroke:thin?'#f5d680':colors[p.key],'stroke-width':thin?.7:3.5,...(thin?{'stroke-dasharray':'3 2',opacity:.7}:{}),...(track?parallelAttrs(track,p.key):{})});line.dataset.part=p.key;line.dataset.reference=String(thin);extendCourseLine(p,source,line.getAttribute('stroke'));if(!thin){courseEndpointLabels(p);const q=lerp(p.from,p.to,.5);el('text',{'data-part':p.key,x:q.x+2,y:q.y-4,'font-size':7.5},names[p.key]);}}
  function numberedBall(p,n,color,cls,label){const red=n===3,circle=el('circle',{cx:p.x,cy:p.y,r:data.radiusCm,fill:color,stroke:'#222','stroke-width':.5,class:cls,'aria-label':label==='W'?'Wit (W, bal 1)':red?'Rood':'Bal '+n});el('text',{x:red?p.x+data.radiusCm+3:p.x,y:p.y,'dominant-baseline':'middle','font-size':red?5.2:4.5,'text-anchor':red?'start':'middle',class:red?'rood-label':'ball-number',style:red?'fill:white;stroke:#176548;stroke-width:1':'fill:#17271f;stroke:none'},label||(red?'Rood':String(n)));return circle;}
  function stepDemo(){
    stop();if(lesson===3||lesson===6){$('repeatLklLine').hidden=true;d.dataset.demo='still';return;}$('repeatLklLine').hidden=false;$('repeatLklLine').textContent='Demo opnieuw';
    const nodes=[...svg.querySelectorAll(lesson===2&&(index===parallelTracks.length||parallelView==='arrivals')?'.course-arrival':'line[data-part]:not([data-reference=true])')];
    $('repeatLklLine').hidden=nodes.length===0;
    nodes.forEach((node,i)=>{const length=node.tagName.toLowerCase()==='line'?Math.hypot(+node.getAttribute('x2')-+node.getAttribute('x1'),+node.getAttribute('y2')-+node.getAttribute('y1')):0;
      demoAnimations.push(node.animate(length&&!node.hasAttribute('data-parallel-track')?[{strokeDasharray:String(length),strokeDashoffset:String(length)},{strokeDasharray:String(length),strokeDashoffset:'0'}]:[{opacity:.15},{opacity:1}],{duration:700,delay:i*300,fill:'both'}));
    });
    d.dataset.demo='step';
  }
  function quietStep(){stop();$('harderLkl').hidden=true;$('courseRunOutConfig').hidden=true;$('lklRoll').hidden=true;$('repeatLklLine').hidden=true;$('lklAnimationStatus').textContent='';$('lklGeometryNotice').textContent='';$('lklRouteSequence').replaceChildren();$('lklLessonSource').textContent='Kruins tafel · metingen van Kruin';$('lklLessonTitle').textContent=lessons[lesson].title;d.dataset.lesson=String(lesson+2);d.dataset.source=data.source;d.dataset.pattern=data.pattern;d.dataset.track=data.track;d.dataset.table=data.table||'klein';d.dataset.signature=JSON.stringify(data.route);$('previousLklLesson').disabled=lesson===0&&!systemIntro;$('nextLklLesson').disabled=nextLesson()===undefined;info.scrollTop=0;d.scrollTop=0;}
  const parallelNames=document.createElement('nav');parallelNames.id='courseParallelNames';parallelNames.setAttribute('aria-label','Spoornamen');parallelNames.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin:8px 0';parallelNames.hidden=true;progressRow.after(parallelNames);style.textContent+='#lklLesson1 #courseParallelNames[hidden]{display:none!important}';
  let parallelBuildStage=0,parallelConfigOpen=false;
  const parallelStages=document.createElement('nav');parallelStages.id='parallelBuildSteps';parallelStages.setAttribute('aria-label','Parallel stap voor stap');parallelStages.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin:6px 0';parallelStages.hidden=true;parallelNames.after(parallelStages);
  function parallelParts(choice){const prefs=window.ThreeBParallelDisplay?.get();return choice.journey.filter(part=>prefs?.build!=='stages'||parallelBuildStage===2||part.key==='neus'||parallelBuildStage===1&&part.key==='romp');}
  function renderParallelStages(){const enabled=lesson===2&&index<parallelTracks.length&&window.ThreeBParallelDisplay?.get().build==='stages';parallelStages.hidden=!enabled;parallelStages.replaceChildren();if(!enabled)return;for(const [i,title]of ['1 · Neus','2 · + Romp','3 · Spoor'].entries()){const button=document.createElement('button');button.type='button';button.textContent=title;button.dataset.parallelStage=String(i);button.setAttribute('aria-pressed',String(parallelBuildStage===i));button.onclick=()=>{parallelBuildStage=i;render();};parallelStages.append(button);}}
  function renderParallelNames(){parallelNames.replaceChildren();const short=index>=parallelTracks.length,keys=short?briefPatterns:parallelTracks;for(const [i,key]of keys.entries()){const button=document.createElement('button');button.type='button';button.textContent=key;button.dataset.courseParallelTrack=key;const code=parallelAttrs(key,'neus');button.style.borderColor=code.stroke;button.style.borderBottomWidth='4px';const swatch=document.createElementNS(ns,'svg');swatch.setAttribute('viewBox','0 0 30 8');swatch.style.cssText='width:30px;height:8px;display:block';const sample=document.createElementNS(ns,'line');for(const [k,v]of Object.entries({...code,x1:0,y1:4,x2:30,y2:4,'stroke-width':2}))sample.setAttribute(k,v);swatch.append(sample);button.append(swatch);button.setAttribute('aria-pressed',String(index===(short?parallelTracks.length+i:i)));button.style.cssText='min-width:0;margin:0;padding:6px 8px;font-size:13px';button.onclick=()=>{index=short?parallelTracks.length+i:i;render();};parallelNames.append(button);}}
  function renderBriefPattern(){
    d.dataset.briefPattern=data.track;d.dataset.line='patroon-kort';d.dataset.view='framework';parallelViews.hidden=true;field();
    const nose=data.neusPart||data.journey.find(p=>p.key==='neus'),body=data.rompPart;
    $('lklLessonProgress').textContent='Kort kennismaken · '+data.trackLabel+' · '+data.tableLabel;
    $('lklExerciseTitle').textContent='Ook patroon '+data.track;
    $('lklExerciseText').textContent='Naast VIJF herken je ook '+data.track+'. Hier zie je zijn eigen Neus'+(body?' en Romp':'')+' uit Kruins meetbasis. Dezelfde lijnnamen helpen je het patroon te herkennen.';
    $('lklApproach').textContent=data.track+' · eigen Neus'+(body?' en Romp':'');
    if(nose){courseSegment(nose);drawKarkasDiamonds(nose,data.geometry);numberedBall(nose.from,1,'white','lesson-ball');}
    if(body){courseSegment(body);drawKarkasDiamonds(body,data.geometry);numberedBall(lerp(body.from,body.to,.55),3,'#f34d4d','lesson-target');}
    if(!body)$('lklGeometryNotice').textContent='De Romp van '+data.track+' op '+data.tableLabel+' is nog niet vastgelegd. Je ziet de beschikbare Neus.';
  }
  const lineLearningPanel=document.createElement('section');lineLearningPanel.id='lineLearningPanel';lineLearningPanel.hidden=true;$('lklExerciseText').after(lineLearningPanel);
  const southTrackNav=document.createElement('nav');southTrackNav.id='southTrackNav';southTrackNav.setAttribute('aria-label','Spoor voor aankomst op ZUID');southTrackNav.hidden=true;info.prepend(southTrackNav);
  style.textContent+='#lineLearningPanel[hidden],#southTrackNav[hidden]{display:none!important}#lineLearningPanel table{width:100%;border-collapse:collapse;font-size:.86em;margin:8px 0}#lineLearningPanel th,#lineLearningPanel td{padding:5px 4px;border-bottom:1px solid #bac9bd;text-align:left}#lineLearningPanel ol{padding-left:22px}#lineLearningPanel li{margin:5px 0}#southTrackNav{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0}#southTrackNav button{min-height:44px;margin:0;padding:5px 7px;font-size:13px}#southTrackNav [aria-pressed=true]{background:#173b30;color:white}';
  let southPhase=activeCourse==='VIJF'?0:1,southComparisonExpanded=false;
  const southTrackPicker=document.createElement('select');southTrackPicker.id='southTrackPicker';southTrackPicker.setAttribute('aria-label','Kies een spoor voor de aankomst op Zuid');southTrackPicker.hidden=true;southTrackNav.before(southTrackPicker);southTrackPicker.onchange=()=>{const at=southArrivals().findIndex(row=>row.track===southTrackPicker.value);if(at>=0){index=at;render();}};
  const southPhaseNav=document.createElement('nav');southPhaseNav.id='southPhaseNav';southPhaseNav.setAttribute('aria-label','Fasen van de aankomstles');southPhaseNav.hidden=true;
  for(const [i,label]of ['Eén aankomst','Naast elkaar','Uitleg'].entries()){const button=document.createElement('button');button.type='button';button.dataset.southPhase=String(i);button.textContent=label;button.onclick=()=>{southPhase=i;render();info.scrollTop=0;};southPhaseNav.append(button);}info.prepend(southPhaseNav);
  const southPhaseCue=document.createElement('p');southPhaseCue.id='southPhaseCue';southPhaseCue.hidden=true;southTrackNav.after(southPhaseCue);
  const southPhaseAction=document.createElement('button');southPhaseAction.id='southPhaseAction';southPhaseAction.type='button';southPhaseAction.hidden=true;southPhaseCue.after(southPhaseAction);southPhaseAction.onclick=()=>{southPhase=[2,0,1][southPhase];render();info.scrollTop=0;};
  style.textContent+=`#southTrackPicker[hidden],#southPhaseNav[hidden],#southPhaseCue[hidden],#southPhaseAction[hidden]{display:none!important}#southPhaseNav{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin:0 0 8px}#southPhaseNav button{min-height:44px;font-size:13px;padding:5px 3px;margin:0}#southPhaseNav [aria-current=step]{background:#176f4f;color:white}#southPhaseAction{min-height:44px;margin:8px 0;background:#176f4f;color:white}#southPhaseCue{margin:10px 0;font-size:17px}#southTrackPicker{box-sizing:border-box;min-height:44px;max-width:100%;font:inherit;color:#173b30;border:1px solid #78988b;border-radius:7px;padding:6px 10px;background:white}#lklLesson1[data-south-phase='0'] #southTrackNav,#lklLesson1[data-south-phase='2'] #southTrackNav,#lklLesson1[data-south-phase='1'] #southTrackPicker,#lklLesson1[data-south-phase] #lklGeometryNotice:empty{display:none!important}#southComparisonDetails>summary{display:flex;align-items:center;min-height:44px;cursor:pointer}
    #lklLesson1[data-south-phase] #lklFixedQuestions,#lklLesson1[data-south-phase] #lklExerciseTitle,#lklLesson1[data-south-phase] #lklLessonProgress{display:none!important}
    #lklLesson1[data-south-phase='0'] #southParallelOverview,#lklLesson1[data-south-phase='2'] #southParallelOverview{display:none!important}
    #lklLesson1[data-south-phase='1'] #lklLessonTable{display:none!important}#lklLesson1[data-south-phase='1'] #southParallelOverview{display:flex;flex-direction:column;min-height:0;overflow:auto;align-self:stretch;width:100%;height:100%}#lklLesson1[data-south-phase='1'] #southParallelOverview>svg{flex:1;min-height:120px;max-height:none!important;height:100%;margin:0}#lklLesson1[data-south-phase='1'] #southParallelOverview>strong{font-size:16px;margin-bottom:6px}
    #lklLesson1[data-south-phase='0'] :is(#lklExerciseText,#lineLearningPanel,#lklApproach,#lklCourseSimulationNote,#lklSystemGuide,#lklCourseNames,#courseMeasurementTable),#lklLesson1[data-south-phase='1'] :is(#lklExerciseText,#lineLearningPanel,#lklApproach,#lklCourseSimulationNote,#lklSystemGuide,#lklCourseNames,#courseMeasurementTable){display:none!important}
    #lklLesson1[data-south-phase='0'] #lklLessonTable :is([data-detail-label],[data-detail-stip],[data-detail-extension]),#lklLesson1[data-south-phase='1'] #lklLessonTable :is([data-detail-label],[data-detail-stip],[data-detail-extension]){display:none}
  `;
  function syncSouthPhases(){
    const active=lesson===6&&activeCourse!=='VIJF';southTrackPicker.hidden=!active;southPhaseNav.hidden=!active;southPhaseCue.hidden=!active;southPhaseAction.hidden=!active;if(!active){delete d.dataset.southPhase;return;}d.dataset.southPhase=String(southPhase);southTrackPicker.replaceChildren(...[...southTrackNav.children].map(button=>{const option=new Option(button.textContent,button.dataset.southTrack);option.disabled=button.disabled;return option;}));southTrackPicker.value=data.track;
    for(const button of southPhaseNav.children){if(Number(button.dataset.southPhase)===southPhase)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');}
    southPhaseCue.textContent=['Volg hoe de Romp bij de band overgaat in het Kruis.',activeCourse==='VIJF'?'Bekijk Klein en Groot op dezelfde schaal. Lichter getekend: rekenvoorstel. Test het op jouw tafel.':'Elke bal hoort bij een andere afstoot. Lichter getekend: rekenvoorstel. Test het op jouw tafel.','Bekijk de lijnwaarden en hun herkomst. Meer uitleg via de links hieronder.'][southPhase];
    if(introductoryExample())southPhaseCue.textContent=['Bekijk Romp A op de stiplijn van Zuid.','Vergelijk de Romp-aankomsten op dezelfde schaal. Test voorstellen op jouw eigen tafel.','Bekijk Romp A en de herkomst van deze waarde.'][southPhase];
    if(southPhase===1){const corners=[...new Set(arrivalInventory().filter(row=>row.track.replace(/[+-]\d+$/,'')===activeCourse&&row.arrival.kind==='corner').map(row=>row.track.replace('-','−')))];if(corners.length)southPhaseCue.textContent+=' '+corners.join(', ')+': hoekprojectie.';}
    southPhaseAction.textContent=['Uitleg en waarden →','Bekijk één aankomst →','Terug naar de aankomstballen →'][southPhase];
    const overview=document.getElementById('southParallelOverview');if(overview){let details=overview.querySelector('#southComparisonDetails');if(!details){details=document.createElement('details');details.id='southComparisonDetails';const summary=document.createElement('summary');summary.textContent='Afstanden en herkomst';details.append(summary);for(const node of [...overview.children].filter(n=>n.tagName==='P'&&!n.dataset.arrivalProposalLegend))details.append(node);details.open=southComparisonExpanded;details.ontoggle=()=>{southComparisonExpanded=details.open;};overview.append(details);}const inventoryButton=overview.querySelector('#openArrivalInventory');if(inventoryButton)southPhaseAction.after(inventoryButton);if(southPhase===1)svg.before(overview);else southPhaseAction.after(overview);}
    $('previousLklExercise').textContent=index>0?'← Vorig spoor':'← Vorige les';$('nextLklExercise').textContent=index<totalSteps()-1?'Volgend spoor →':nextLesson()===undefined?'Laatste spoor':'Volgende les →';
  }
  const southSourceCache=new Map();
  function arrivalInventory(){const key=JSON.stringify([adapter.courseIntroGeometry(),adapter.tableTextSettings?.().measurementTable]);if(!southSourceCache.has(key))southSourceCache.set(key,window.ThreeBArrivalPolicy.inventory(adapter.arrivalSourceRows?adapter.arrivalSourceRows():['klein','groot'].flatMap(table=>adapter.courseTrackKeys().map(track=>{try{return adapter.lesson1Data(track,table);}catch(_){return null;}}).filter(Boolean))));return southSourceCache.get(key);}
  function arrivalRows(table=adapter.tableTextSettings?.().courseTable||'klein',pattern=activeCourse){return arrivalInventory().filter(row=>row.table===table&&row.track.replace(/[+-]\d+$/,'')===pattern).filter(row=>window.ThreeBDrawingMode?.get(table)==='model'||!['calculated','corner'].includes(row.arrival.kind)).sort((a,b)=>(Number(a.track.match(/[+-]\d+$/)?.[0])||0)-(Number(b.track.match(/[+-]\d+$/)?.[0])||0));}
  function southRows(){const rows=arrivalRows();return activeCourse==='VIJF'?rows.filter(row=>row.track==='VIJF'):rows;}
  const southArrivals=()=>southRows().filter(row=>row.arrival.displayable&&row.arrival.band==='zuid').sort((a,b)=>Number(b.track===activeCourse)-Number(a.track===activeCourse));
  const lineNumber=value=>Number.isFinite(Number(value))?Number(Number(value).toFixed(2)).toLocaleString('nl-NL',{maximumFractionDigits:2}):'onbekend';
  const lineStatus=point=>point?.measurement?'gemeten':point?.status==='calculated'||point?.source==='automatic'||point?.calculationBasis?'berekend':'referentie';
  function valueTable(rows){const table=document.createElement('table'),head=document.createElement('tr');for(const text of ['Lijn / punt','Waarde','Herkomst']){const th=document.createElement('th');th.scope='col';th.textContent=text;head.append(th);}table.append(head);for(const row of rows){const tr=document.createElement('tr');tr.dataset.lineOwner=row.owner||'';for(const [i,text]of [row.label,row.value,row.status].entries()){const cell=document.createElement(i===0?'th':'td');if(i===0)cell.scope='row';cell.textContent=text;tr.append(cell);}table.append(tr);}lineLearningPanel.append(table);}
  function sharedPair(row,incoming,outgoing){if(!incoming)return {incoming:null,outgoing:null};return {incoming,outgoing:outgoing&&Math.hypot(incoming.to.x-outgoing.from.x,incoming.to.y-outgoing.from.y)<1e-4?outgoing:null};}
  function wallPoint(center,band,g){return {x:band==='west'?0:band==='oost'?g.widthCm:center.x,y:band==='noord'?0:band==='zuid'?g.heightCm:center.y};}
  function drawLineLesson(row,part){field();if(!part)return;if(window.ThreeBDrawingMode?.get(row.table)!=='model'&&window.ThreeBLineBasis.drawing(row.route,part.key).model){$('lklGeometryNotice').textContent='Modelaanname verborgen in Mijn metingen.';return;}el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:colors[part.key],'stroke-width':1.3,'data-part':part.key,'data-learning-line':part.key});const pair=row.route[part.key];for(const side of ['from','to']){const ref=pair[side];if(!ref||ref.kind==='acquit'||!Number.isFinite(ref.value))continue;const end=SpoorGeometry.point(ref,row.geometry),start=side==='from'?part.from:part.to;el('line',{x1:start.x,y1:start.y,x2:end.x,y2:end.y,stroke:colors[part.key],'stroke-width':.6,'stroke-dasharray':'2 1','data-learning-extension':side});drawKarkasDiamonds(part,row.geometry,ref);}numberedBall(part.from,1,'white','lesson-ball');}
  function drawContactLesson(row,incoming,outgoing){
    if(outgoing&&window.ThreeBDrawingMode?.get(row.table)!=='model'&&window.ThreeBLineBasis.drawing(row.route,outgoing.key).model)outgoing=null;
    $('lklDiamondCaption').hidden=true;const g=row.geometry,C=incoming.to,band=incoming.band,A=SpoorGeometry.point(row.route[incoming.key].to,g),V=outgoing?SpoorGeometry.point(row.route[outgoing.key].from,g):null,R=wallPoint(C,band,g),points=[C,A,...(V?[V]:[])],horizontal=['noord','zuid'].includes(band);
    let x,y,w,h;if(horizontal){x=Math.min(...points.map(p=>p.x))-12;w=Math.max(48,Math.max(...points.map(p=>p.x))-x+12);y=band==='zuid'?g.heightCm-26:-18;h=44;}else{x=band==='west'?-18:g.widthCm-26;w=44;y=Math.min(...points.map(p=>p.y))-12;h=Math.max(48,Math.max(...points.map(p=>p.y))-y+12);}
    if(lesson===6&&band==='zuid'){const edge=C.x<g.widthCm/2?0:g.widthCm,right=Math.max(x+w,edge+12);x=Math.min(x,edge-12);w=right-x;}
    svg.replaceChildren();svg.setAttribute('viewBox',[x,y,w,h].join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.setAttribute('aria-label',row.track+' · '+names[incoming.key]+' A'+(outgoing?' en '+names[outgoing.key]+' V':'')+' delen één bandbal; R is het bandcontact');
    el('rect',{x,y,width:w,height:h,fill:'#76512b'});el('rect',{x:0,y:0,width:g.widthCm,height:g.heightCm,fill:'#176548',stroke:'#f7df98','stroke-width':.3});
    const d=g.dotOffsetCm,axis=horizontal?(band==='zuid'?g.heightCm+d:-d):(band==='west'?-d:g.widthCm+d);el('line',{...(horizontal?{x1:x,y1:axis,x2:x+w,y2:axis}:{x1:axis,y1:y,x2:axis,y2:y+h}),stroke:'#f7df98','stroke-width':.22,'data-detail-stiplijn':band});
    for(let value=0;value<=(horizontal?40:80);value+=10){const p=SpoorGeometry.point({band,value},g);if(p.x<x||p.x>x+w||p.y<y||p.y>y+h)continue;el('circle',{cx:p.x,cy:p.y,r:.45,fill:'#fff8dc'});el('text',{x:p.x+(horizontal?0:band==='west'?-1.5:1.5),y:p.y+(horizontal?(band==='zuid'?-1.3:2.8):.5),'text-anchor':horizontal?'middle':band==='west'?'end':'start','font-size':1.6,fill:'#fff8dc','data-stipnummer':value},String(value));}
    for(const part of [incoming,...(outgoing?[outgoing]:[])]){el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:colors[part.key],'stroke-width':2*row.radiusCm,opacity:.14,'data-detail-ballwidth':part.key});const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y,len=Math.hypot(dx,dy),u={x:dx/len,y:dy/len},tip=part===incoming?{x:C.x-u.x*7,y:C.y-u.y*7}:{x:C.x+u.x*8,y:C.y+u.y*8};el('polygon',{points:tip.x+','+tip.y+' '+(tip.x-u.x*2-u.y*.8)+','+(tip.y-u.y*2+u.x*.8)+' '+(tip.x-u.x*2+u.y*.8)+','+(tip.y-u.y*2-u.x*.8),fill:colors[part.key]});}
    el('line',{x1:incoming.from.x,y1:incoming.from.y,x2:C.x,y2:C.y,stroke:colors[incoming.key],'stroke-width':.65,'data-part':incoming.key,'data-detail-path':incoming.key});el('line',{x1:C.x,y1:C.y,x2:A.x,y2:A.y,stroke:colors[incoming.key],'stroke-width':.4,'stroke-dasharray':'1.5 1','data-detail-extension':'A','data-extension-line':incoming.key});
    if(outgoing){el('line',{x1:C.x,y1:C.y,x2:outgoing.to.x,y2:outgoing.to.y,stroke:colors[outgoing.key],'stroke-width':.65,'data-part':outgoing.key,'data-detail-path':outgoing.key});el('line',{x1:V.x,y1:V.y,x2:C.x,y2:C.y,stroke:colors[outgoing.key],'stroke-width':.4,'stroke-dasharray':'1.5 1','data-detail-extension':'V','data-extension-line':outgoing.key});}
    for(const [p,side,owner,ref]of [[A,'A',incoming.key,row.route[incoming.key].to],...(outgoing?[[V,'V',outgoing.key,row.route[outgoing.key].from]]:[])]){el('circle',{cx:p.x,cy:p.y,r:.7,fill:colors[owner],stroke:'#173b30','stroke-width':.15,'data-detail-stip':side,'data-line-owner':owner,'data-line-value':ref.value});const attrs=horizontal?{x:x+1,y:band==='zuid'?axis+(side==='A'?3:6):axis-(side==='A'?3:6),'text-anchor':'start'}:{x:axis+(band==='west'?1.4:-1.4),y:p.y+(side==='A'?-2:3),'text-anchor':band==='west'?'start':'end'};el('text',{...attrs,'font-size':1.9,fill:colors[owner],'paint-order':'stroke',stroke:'#3c3a25','stroke-width':.3,'data-detail-label':side},names[owner]+' · '+side+' '+lineNumber(ref.value));}
    el('circle',{cx:C.x,cy:C.y,r:row.radiusCm,fill:'#fffdf4',stroke:'#213b30','stroke-width':.2,'data-detail-ball':'1','aria-label':'Bal 1 bij bandcontact'});el('line',{x1:C.x,y1:C.y,x2:R.x,y2:R.y,stroke:'#d44949','stroke-width':.2});el('circle',{cx:R.x,cy:R.y,r:.5,fill:'#ff9a9a','data-detail-r':band});el('text',{x:R.x+(horizontal?4:band==='west'?2:-2),y:R.y+(horizontal?(band==='zuid'?-1:2.8):-2),'font-size':2.4,fill:'#ffd5d5','text-anchor':band==='oost'?'end':'start'},'R');el('text',{x:x+1.2,y:y+3,'font-size':2.2,fill:'#fff8dc','data-detail-track':row.track},row.track+' · '+(band==='zuid'?'ZUID':band==='noord'?'NOORD':band==='west'?'WEST':'OOST'));
  }
  function renderSouthOverview(onlyVijfParallels=false){
    const sets=['klein','groot'].map(table=>({table,rows:arrivalRows(table).filter(row=>row.arrival.displayable&&row.arrival.band==='zuid'&&(!onlyVijfParallels||parallelTracks.includes(row.track)))})),all=sets.flatMap(set=>set.rows);if(!all.length){if(onlyVijfParallels)return;const button=document.createElement('button');button.id='openArrivalInventory';button.type='button';button.textContent='Inventaris VIER–NEGEN';button.onclick=openArrivalInventory;southPhaseAction.after(button);return;}
    const wrap=document.createElement('section');wrap.id='southParallelOverview';const heading=document.createElement('strong');heading.textContent=activeCourse+' en parallellen';wrap.append(heading);
    const ns='http://www.w3.org/2000/svg',picture=document.createElementNS(ns,'svg'),min=Math.min(...all.map(row=>row.arrival.point.x))-9,max=Math.max(...all.map(row=>row.arrival.point.x))+9,corner=all.reduce((n,row)=>n+row.arrival.point.x/row.geometry.widthCm,0)/all.length<.5?'west':'oost',edge=corner==='west'?0:Math.max(...all.map(row=>row.geometry.widthCm)),left=Math.min(min,edge-12),right=Math.max(max,edge+12),width=Math.max(65,right-left),x=left-(width-(right-left))/2;
    picture.setAttribute('viewBox',[x,0,width,76].join(' '));picture.setAttribute('role','img');picture.setAttribute('aria-label','Aankomsten van hoofdspoor en parallellen op Zuid, Klein en Groot op dezelfde fysieke schaal');picture.style.cssText='display:block;width:100%;max-height:280px;background:#faf8ef;margin:6px 0';
    const add=(tag,attrs,text)=>{const node=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,String(value));if(text!==undefined)node.textContent=text;picture.append(node);return node;};
    for(const [i,set]of sets.entries()){const y=15+i*36,g=set.rows[0]?.geometry;if(!g)continue;add('text',{x:x+1,y:y-9,'font-size':3.2,fill:'#173b30'},set.table==='klein'?'Klein':'Groot');add('rect',{x:0,y:y-6,width:g.widthCm,height:6+g.inset,fill:'#176548'});add('rect',{x:0,y:y+g.inset,width:g.widthCm,height:g.dotOffsetCm+6.5,fill:'#76512b'});add('line',{x1:0,y1:y+g.inset,x2:g.widthCm,y2:y+g.inset,stroke:'#e6d69c','stroke-width':.5});
      const edgeX=corner==='west'?0:g.widthCm,rail=g.dotOffsetCm+5,axis=y+g.inset+g.dotOffsetCm;
      add('rect',{x:corner==='west'?-rail:g.widthCm,y:y-6,width:rail,height:rail+6+g.inset,fill:'#76512b'});
      add('line',{x1:edgeX,y1:y-6,x2:edgeX,y2:y+g.inset,stroke:'#e6d69c','stroke-width':.5,'data-south-corner':set.table});
      add('text',{x:edgeX+(corner==='west'?1:-1),y:y-6.8,'text-anchor':corner==='west'?'start':'end','font-size':2.6,fill:'#173b30'},corner==='west'?'WEST · ZUID':'ZUID · OOST');
      add('line',{x1:Math.max(0,x),y1:axis,x2:Math.min(g.widthCm,x+width),y2:axis,stroke:'#e6d69c','stroke-width':.2,'data-south-stiplijn':set.table});
      for(let value=0;value<=40;value+=10){const dot=SpoorGeometry.point({band:'zuid',value},g);if(dot.x<x+2||dot.x>x+width-2)continue;add('circle',{cx:dot.x,cy:axis,r:.5,fill:'#fff8dc','data-south-dot':set.table,'data-stip-value':value});add('text',{x:dot.x,y:axis+4,'text-anchor':'middle','font-size':4.2,fill:'#fff8dc','data-south-stip-value':value},String(value));}
      const ordered=[...set.rows].sort((a,b)=>Number(a.track===data.track)-Number(b.track===data.track));for(const row of ordered){const selected=row.track===data.track,node=add('circle',{cx:row.arrival.point.x,cy:y,r:row.radiusCm,fill:selected?'#ffe390':'#fffdf4','fill-opacity':selected?1:.55,stroke:selected?'#6a3700':'#173b30','stroke-width':selected?.5:.25,'data-south-overview-track':row.track,'data-south-overview-table':set.table,'data-source-x':row.arrival.point.x,'data-source-y':row.arrival.point.y,'data-source-a':row.arrival.A,'data-arrival-kind':row.arrival.kind,...(row.arrival.kind!=='source'?{'stroke-dasharray':'1 .7','fill-opacity':.28,stroke:'#996000'}:{})});const title=document.createElementNS(ns,'title');title.textContent=(set.table==='klein'?'Klein':'Groot')+' · '+row.track+' · Romp A '+lineNumber(row.arrival.A)+' · '+row.arrival.origin+(row.arrival.requiresTest?' · testen op jouw tafel':'');node.append(title);if(row.arrival.kind==='corner')add('text',{x:row.arrival.point.x,y:y+1,'text-anchor':'middle','font-size':3,fill:'#704900','data-corner-proposal':row.track},'?');}
    }
    wrap.append(picture);const explanation=document.createElement('p');explanation.textContent='Elke bal is een andere afstoot. Gelijke schaal en balbreedte; geel is jouw keuze.';wrap.append(explanation);
    const small=sets[0].rows,large=sets[1].rows,common=small.filter(row=>large.some(other=>other.track===row.track)).map(row=>row.track),selected=data.track;
    const distance=(rows)=>{const base=rows.find(row=>row.track===activeCourse),chosen=rows.find(row=>row.track===selected);if(selected!==activeCourse&&base&&chosen)return {cm:Math.abs(chosen.arrival.point.x-base.arrival.point.x),kind:'Afstand van '+selected+' tot '+activeCourse};const xs=rows.filter(row=>common.includes(row.track)).map(row=>row.arrival.point.x);return xs.length>1?{cm:Math.max(...xs)-Math.min(...xs),kind:'Spreiding van dezelfde '+xs.length+' standen'}:null;};
    const a=distance(small),b=distance(large);if(a&&b&&a.kind===b.kind){const note=document.createElement('p');note.dataset.southSpreadSmall=String(a.cm);note.dataset.southSpreadLarge=String(b.cm);note.textContent=a.kind+': Klein '+(a.cm/(2*all[0].radiusCm)).toLocaleString('nl-NL',{maximumFractionDigits:1})+' balbreedtes; Groot '+(b.cm/(2*all[0].radiusCm)).toLocaleString('nl-NL',{maximumFractionDigits:1})+' balbreedtes. '+(b.cm>a.cm+.05?'Op Groot liggen deze aankomsten inderdaad ruimer uit elkaar.':'De ruimere spreiding op Groot geldt niet voor iedere stand; dit zijn de huidige bronwaarden.');wrap.append(note);}
    if(onlyVijfParallels){stage.append(wrap);return;}
    const inventoryButton=document.createElement('button');inventoryButton.type='button';inventoryButton.id='openArrivalInventory';inventoryButton.textContent='Inventaris VIER–NEGEN';inventoryButton.onclick=openArrivalInventory;wrap.append(inventoryButton);southTrackNav.after(wrap);
  }
  function renderArrivalProposal(row){field();const a=row.arrival,g=row.geometry;const label=a.kind==='corner'?'Hoekprojectie · eerst '+(a.firstContact?.band||'West')+' testen':a.kind==='source'?'Aankomst uit bekende Romp V/A':'Berekend aankomstvoorstel';$('lklGeometryNotice').textContent=label+(a.kind==='source'?'. De aankomst volgt uit de bekende V/A; de aanloop kun je nog aanvullen.':'. Test de aankomst op jouw tafel met jouw afstoot.');if(a.from&&a.firstContact)el('line',{x1:a.from.x,y1:a.from.y,x2:a.firstContact.x,y2:a.firstContact.y,stroke:'#e9c56a','stroke-width':1,'stroke-dasharray':'2 1','data-arrival-proposal-line':'true'});el('circle',{cx:a.point.x,cy:a.point.y,r:row.radiusCm,fill:'none',stroke:'#ffdc68','stroke-width':.8,'stroke-dasharray':'1 .7','data-arrival-proposal-ball':row.track});el('text',{x:Math.max(8,a.point.x+6),y:a.point.y-9,'font-size':5,fill:'white'},row.track+' · voorstel');svg.setAttribute('viewBox',[-10,g.heightCm-36,55,50].join(' '));}
  function openArrivalInventory(){southSourceCache.clear();let modal=document.getElementById('arrivalInventoryDialog');if(!modal){modal=document.createElement('dialog');modal.id='arrivalInventoryDialog';modal.innerHTML='<header><h2>Aankomsten VIER–NEGEN</h2><button type="button" aria-label="Inventaris sluiten">×</button></header><p>Bronwaarden blijven behouden. De kolom Herkomst geeft aan welke waarden rekenvoorstellen zijn.</p><label>Patroon <select id="arrivalInventoryPattern"></select></label><p id="arrivalInventorySummary"></p><div style="overflow:auto"><table><thead><tr><th>Tafel / spoor</th><th>Romp V → A</th><th>Herkomst / beeld</th></tr></thead><tbody></tbody></table></div><details><summary>Standaard voor voorstellen</summary><p>Standaard zichtbaar. Binnen dezelfde reeks interpoleren of maximaal één parallel verder. NEGEN gebruikt als ruimer voorstel de bestaande basis en de parallelverschillen van ZEVEN/ACHT. Voorstellen worden niet opnieuw als bron gebruikt.</p><p>Een modelverschil kleiner dan een kwart balbreedte heet modelmatig dicht bijeen. Dat is geen bewezen fysieke foutmarge. Test je eigen tafel en afstoot. Bekende Rompwaarden volstaan om de aankomst te tonen; de aanloop behandelen we later.</p></details>';document.body.append(modal);modal.querySelector('header button').onclick=()=>modal.close();const select=modal.querySelector('select');for(const name of window.ThreeBArrivalPolicy.families)select.add(new Option(name,name));select.onchange=()=>fillArrivalInventory(modal);style.textContent+='#arrivalInventoryDialog{box-sizing:border-box;width:min(900px,96vw);max-height:94dvh;overflow:auto;padding:14px;border:2px solid #176f4f;border-radius:10px;background:#faf8ef;color:#173b30;font:16px/1.5 system-ui}#arrivalInventoryDialog header{display:flex;justify-content:space-between;align-items:center}#arrivalInventoryDialog button,#arrivalInventoryDialog select{min-height:44px;font:inherit}#arrivalInventoryDialog td,#arrivalInventoryDialog th{padding:8px;border-bottom:1px solid #bac9bd;text-align:left}#arrivalInventoryDialog table{border-collapse:collapse}';}modal.querySelector('select').value=activeCourse;fillArrivalInventory(modal);modal.showModal();}
  function fillArrivalInventory(modal){const rows=arrivalInventory().filter(row=>row.track.replace(/[+-]\d+$/,'')===modal.querySelector('select').value),tbody=modal.querySelector('tbody');tbody.replaceChildren();for(const row of rows){const a=row.arrival,tr=document.createElement('tr');tr.dataset.inventoryTrack=row.track;tr.dataset.inventoryTable=row.table;tr.dataset.inventoryKind=a.kind;for(const text of [(row.table==='klein'?'Klein':'Groot')+' · '+row.track,(a.V===null?'?':lineNumber(a.V))+' → '+(a.A===null?'?':lineNumber(a.A))+' '+(a.band||''),a.displayable?a.origin+' · '+(a.band==='west'?'West-aankomst':a.kind==='corner'?'hoekzone':a.kind==='calculated'?'voorstel · testen':'afbeeldbaar')+(a.modelAgreement?' · '+a.modelAgreement:''):a.reason||'nog meten / aanvullen']){const td=document.createElement('td');td.textContent=text;tr.append(td);}tbody.append(tr);}modal.querySelector('#arrivalInventorySummary').textContent=rows.filter(r=>r.arrival.kind==='source').length+' bronposities · '+rows.filter(r=>['corner','calculated'].includes(r.arrival.kind)).length+' rekenvoorstellen · '+rows.filter(r=>!r.arrival.displayable).length+' nog aanvullen. VIER kan op West aankomen; dat is geen ontbrekende Zuidmeting.';}
  style.textContent+=`
    #lklLesson1[data-course-pattern="VIJF"][data-line="aankomsten-zuid"] .lkl-course-info >
      :not(#lklExerciseText,#lineLearningPanel,#lklGeometryNotice) { display:none!important; }
  `;
  style.textContent+=`
    #lklLesson1[data-line="zuid-overzicht"] .lkl-lesson-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);}
    #lklLesson1[data-line="zuid-overzicht"] :is(#lklLessonTable,#lklDiamondCaption,.lkl-course-info,.course-progress-row){display:none!important;}
    #lklLesson1[data-line="zuid-overzicht"] .lkl-course-stage{grid-template-rows:minmax(0,1fr);}
    #lklLesson1[data-line="zuid-overzicht"] #southParallelOverview{overflow:auto;align-self:start;}
    .south-band-link{display:flex;align-items:center;min-height:44px;color:#15634e;text-decoration:underline;}
    #lklLesson1[data-course-pattern="VIJF"][data-line="aankomsten-zuid"] [data-detail-extension]{opacity:1!important;}
  `;
  function southBandLink(){
    const link=document.createElement('a');
    link.href='doc/zuidband-halven.html';
    link.className='south-band-link';
    link.textContent='Bandtekening · halven op West en Zuid';
    return link;
  }
  function renderVijfSouthOverview(){
    quietStep();
    d.dataset.chapter='6';
    d.dataset.line='zuid-overzicht';
    d.dataset.track='VIJF';
    $('lklLessonTitle').textContent='Aankomsten op ZUID';
    $('lklLessonProgress').textContent='';
    field();
    renderSouthOverview(true);
    let overview=stage.querySelector('#southParallelOverview');
    if(!overview){
      overview=document.createElement('section');
      overview.id='southParallelOverview';
      overview.textContent='Er zijn nog geen aankomsten op Zuid beschikbaar.';
      stage.append(overview);
    }
    overview.prepend(southBandLink());
  }
  const vijfSouthSteps=[
    ['Romp naar Zuid','Volg de Romp van VIJF naar Zuid. De lijn loopt door tot de stiplijn.'],
    ['Romp A','Lees Romp A af waar de lijn de stiplijn van Zuid snijdt.'],
    ['Raakpunt R','R is het raakpunt op de band. Romp A ligt verderop, op de stiplijn.']
  ];
  function renderVijfSouth(){
    data=southArrivals()[0]||adapter.lesson1Data('VIJF');
    quietStep();
    const [title,instruction]=vijfSouthSteps[index];
    d.dataset.chapter='6';
    d.dataset.line='aankomsten-zuid';
    d.dataset.track='VIJF';
    d.dataset.southTrack='VIJF';
    $('lklLessonTitle').textContent='VIJF · '+title;
    $('lklLessonProgress').textContent='Stap '+(index+1)+' van '+vijfSouthSteps.length;
    $('lklExerciseTitle').textContent=title;
    $('lklExerciseText').textContent=instruction;
    $('lklApproach').textContent='';
    $('lklCourseSimulationNote').textContent='';
    field();
    const body=data.rompPart;
    if(!body){
      $('lklGeometryNotice').textContent='Voor VIJF is hier nog geen Romp-aankomst beschikbaar.';
      return;
    }
    if(index===2){
      drawContactLesson(data,body,null);
    }else{
      courseSegment(body);
      if(index===1)drawKarkasDiamonds(body,data.geometry,data.route.romp.to);
    }
    if(index===1){
      valueTable([{owner:'romp',label:'Romp A · Zuid',value:lineNumber(data.route.romp.to.value),status:lineStatus(data.route.romp.to)}]);
    }
  }
  function renderSouthArrivals(){
    if(activeCourse==='VIJF'){renderVijfSouth();return;}
    const rows=southArrivals();index=Math.min(index,Math.max(0,rows.length-1));data=rows[index]||adapter.lesson1Data(activeCourse);quietStep();d.dataset.chapter='6';d.dataset.line='aankomsten-zuid';d.dataset.track=data.track;d.dataset.southTrack=data.track;southTrackNav.replaceChildren();for(const row of southRows()){const button=document.createElement('button');button.type='button';button.textContent=row.track.replace('-','−');button.dataset.southTrack=row.track;button.disabled=!rows.some(item=>item.track===row.track);button.setAttribute('aria-pressed',String(rows[index]?.track===row.track));button.onclick=()=>{index=rows.findIndex(item=>item.track===row.track);render();};southTrackNav.append(button);}
    $('lklLessonSource').textContent=(data.arrival?.requiresTest?'Rekenvoorstel uit Kruins meetbasis · ':'Kruins meetbasis · ')+data.track;$('lklLessonTitle').textContent=activeCourse+' · Aankomsten op ZUID';$('lklLessonProgress').textContent=rows.length?(index+1)+' van '+rows.length+' · '+data.track:'Geen zuidaankomst';$('lklExerciseTitle').textContent=rows.length?data.track+(introductoryExample()?' · Romp A op Zuid':' · Romp en Kruis bij dezelfde bandbal'):'Nog geen Romp-aankomst op ZUID';$('lklExerciseText').textContent='Bekijk de eigen aankomstwaarden van dit spoor.';
    renderSouthOverview();
    if(rows.length&&!data.rompPart){renderArrivalProposal(data);valueTable([{label:'Romp · V',value:lineNumber(data.arrival.V),status:data.arrival.origin},{label:'Romp · A',value:lineNumber(data.arrival.A),status:'voorstel · testen'}]);}else if(rows.length){const pair=sharedPair(data,data.rompPart,data.kruisPart),incoming=pair.incoming,outgoing=introductoryExample()?null:pair.outgoing;drawContactLesson(data,incoming,outgoing);valueTable([{owner:'romp',label:'Romp · A',value:lineNumber(data.route.romp.to.value),status:lineStatus(data.route.romp.to)},...(outgoing?[{owner:'kruis',label:'Kruis · V',value:lineNumber(data.route.kruis.from.value),status:lineStatus(data.route.kruis.from)}]:[])]);if(!outgoing&&!introductoryExample())$('lklGeometryNotice').textContent='Het aansluitende Kruis is nog niet bekend; er wordt geen vertrekwaarde geschat.';}else{field();$('lklGeometryNotice').textContent='Voor deze meetbasis is geen geldige Romp naar Zuid beschikbaar. Er wordt geen bal geplaatst.';}
    const omitted=southRows().filter(row=>!rows.includes(row)).map(row=>row.track);$('lklApproach').textContent=omitted.length?'Geen Romp-aankomst op Zuid voor '+omitted.join(', ')+'.':'';$('lklCourseSimulationNote').textContent='';const vraLink=document.createElement('a');vraLink.href=courseUrl(activeCourse,13,{stap:1});vraLink.dataset.southExplanationLink='vra';vraLink.textContent='Uitleg: lijnen · V, R en A';$('lklApproach').append(vraLink,document.createElement('br'));const link=document.createElement('a');link.dataset.courseParallelLink='true';const parallelIndex=parallelTracks.indexOf(data.track);link.href=activeCourse==='VIJF'?courseUrl(activeCourse,2,{stap:Math.max(0,parallelIndex)}):courseUrl(activeCourse,13,{stap:2});link.textContent=activeCourse==='VIJF'?'Bekijk deze parallel als volledig spoor':'Eigen tafel en berekende parallellen';if(!adapter.courseTrackKeys().includes(data.track)){link.removeAttribute('href');link.textContent='Aankomstvoorstel; het volledige spoor nog aanvullen.';}$('lklApproach').append(document.createElement('br'),link);
  }
  function renderLineLearning(){
    data=adapter.lesson1Data(activeCourse);quietStep();d.dataset.chapter='5';d.dataset.line='lijnen-vra';d.dataset.track=data.track;d.dataset.vraStep=String(index);for(const key of ['northAnchorR','northAnchorA','northAnchorV'])delete d.dataset[key];const body=data.rompPart,pair=sharedPair(data,body,data.kruisPart),kop=data.journey.find(part=>part.key==='kop'),nek=data.journey.find(part=>part.key==='nek');
    $('lklLessonTitle').textContent=activeCourse+' · Lijnen: V, R en A';$('lklLessonProgress').textContent=(index+1)+' van 4';$('lklExerciseTitle').textContent=['V en A zijn punten van een lijn','Eén bandbal, twee lijnen','Eigen tafel: eerst VIJF, daarna ZES','R op Noord als meetanker'][index];
    if(index===0||index===2){drawLineLesson(data,body);if(body)valueTable(['from','to'].map(side=>({owner:'romp',label:'Romp · '+(side==='from'?'V (vertrek)':'A (aankomst)'),value:lineNumber(data.route.romp[side].value),status:lineStatus(data.route.romp[side])})));else $('lklGeometryNotice').textContent='De Romp is nog niet berekenbaar; er wordt geen voorbeeldlijn geschat.';}
    if(index===1){if(pair.incoming){drawContactLesson(data,pair.incoming,pair.outgoing);valueTable([{owner:'romp',label:'Romp · A',value:lineNumber(data.route.romp.to.value),status:lineStatus(data.route.romp.to)},...(pair.outgoing?[{owner:'kruis',label:'Kruis · V',value:lineNumber(data.route.kruis.from.value),status:lineStatus(data.route.kruis.from)}]:[])]);}else field();}
    if(index===3){if(kop&&data.neusPart){const north=sharedPair(data,kop,null);drawContactLesson(data,north.incoming,north.outgoing);const r=SpoorGeometry.contact(data.route.kop.from,data.route.kop.to,data.geometry),a=SpoorGeometry.arrivalFromBall(data.neusPart.to,r,data.geometry),v=SpoorGeometry.departureFromBall(data.neusPart.to,a,data.route.kop.from.band,data.geometry);d.dataset.northAnchorR=String(r.value);d.dataset.northAnchorA=String(a.value);d.dataset.northAnchorV=String(v.value);valueTable([{label:'R op Noord · bandpositie',value:lineNumber(r.value),status:data.route.kop.to.observedContact?'meetanker uit bron':'hier berekend'},{owner:'kop',label:'Koplijn · V',value:lineNumber(v.value),status:'uit meetanker berekend'},{owner:'kop',label:'Koplijn · A',value:lineNumber(a.value),status:'uit meetanker berekend'}]);}else{drawLineLesson(data,data.neusPart);$('lklGeometryNotice').textContent='Voor '+activeCourse+' op deze tafel ontbreekt een bekende Kop naar Noord. Met een gemeten R op Noord kan de Kop worden vastgelegd; er wordt nu geen Kop getekend.';}}
    const texts=['V is waar een lijn begint op een stiplijn; A is waar diezelfde lijn eindigt op een stiplijn. In dit voorbeeld lees je V en A van de Romp van '+activeCourse+'. De waarde hoort bij de lijn, niet bij de band.','Bij het bandcontact eindigt de Romp en begint het Kruis. Elke lijn heeft haar eigen richting en eigen stipwaarde: Romp A en Kruis V. R is het bandcontact van de gedeelde bandbal; dat is geen derde stipwaarde.','Twee posities van het balmiddelpunt op dezelfde rechte lijn bepalen haar richting. Verleng die lijn tot de stiplijnen voor haar V en A. Bij een bekende vertrekbal en gemeten R kan de app diezelfde lijn en haar V/A bepalen. De richting na de volgende botsing volgt daar niet vanzelf uit.','Soms zie je juist het raakpunt R op Noord goed. Gebruik dat als meetanker van de Kop. De vertrekbal bij West volgt uit de bekende Neus. Daarmee ligt de Koplijn vast en kunnen haar V en A op de stiplijnen worden bepaald.'];$('lklExerciseText').textContent=texts[index];
    if(index===2||index===3){const list=document.createElement('ol');for(const text of index===2?['Kies je eigen tafel en begin met VIJF, zonder +/−-stand. Open het Spoorscherm.','Meet Neus, Kop en Romp met de beschikbare meetvelden. Bij de Kop kies je A of R; Kop V volgt uit de Neus.','Speel het hoofdspoor aan de echte tafel, vergelijk met de getoonde lijnen en herhaal de stoten.','Bewaar je volledige basis in je eigen tafelbestand. Herhaal daarna deze werkwijze met ZES.']:['Leg eerst de Neus en daarmee de vertrekbal van de Kop vast.','Observeer R op Noord, bijvoorbeeld met pionnen op de bandrand. Noteer het als Kop R, band Noord.','Kies in het Spoorscherm bij Kop de invoer R op Noord. De app bepaalt Kop A; Kop V volgt uit de vorige bandbal.','Controleer de berekende Koplijn met een nieuwe waarneming en bewaar de meting.']){const item=document.createElement('li');item.textContent=text;list.append(item);}lineLearningPanel.append(list);}
    if(index===2){const note=document.createElement('p');note.dataset.meetParallels='true';note.textContent='Na je eigen basis kies je één vervolg: laat bijvoorbeeld VIJF+1 uitrekenen, of meet zelf een gekozen spoor. Korte en lange Neus zijn afzonderlijke vervolgen. Eén keuze voor vandaag is genoeg.';lineLearningPanel.append(note);const nav=document.createElement('nav');nav.setAttribute('aria-label','Meetvolgorde hoofdsporen');for(const [i,pattern]of ['VIJF','ZES'].entries()){const link=document.createElement('a');link.href=courseUrl(pattern,13,{stap:2});link.dataset.measurePattern=pattern;link.textContent=(i+1)+'. '+pattern;link.style.cssText='display:inline-flex;align-items:center;min-height:44px;margin-right:18px';if(pattern===activeCourse)link.setAttribute('aria-current','step');nav.append(link);}lineLearningPanel.append(nav);}
    $('lklApproach').textContent=index===3?'Dit voorbeeld gebruikt R als invoer.':'Bekijk de waarden bij de getoonde lijn.';$('lklCourseSimulationNote').textContent='De afbeeldingen gebruiken de eigen waarden en balgeometrie van '+activeCourse+'. Gemeten, berekend en referentie worden apart aangegeven.';
  }

  function renderParallel(){
    data=adapter.lesson1Data(courseTrack());quietStep();renderParallelNames();renderParallelStages();delete d.dataset.briefPattern;if(lesson===2&&index>=parallelTracks.length){renderBriefPattern();return;}const view=parallelView;parallelViews.hidden=false;d.dataset.line='parallellen';d.dataset.view=view;
    $('lklLessonProgress').textContent=`Stap ${index+1} van ${parallelStepCount()} · ${data.trackLabel} · ${data.tableLabel||'Klein'}`;
    $('lklExerciseTitle').textContent=data.trackLabel+' vergelijken met VIJF';
    $('lklExerciseText').textContent='Ik verschuif mijn afstoot parallel. Ik vergelijk '+data.trackLabel+' met het basisspoor VIJF en bekijk ook de aankomst. Afzonderlijke gemeten vervolglijnen hoeven niet strikt parallel te lopen.';
    if(data.departureAdjustment)$('lklExerciseText').textContent+=' Bij VIJF−2 ligt het theoretische vertrek op de zuidband. Daar past geen hele bal. De getoonde bal is iets naar binnen geschoven op dezelfde Neuslijn: dezelfde richting en meetwaarden, een iets kortere Neus.';
    if(view==='arrivals')$('lklExerciseText').textContent+=' Aankomst toont punten. Met Spoor zie je de lijnen weer.';
    $('lklApproach').textContent='Vergelijk de sporen. Detailbeelden staan bij het eigen onderdeel Aankomsten op ZUID.';const southIndex=southArrivals().findIndex(row=>row.track===data.track),southLink=document.createElement('a');southLink.dataset.courseSouthLink='true';southLink.href=courseUrl(activeCourse,6,{stap:Math.max(0,southIndex)});southLink.textContent=southIndex>=0?'Bekijk '+data.trackLabel+' op Zuid, met balbreedte':'Bekijk de aankomst van VIJF op Zuid';$('lklApproach').append(document.createElement('br'),southLink);
    for(const b of parallelViews.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.vijfView===view));field();
    if(data.excluded){const unknown=data.actualPattern==='?';$('lklGeometryNotice').textContent=unknown?data.trackLabel+': het bandverloop is nog niet te bepalen. Controleer Neus, Kop en Romp in de gebruikte meetbasis.':data.trackLabel+' valt buiten LKL ('+data.actualPattern+'). De tafel blijft leeg.';el('text',{x:data.geometry.widthCm/2,y:data.geometry.heightCm/2,'text-anchor':'middle','font-size':6.5},unknown?'Meetbasis nog onvolledig':'Geen passend LKL-spoor');return;}
    if(data.unavailable)$('lklGeometryNotice').textContent=data.track==='VIJF-2'?'Bij VIJF−2 valt de opgeslagen Romp-lijn bij de hoek buiten de opgegeven band. Hier zie je daarom alleen het berekenbare voorste deel; de meetwaarden blijven behouden.':'Het vervolg vanaf '+names[data.unavailable]+' is nog niet geldig of bepaald. Ik toon alleen het beschikbare Spoor.';
    const prefs=window.ThreeBParallelDisplay?.get()||{mode:'step'},base=adapter.lesson1Data('VIJF');d.dataset.parallelMode=prefs.mode;d.dataset.parallelStage=String(parallelBuildStage);
    if(prefs.mode==='all'&&view!=='arrivals'){for(const track of parallelTracks){if(track===data.track)continue;const choice=adapter.lesson1Data(track);if(choice.excluded)continue;for(const part of parallelParts(choice)){if(view==='framework'&&!['neus','romp'].includes(part.key))continue;el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,'stroke-width':.85,opacity:.72,...parallelAttrs(track,part.key),'data-parallel-comparison':track});extendCourseLine(part,choice);}}}
    else if(view==='framework')for(const p of parallelParts(base).filter(p=>['neus','romp'].includes(p.key)))courseSegment(p,true,base.track,base);
    for(const p of parallelParts(data)){
      if(view==='arrivals'&&p.fraction===1)drawKarkasDiamonds(p,data.geometry,data.route[p.key]?.to);else if(view!=='arrivals'&&['neus','romp'].includes(p.key))drawKarkasDiamonds(p,data.geometry);
      if(view==='arrivals'){
        if(p.fraction===1){const ref=data.route[p.key]?.to;const mark=numberedBall(p.to,'',colors[p.key],'course-arrival');mark.dataset.arrival=p.key;const q=lerp(p.to,{x:data.geometry.widthCm/2,y:data.geometry.heightCm/2},.1);el('text',{'data-arrival-label':p.key,x:q.x,y:q.y,'font-size':5.8,'text-anchor':'middle'},names[p.key]+' '+SpoorScreenFormat.format(ref?.value));}

      }else if(view==='whole'||['neus','romp'].includes(p.key))courseSegment(p,false,data.track);
    }
    if(view!=='arrivals'){const nose=data.journey.find(p=>p.key==='neus');if(nose){const ball=numberedBall(nose.from,1,'white','lesson-ball');if(data.departureAdjustment)ball.dataset.adjustedStart='true';}const body=data.journey.find(p=>p.key==='romp');if(body)numberedBall(lerp(body.from,body.to,.55),3,'#f34d4d','lesson-target');}
  }

  window.addEventListener('threeb-parallel-display',()=>{if(d.open&&(lesson===2||lesson===5)){parallelBuildStage=0;render();}});
  parallelViews.onclick=e=>{const view=e.target.closest('[data-vijf-view]')?.dataset.vijfView;if(view){parallelView=view;render();}};
  const viaTwo=document.createElement('section');viaTwo.id='viaBallTwoIntro';viaTwo.hidden=true;viaTwo.innerHTML='<svg viewBox="0 0 240 175" width="240" height="175" style="display:block;max-width:100%;height:auto" role="img" aria-label="Schema: aanloop naar bal 2 en gewenste Neus na contact"><defs><marker id="viaTwoArrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#173b30"/></marker></defs><path d="M115 160V115" fill="none" stroke="#173b30" stroke-width="3" stroke-dasharray="5 3" marker-end="url(#viaTwoArrow)"/><path d="M115 95L75 25.7" fill="none" stroke="#298db0" stroke-width="4" marker-end="url(#viaTwoArrow)"/><circle cx="115" cy="95" r="17" fill="white" stroke="#173b30"/><circle cx="144.444" cy="78" r="17" fill="#f3d65d" stroke="#173b30"/><text x="115" y="101" text-anchor="middle" font-size="17" fill="#173b30">1</text><text x="144.444" y="84" text-anchor="middle" font-size="17" fill="#173b30">2</text><text x="22" y="35" font-size="15" fill="#173b30">Neus</text><text x="130" y="155" font-size="15" fill="#173b30">Aanloop</text></svg><p>Schema: de aanloop naar bal 2 en de gewenste Neus zijn verschillende richtingen. Dit schema geeft geen vaste raakdikte voor iedere ligging.</p><h4>Dik of dun raken</h4><p>Hoeveel je bal 2 raakt, beïnvloedt hoe beide ballen verdergaan. De ligging van bal 1 en bal 2 bepaalt hoe je op de gewenste Neus kunt aansluiten. Je zoekt geen vaste dikte die altijd bij VIJF hoort.</p><h4>Hoog of laag afstoten</h4><p>Dik/dun gaat over hoeveel je bal 2 raakt. Hoog/laag gaat over waar je bal 1 met de pomerans raakt. Die afstoothoogte beïnvloedt de rol en de richting waarin bal 1 na het contact verdergaat. Het zijn verschillende keuzes die samen de uitvoering bepalen.</p><h4>Rollend of schuivend</h4><p>Hoog/laag benoemt waar de pomerans bal 1 raakt. Rollend/schuivend benoemt de toestand van bal 1 wanneer hij bal 2 bereikt. Dat is niet automatisch hetzelfde: ook de afstand en het tempo spelen mee. Die toestand beïnvloedt het vertrek na bal 2 en hoort dus bij de aansluiting op het gekozen patroon.</p><h4>Tempo en verdere uitvoering</h4><p>Ook snelheid, afstand tot bal 2 en de lengte van de Neus tellen mee. We behandelen die onderdelen gericht bij de voorbeelden. Zij-effect en precieze correcties werken we later uit.</p><h4>Hoe bereik je het gekozen patroon?</h4><p>Eerst bepaal je op welk Spoor Rood ligt. Daarna bekijk je hoe bal 1 via bal 2 op de Neus van dat patroon kan vertrekken. VIJF is het eerste herkenbare voorbeeld; dezelfde aanpak geldt voor de andere Sporen en hun parallellen, met hun eigen Neus.</p><h4>De klos</h4><p>Bal 2 blijft na het contact ook bewegen. Hij kan later opnieuw op de weg van bal 1 komen. Kruisende baanlijnen alleen betekenen nog geen klos: de ballen moeten daar ook tegelijk aankomen.</p><p>De verdere voorbeelden behandelen de uitvoeringskeuzes afzonderlijk en in samenhang. De cursus blijft Kruins meetbasis gebruiken.</p>';$('lklExerciseText').after(viaTwo);
  const correctionPatternNav=document.createElement('nav');correctionPatternNav.id='correctionPatternNav';correctionPatternNav.setAttribute('aria-label','Voorbeelden bij correctie');correctionPatternNav.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';correctionPatternNav.hidden=true;progressRow.after(correctionPatternNav);
  const correctionSetup=document.createElement('section');correctionSetup.id='correctionSetup';correctionSetup.hidden=true;correctionSetup.innerHTML='<label>Patroon <select id="correctionPattern" aria-label="Patroon bij correctie"></select></label><span class="hint">Linksom · eerste band West</span><details id="correctionCustom"><summary>Instelbare ligging</summary><label>Parallel <select id="correctionOffset" aria-label="Parallel bij correctie"></select></label><label>Neus <select id="correctionLength" aria-label="Neuszone bij correctie"><option value="kort">kort</option><option value="midden">midden</option><option value="lang">lang</option></select></label></details><details id="correctionRedCustom"><summary>Rood instellen</summary><label>Rood op <select id="correctionRedLine" aria-label="Lijn voor Rood"><option value="romp">Romp</option><option value="kruis">Kruis</option><option value="been">Been</option></select></label><label class="correction-red-position">Romp <input id="correctionRedPosition" type="range" min="1" max="300" step="1" value="90" aria-label="Positie van Rood over Romp, Kruis en Been"> Been <output id="correctionRedValue" for="correctionRedPosition">90%</output></label></details><details id="correctionGrid"><summary>Plaats W/R</summary><div class="correction-grid-options"><label>Raster <select id="correctionGridStep" aria-label="Raster verfijnen"><option value="10">1 stip</option><option value="5">½ stip</option><option value="2.5">¼ stip</option><option value="1">⅒ stip</option></select></label><label><input id="correctionGridVisible" type="checkbox" checked> toon</label><button type="button" id="correctionGridReset">Voorbeeld</button></div><p class="hint correction-grid-help">Balcentrum: x Noord · y West. Sleep of bewerk.</p><div class="correction-place-row"><b>W</b><label>x <input type="number" inputmode="decimal" data-place-ball="white" data-place-axis="x" aria-label="Wit x"></label><label>y <input type="number" inputmode="decimal" data-place-ball="white" data-place-axis="y" aria-label="Wit y"></label></div><div class="correction-place-row"><b>R</b><label>x <input type="number" inputmode="decimal" data-place-ball="red" data-place-axis="x" aria-label="Rood x"></label><label>y <input type="number" inputmode="decimal" data-place-ball="red" data-place-axis="y" aria-label="Rood y"></label></div></details>';
  correctionPatternNav.before(correctionSetup);
  for(const pattern of correctionPatternNames)correctionSetup.querySelector('#correctionPattern').add(new Option(pattern,pattern));
  function resetCorrectionChoice(keepWhite=false){if(!keepWhite)delete correctionGridState().white;const c=correctionCase();correctionStages[c.track]=0;correctionRevealed[c.track]=false;correctionRompShown[c.track]=false;correctionClockMinutes={kort:5,midden:15,lang:30}[c.lengthKind];data=readLessonData();render();}
  correctionSetup.querySelector('#correctionPattern').onchange=e=>{correctionChoice.pattern=e.target.value;
    delete correctionChoice.target;delete correctionGridState().red;delete d.dataset.targetTrack;
    const c=correctionCase();
    if(!adapter.courseTrackKeys().includes(c.track)){correctionChoice.mode='custom';correctionChoice.offset=0;index=0}
    resetCorrectionChoice();};
  correctionSetup.querySelector('#correctionOffset').onchange=e=>{correctionChoice.offset=Number(e.target.value);correctionChoice.mode='custom';index=0;resetCorrectionChoice();};
  correctionSetup.querySelector('#correctionLength').onchange=e=>{if(correctionChoice.mode==='fixed')correctionChoice.offset=correctionCase().offset;correctionChoice.mode='custom';index=0;correctionChoice.lengthKind=e.target.value;resetCorrectionChoice();};
  correctionSetup.querySelector('details').addEventListener('toggle',()=>{if(lesson===5&&correctionSetup.querySelector('details').open&&correctionChoice.mode!=='custom'){correctionChoice.offset=correctionCase().offset;correctionChoice.mode='custom';index=0;resetCorrectionChoice();}});
  const correctionRedPanel=correctionSetup.querySelector('#correctionRedCustom');
  function updateCorrectionRed(){const scroll=info.scrollTop,focus=document.activeElement,ball=svg.contains(focus)?focus.dataset.placeBall:null,tableFocus=focus===svg;correctionGridUpdating=true;try{render();}finally{correctionGridUpdating=false;}info.scrollTop=scroll;if(ball)svg.querySelector('[data-place-ball="'+ball+'"]')?.focus({preventScroll:true});else if(tableFocus)svg.focus({preventScroll:true});}
  correctionSetup.querySelector('#correctionRedLine').onchange=e=>{correctionChoice.redLine=e.target.value;delete correctionGridState().red;updateCorrectionRed();};
  correctionSetup.querySelector('#correctionRedPosition').oninput=e=>{const progress=Number(e.target.value),part=Math.min(2,Math.floor(progress/100));correctionChoice.redLine=correctionRedLines[part];correctionChoice.redPosition=(progress-part*100)/100;delete correctionGridState().red;updateCorrectionRed();};
  for(const input of correctionSetup.querySelectorAll('[data-place-axis]'))input.onchange=()=>{const key=input.dataset.placeBall,inputs=[...correctionSetup.querySelectorAll('[data-place-ball="'+key+'"][data-place-axis]')];if(inputs.some(n=>!n.value.trim()||!Number.isFinite(Number(n.value))))return;correctionEditPlace(key,Object.fromEntries(inputs.map(n=>[n.dataset.placeAxis,Number(n.value)])));};
  correctionSetup.querySelector('#correctionGridStep').onchange=e=>{const grid=correctionGridState();grid.step=Number(e.target.value);if(correctionLastPlaces)for(const key of ['white','red'])grid[key]=correctionSnap(correctionPlaceValue(correctionLastPlaces[key],correctionLastPlaces.geometry),correctionLastPlaces.geometry,correctionLastPlaces.radius);updateCorrectionRed();};
  correctionSetup.querySelector('#correctionGridVisible').onchange=e=>{correctionGridState().visible=e.target.checked;updateCorrectionRed();};
  correctionSetup.querySelector('#correctionGridReset').onclick=()=>{const grid=correctionGridState();delete grid.white;delete grid.red;updateCorrectionRed();};
  for(const panel of correctionSetup.querySelectorAll('details'))panel.addEventListener('toggle',()=>{if(panel.open)for(const other of correctionSetup.querySelectorAll('details'))if(other!==panel)other.open=false;});
  function renderCorrectionRedSetup(){const line=correctionRedLine(),base=correctionData(correctionCase().base),placement=correctionRedPlacement(base),input=correctionSetup.querySelector('#correctionRedPosition'),parts=correctionRedLines.map(key=>correctionRedPlacement(base,key)),available=parts.map((part,index)=>part?{part,index}:null).filter(Boolean);correctionSetup.querySelector('#correctionRedLine').value=line;correctionRedPanel.querySelector('summary').textContent='Rood: Romp → Kruis → Been';input.disabled=!available.length;input.min=String(available.length?available[0].index*100+available[0].part.min:1);input.max=String(available.length?available.at(-1).index*100+available.at(-1).part.max:299);input.value=String(correctionRedLines.indexOf(line)*100+(placement?.percent??90));input.setAttribute('aria-valuetext',placement?names[line]+' '+placement.percent+'%':'Geen meetbasis');correctionSetup.querySelector('#correctionRedValue').textContent=placement?names[line]+' '+placement.percent+'%':'geen meetbasis';}

  function randomCorrection(){const choices=[];for(const track of adapter.courseTrackKeys()){const match=track.match(/^(VIER|VIJF|ZES|ZEVEN|ACHT)([+-]\d+)?$/);if(!match||match[1]!==correctionChoice.pattern)continue;const candidate=correctionData(track),zones=correctionNoseZones(candidate);if(!candidate?.rompPart||!zones)continue;for(const zone of zones.zones)if(zone.available)choices.push({offset:Number(match[2]||0),lengthKind:zone.kind});}if(!choices.length){$('lklGeometryNotice').textContent='Voor dit patroon zijn geen sporen met een geldige Romp beschikbaar voor Random. Kies Zelf kiezen om de beschikbare Neus te bekijken.';return;}const current=correctionCase(),different=choices.filter(c=>c.offset!==current.offset||c.lengthKind!==current.lengthKind),pool=different.length?different:choices;Object.assign(correctionChoice,pool[Math.floor(Math.random()*pool.length)],{mode:'random'});correctionSetup.querySelector('details').open=false;index=0;resetCorrectionChoice();}
  function renderCorrectionSetup(){correctionSetup.hidden=lesson!==5;if(lesson!==5)return;correctionSetup.querySelector('#correctionPattern').replaceChildren(...correctionPatternNames.map(k=>new Option(k,k)));correctionSetup.querySelector('#correctionPattern').value=correctionChoice.pattern;const select=correctionSetup.querySelector('#correctionOffset'),current=correctionCase().offset;select.replaceChildren();const offsets=adapter.courseTrackKeys().map(track=>track.match(new RegExp('^'+correctionChoice.pattern+'([+-]\\d+)?$'))).filter(Boolean).map(match=>Number(match[1]||0)).sort((a,b)=>a-b);if(!offsets.includes(current))offsets.push(current);for(const offset of offsets){const label=offset?(offset>0?'+':'−')+Math.abs(offset):'basis';select.add(new Option(label,String(offset)));}select.value=String(current);correctionSetup.querySelector('#correctionLength').value=correctionChoice.lengthKind;renderCorrectionRedSetup();}
  let correctionClockMinutes=15;const correctionClockDirections={},correctionRevealed={},correctionRompShown={},correctionStages={};
  const clockChoices=[{minutes:30,label:'half'},{minutes:15,label:'kwart'},{minutes:10,label:'tien'},{minutes:5,label:'vijf'}];
  const clockPatternNames=['NUL','EEN','TWEE','DRIE','VIER','VIJF','ZES','ZEVEN','ACHT','NEGEN','TIEN'];
  function correctionClockName(value,direction,minutes){const point=value+direction*minutes/6,whole=Math.floor(point/10+1e-8),minute=Math.round((point/10-whole)*60);if(!minute)return clockPatternNames[whole]||String(point);if(minute===30)return 'half '+clockPatternNames[whole+1];const before=minute>30,amount=before?60-minute:minute,word={5:'vijf',10:'tien',15:'kwart',20:'twintig',25:'vijfentwintig'}[amount]||String(amount);return word+' '+(before?'vóór ':'over ')+clockPatternNames[whole+(before?1:0)];}

  const correctionAimNav=document.createElement('nav');correctionAimNav.id='correctionAimNav';correctionAimNav.setAttribute('aria-label','Indicatieve richtkeuze in kloktaal');correctionAimNav.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';correctionAimNav.hidden=true;correctionPatternNav.after(correctionAimNav);
  function correctionAimReachable(example,minutes,direction){const value=Number(example.nominalA??correctionData(example.track)?.route.neus.to.value)+direction*minutes/6;if(!Number.isFinite(value))return false;if(!example.white||!example.geometry)return value>=0&&value<=80;const g=example.geometry,w=example.white,aim=SpoorGeometry.point({band:'west',value},g),t=(g.inset-w.x)/(aim.x-w.x),y=w.y+t*(aim.y-w.y);return t>0&&y>=g.inset-1e-7&&y<=g.heightCm-g.inset+1e-7;}
  function correctionDirection(example){const direction=example.requiredDirection||correctionClockDirections[example.track]||Math.sign(example.delta);return example.requiredDirection||correctionAimReachable(example,correctionClockMinutes,direction)?direction:correctionAimReachable(example,correctionClockMinutes,-direction)?-direction:direction;}

  function renderCorrectionAimNav(example){correctionAimNav.replaceChildren();for(const choice of clockChoices){const button=document.createElement('button');button.type='button';button.textContent=choice.label;button.dataset.clockMinutes=choice.minutes;button.setAttribute('aria-pressed',String(correctionClockMinutes===choice.minutes));button.style.cssText='margin:0;padding:6px 12px';button.onclick=()=>{correctionClockMinutes=choice.minutes;render();};correctionAimNav.append(button);}const side=document.createElement('select');side.setAttribute('aria-label','Vóór of over');side.dataset.clockDirection='true';side.style.cssText='font:inherit;min-height:44px;padding:6px;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30';side.add(new Option('vóór','-1'));side.add(new Option('over','1'));const original=Number(example.nominalA??correctionData(example.track)?.route.neus.to.value);for(const option of side.options)option.disabled=!correctionAimReachable(example,correctionClockMinutes,Number(option.value));side.value=String(correctionDirection(example));side.hidden=!!example.requiredDirection;side.onchange=()=>{correctionClockDirections[example.track]=Number(side.value);render();};correctionAimNav.append(side);}
  const correctionReveal=document.createElement('button');correctionReveal.id='correctionReveal';correctionReveal.type='button';correctionReveal.hidden=true;correctionReveal.style.cssText='margin:0;padding:6px 10px;font-weight:700';correctionReveal.onclick=()=>{const track=correctionCase().track;correctionStages[track]=(correctionStages[track]||0)%2?0:1;render();};$('lklExerciseText').after(correctionReveal);
  const targetControls=document.createElement('section');targetControls.id='correctionTargets';targetControls.hidden=true;info.prepend(targetControls);
  const targetDock=document.createElement('nav');targetDock.id='correctionTargetDock';targetDock.hidden=true;targetDock.setAttribute('aria-label','Doelspoor kiezen bij Rood');stage.append(targetDock);
  const targetSourceCache=new Map();
  const targetTrackName=track=>String(track).replace(/^HALF/,'HALF ').replace(/-(\d+)/,'−$1');
  function correctionTargetSources(){const table=adapter.tableTextSettings?.().courseTable||'klein',g=data?.geometry,key=JSON.stringify([correctionChoice.pattern,table,adapter.tableTextSettings?.().measurementTable,g?.widthCm,g?.heightCm,g?.dotOffsetCm,g?.inset,data?.radiusCm,data?.beenPart?.fraction]);if(!targetSourceCache.has(key)){const names=adapter.courseTrackKeys(true).filter(track=>new RegExp('^(?:HALF)?'+correctionChoice.pattern+'(?:[+-]\\d+)?$').test(track)),sources=names.map(track=>correctionData(track)).filter(Boolean);targetSourceCache.set(key,sources);}return targetSourceCache.get(key);}
  function correctionTargetOptions(red,r,white=null){
    const sources=correctionTargetSources().filter(source=>correctionGridState().step<10||!source.track.startsWith('HALF')),records=[];
    for(const source of sources)for(const key of ['romp','kruis','been']){const part=source[key+'Part'];if(!part||!source.neusPart)continue;const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y,length=Math.hypot(dx,dy);if(!length)continue;const t=((red.x-part.from.x)*dx+(red.y-part.from.y)*dy)/(length*length),signed=(dx*(red.y-part.from.y)-dy*(red.x-part.from.x))/length;records.push({track:source.track,key,part,source,A:Number(source.route.neus.to.value),t,signed,distance:distanceToPart(red,part),dx,dy});}
    const hits=records.filter(record=>record.distance<=2*r+1e-7).sort((a,b)=>a.distance-b.distance||a.A-b.A),unique=[];for(const hit of hits)if(!unique.some(item=>item.track===hit.track))unique.push({...hit,direction:0});
    const measuredFits=!!white&&unique.some(record=>Math.hypot(white.x-record.source.neusPart.from.x,white.y-record.source.neusPart.from.y)<1e-6);
    const groups=new Map();for(const record of records){const n=record.source.neusPart.from,key=record.key+':'+n.x.toFixed(5)+':'+n.y.toFixed(5);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(record);}const pairs=[];
    for(const group of groups.values()){const sorted=group.sort((a,b)=>a.A-b.A);for(let i=1;i<sorted.length;i++){const lower=sorted[i-1],upper=sorted[i];if(upper.A<=lower.A)continue;const axis=Math.abs(lower.dx)>1e-8&&Math.abs(upper.dx)>1e-8?'x':'y';if([lower,upper].some(item=>{const v=item.part.to[axis]-item.part.from[axis],t=(red[axis]-item.part.from[axis])/v;return !Number.isFinite(t)||t<0||t>1;}))continue;const alignment=lower.dx*upper.dx+lower.dy*upper.dy>=0?1:-1;if(lower.signed*upper.signed*alignment>0)continue;const origin=lower.source.neusPart.from,departure=white?Math.hypot(white.x-origin.x,white.y-origin.y):0;pairs.push({lower,upper,departure,score:lower.distance+upper.distance});}}
    pairs.sort((a,b)=>a.departure-b.departure||a.score-b.score);if(pairs.length&&(!unique.length||!!white&&!measuredFits)){const {lower,upper}=pairs[0];return {kind:'correctie',options:[{...lower,direction:1},{...upper,direction:-1}],extra:0};}
    if(white)unique.sort((a,b)=>Number(Math.hypot(white.x-b.source.neusPart.from.x,white.y-b.source.neusPart.from.y)<1e-6)-Number(Math.hypot(white.x-a.source.neusPart.from.x,white.y-a.source.neusPart.from.y)<1e-6)||a.distance-b.distance);
    if(unique.length)return {kind:'past',options:unique.slice(0,2),extra:Math.max(0,unique.length-2)};
    records.sort((a,b)=>a.distance-b.distance);return {kind:'onvolledig',options:records.length?[{...records[0],direction:0}]:[],extra:0};
  }
  function renderCorrectionTargetChoices(result,selected){for(const panel of [targetControls,targetDock]){panel.replaceChildren();const caption=document.createElement('p');caption.textContent=result.kind==='correctie'?'Rood tussen twee sporen · kies + of −':result.kind==='past'?'Deze sporen passen bij Rood':'Geen twee omsluitende sporen in de meetbasis';panel.append(caption);for(const option of result.options){const button=document.createElement('button');button.type='button';button.dataset.targetTrack=option.track;button.dataset.targetPart=option.key;button.dataset.targetCorrection=String(option.direction);button.textContent=targetTrackName(option.track)+' · '+names[option.key]+(option.direction?' · corr '+(option.direction>0?'+':'−'):(result.kind==='past'?' · doel past':' · referentie'));button.setAttribute('aria-pressed',String(option===selected));button.onclick=()=>{correctionChoice.target={track:option.track,key:option.key,direction:option.direction};correctionStages[correctionCase().track]=0;updateCorrectionRed();};panel.append(button);}if(result.extra){const more=document.createElement('small');more.textContent='Nog '+result.extra+' doelsporen binnen balbereik.';panel.append(more);}}
  }
  const correctionRule=document.createElement('details');correctionRule.id='correctionRule';
  const correctionRuleTitle=document.createElement('summary');correctionRuleTitle.textContent='Waarom deze correctie?';
  const correctionRuleText=document.createElement('p');correctionRule.append(correctionRuleTitle,correctionRuleText);targetControls.after(correctionRule);
  function correctionFeedback(text){for(const panel of [targetControls,targetDock]){const line=document.createElement('p');line.dataset.chosenCorrection='true';line.setAttribute('role','status');line.style.fontWeight='700';line.textContent=text;panel.append(line);}}
  const bibuLineNav=document.createElement('nav');bibuLineNav.id='bibuLineNav';bibuLineNav.setAttribute('aria-label','Volg binnen en buiten per lijn');bibuLineNav.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';bibuLineNav.hidden=true;correctionPatternNav.after(bibuLineNav);
  style.textContent+='#lklLesson1 #correctionAimNav[hidden],#lklLesson1 #correctionPatternNav[hidden],#lklLesson1 #bibuLineNav[hidden]{display:none!important}#lklLesson1 #correctionAimNav button[aria-pressed=true],#lklLesson1 #correctionPatternNav button[aria-pressed=true],#lklLesson1 #bibuLineNav button[aria-current=step]{background:#173b30;color:#fff}';
  style.textContent+='#lklLesson1 #correctionSetup[hidden]{display:none!important}#correctionSetup{font-size:.9em;margin:4px 0}#correctionSetup>label{display:inline-flex;align-items:center;gap:6px;margin-right:8px}#correctionSetup select{font:inherit;min-height:44px;padding:4px;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30}#correctionSetup details{margin:4px 0}#correctionSetup summary{cursor:pointer}#correctionSetup details label{display:inline-flex;align-items:center;gap:5px;margin-right:10px}#lklLesson1 #correctionPatternNav button{font-size:.88em;margin:0;padding:5px 7px;min-height:44px}';
  style.textContent+='#lklLesson1[data-chapter="3"] .lkl-course-info{display:flex;flex-direction:column}#lklLesson1[data-chapter="3"] .lkl-course-info>*{flex-shrink:0}#lklLesson1[data-chapter="3"] #correctionSetup{order:-4}#lklLesson1[data-chapter="3"] #correctionPatternNav{order:-3}#lklLesson1[data-chapter="3"] #correctionAimNav{order:-5}@media(max-width:600px) and (orientation:portrait){#lklLesson1[data-chapter="3"] .lkl-lesson-layout{grid-template-rows:minmax(0,1fr) minmax(0,1fr)}}';
  style.textContent+='#correctionSetup details .correction-red-position{display:flex;gap:5px;font-size:.8em;margin:4px 0}#correctionSetup .correction-red-position input{min-width:0;flex:1;min-height:36px;margin:0}#correctionSetup .correction-red-position output{min-width:3em;text-align:right}';
  style.textContent+='#correctionGrid .correction-grid-options{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#correctionGrid .correction-grid-options label{margin:0}#correctionGrid .correction-grid-options button{margin:0;min-height:44px;font-size:.8em;padding:4px 6px}#correctionGrid .correction-grid-help{font-size:.75em;margin:2px 0}#correctionGrid .correction-place-row{display:flex;gap:6px;align-items:center;margin:3px 0}#correctionGrid .correction-place-row label{margin:0;flex:1;min-width:0}#correctionGrid input[type=number]{width:100%;min-width:0;min-height:40px;box-sizing:border-box;font:inherit;padding:4px;border:1px solid #78988b;border-radius:5px}#correctionGrid summary{font-size:.88em}@media(max-width:600px) and (orientation:portrait){#lklLesson1:has(#correctionGrid[open]) .lkl-lesson-layout{grid-template-rows:minmax(0,.66fr) minmax(0,1fr)}#lklLesson1 #correctionPatternNav{margin:4px 0!important}}';
  style.textContent+='#lklLesson1 #correctionTargets[hidden],#lklLesson1 #correctionTargetDock[hidden]{display:none!important}#lklLesson1 #correctionTargets{order:-6}#correctionRule{order:-2;font-size:.88em}#correctionRule summary{cursor:pointer;min-height:32px}#correctionRule[hidden]{display:none!important}#correctionTargets p,#correctionTargetDock p{font-size:.85em;margin:2px 0}#correctionTargets button,#correctionTargetDock button{margin:2px;padding:5px 7px;min-height:44px;font-size:.85em}#correctionTargets button[aria-pressed=true],#correctionTargetDock button[aria-pressed=true]{background:#173b30;color:white}#correctionTargetDock{display:none}#lklLesson1.course-fullscreen #correctionTargetDock:not([hidden]){display:flex;flex-wrap:wrap;justify-content:center;position:absolute;left:6px;right:6px;bottom:max(6px,env(safe-area-inset-bottom));z-index:1;background:#faf8eff2;border-radius:7px;padding:4px}#correctionTargetDock p{width:100%;text-align:center}#correctionTargetDock small{width:100%;text-align:center}#correctionTargetDock button{flex:1 1 0;min-width:0;max-width:calc(50% - 4px);white-space:normal;line-height:1.15;font-size:12px}@media(orientation:landscape){#lklLesson1.course-fullscreen #correctionTargetDock:not([hidden]){right:auto;bottom:auto;top:6px;width:min(260px,29vw)}}';
  function renderCorrectionPatternNav(base){
    correctionPatternNav.replaceChildren();
    if(lesson===9){for(const example of bibuExamples){const button=document.createElement('button');button.type='button';button.textContent=example.word+' · '+example.track;button.dataset.correctionBase=example.base;button.setAttribute('aria-pressed',String(example.base===base));button.onclick=()=>{index=bibuExamples.indexOf(example);render();};correctionPatternNav.append(button);}return;}
    for(const [slot,offset]of [2,-1].entries()){const button=document.createElement('button');button.type='button';button.textContent=(offset>0?'+':'−')+Math.abs(offset);button.dataset.correctionSlot=slot;const key=correctionChoice.pattern+(offset>0?'+':'')+offset;button.disabled=!adapter.courseTrackKeys().includes(key);if(button.disabled)button.title='Geen opgeslagen Neus voor '+key;button.setAttribute('aria-pressed',String(correctionChoice.mode==='fixed'&&index===slot));button.onclick=()=>{correctionChoice.mode='fixed';correctionChoice.lengthKind='midden';correctionSetup.querySelector('details').open=false;index=slot;resetCorrectionChoice();};correctionPatternNav.append(button);}
    const random=document.createElement('button');random.type='button';random.id='correctionRandom';random.textContent='Random';random.setAttribute('aria-pressed',String(correctionChoice.mode==='random'));random.onclick=randomCorrection;correctionPatternNav.append(random);
    const custom=document.createElement('button');custom.type='button';custom.id='correctionChoose';custom.textContent='Zelf kiezen';custom.setAttribute('aria-pressed',String(correctionChoice.mode==='custom'));custom.onclick=()=>{correctionChoice.offset=correctionCase().offset;correctionChoice.mode='custom';index=0;correctionSetup.querySelector('details').open=true;resetCorrectionChoice();};correctionPatternNav.append(custom,correctionReveal);

  }
  function openBibuExample(which=0){if(!bibuExamples.length){location.assign(courseUrl('VIER',9));return;}openLesson(9);index=Math.max(0,Math.min(bibuExamples.length-1,which));bibuFocus='neus';data=readLessonData();render();}
  function renderBibuLesson(example){
    const base=adapter.lesson1Data(example.base),candidate=adapter.lesson1Data(example.track),keys=['neus','kop','nek','romp'],partOf=(d,key)=>key==='neus'?d.neusPart:key==='romp'?d.rompPart:d.journey.find(part=>part.key===key);
    data=candidate;quietStep();field();renderCorrectionPatternNav(example.base,true);bibuLineNav.hidden=false;bibuLineNav.replaceChildren();
    for(const [i,key]of keys.entries()){const button=document.createElement('button');button.type='button';button.textContent=names[key]+' · '+example.sides[i];button.dataset.bibuLine=key;button.dataset.side=example.sides[i];button.style.cssText='margin:0;padding:6px 9px';if(key===bibuFocus)button.setAttribute('aria-current','step');button.onclick=()=>{bibuFocus=key;render();};bibuLineNav.append(button);}
    const focus=keys.indexOf(bibuFocus),side=example.sides[focus],reference=partOf(base,bibuFocus),chosen=partOf(candidate,bibuFocus);
    $('lklLessonProgress').textContent='Tip · voorbeeld '+(bibuExamples.indexOf(example)+1)+' van 2 · '+candidate.tableLabel;
    $('lklExerciseTitle').textContent=example.word+' · '+example.track+' · '+names[bibuFocus]+' '+side;
    $('lklExerciseText').textContent=(bibuExamples.indexOf(example)===0?'BIBU betekent binnen–buiten–binnen–buiten; BUBI begint buiten. Je vergelijkt de ligging van de opeenvolgende lijnen met het basisspoor. ':'')+example.track+' ten opzichte van '+example.base+': '+example.word+'. Kies de lijn die je wilt benadrukken.';
    $('lklApproach').textContent='Vanaf Rood kun je ook terugdenken: Romp → Nek → Kop → Neus.';
    $('lklCourseSimulationNote').textContent='Dunne lijn: '+example.base+'. Gekleurd spoor: '+example.track+'. De gekozen lijn is benadrukt op balbreedte.';
    const trackParts=d=>{const parts=new Map(d.journey.map(part=>[part.key,part]));for(const key of ['neus','romp','kruis','been'])if(d[key+'Part'])parts.set(key,d[key+'Part']);return [...parts.values()];};
    for(const [trackData,isBase]of [[base,true],[candidate,false]])for(const part of trackParts(trackData)){if(part.key===bibuFocus)continue;data=trackData;const line=el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:isBase?'#f5d680':colors[part.key],'stroke-width':isBase?.7:1.2,opacity:isBase?.65:.7,...(isBase?{'stroke-dasharray':'3 2'}:{}),'data-bibu-track':trackData.track,'data-bibu-part':part.key});}
    if(reference){data=base;courseSegment(reference,true);}
    if(chosen){data=candidate;el('line',{x1:chosen.from.x,y1:chosen.from.y,x2:chosen.to.x,y2:chosen.to.y,stroke:colors[bibuFocus],'stroke-width':2*candidate.radiusCm,opacity:.2,'data-bibu-width':'true'});courseSegment(chosen);const q=lerp(chosen.from,chosen.to,.5);el('text',{x:q.x+2,y:q.y+6,'font-size':6,'data-bibu-side':side},side);}
    const missing=[];if(!reference)missing.push(example.base);if(!chosen)missing.push(example.track);
    if(missing.length)$('lklGeometryNotice').textContent=names[bibuFocus]+' '+side+' is hier de kijkregel. Voor '+missing.join(' en ')+' ontbreekt op '+candidate.tableLabel+' een geldige '+names[bibuFocus]+'. Die lijn wordt niet getekend. Bekijk de beschikbare lijnen of wissel naar Klein.';
    data=candidate;if(bibuFocus==='neus'&&chosen)numberedBall(chosen.from,1,'white','lesson-ball');if(bibuFocus==='romp'&&base.rompPart)numberedBall(lerp(base.rompPart.from,base.rompPart.to,.55),3,'#f34d4d','lesson-target');
    d.dataset.chapter='2';d.dataset.correctionBase=example.base;d.dataset.correctionTrack=example.track;d.dataset.correctionTip='bibu';d.dataset.bibuWord=example.word;d.dataset.bibuLine=bibuFocus;delete d.dataset.noseLength;
  }
  let initialKlos=new URLSearchParams(location.search).get('proef');
  function renderCorrectionLesson(){
    const fixture=correctionCase(),base=correctionData(fixture.base)||adapter.lesson1Data('VIJF'),configured=correctionData(fixture.track),candidate=configured||base;data=candidate;quietStep();field();renderCorrectionPatternNav(fixture.base);bibuLineNav.hidden=true;
    const g=candidate.geometry,r=candidate.radiusCm,zones=correctionNoseZones(candidate),redPlacement=correctionRedPlacement(base),previous=correctionLastPlaces;
    const fallbackWhite=configured&&zones?.selected?.available?zones.start:previous?correctionPlacePoint(correctionPlaceValue(previous.white,previous.geometry),g):candidate.neusPart?.from||{x:g.widthCm/2,y:g.heightCm/2},fallbackRed=redPlacement?.point||(previous?correctionPlacePoint(correctionPlaceValue(previous.red,previous.geometry),g):{x:g.widthCm/2,y:g.heightCm/2});
    const white=correctionPlacedBall('white',fallbackWhite,g,r),red=correctionPlacedBall('red',fallbackRed,g,r),result=correctionTargetOptions(red,r,white),saved=correctionChoice.target;
    const requested=result.options.find(option=>option.track===saved?.track&&option.key===saved?.key&&option.direction===saved?.direction),selected=requested||result.options[0],chosen=!!requested||result.kind!=='correctie';if(selected&&result.kind==='past')correctionChoice.target={track:selected.track,key:selected.key,direction:selected.direction};renderCorrectionTargetChoices(result,chosen?selected:null);correctionRule.hidden=false;
    d.dataset.chapter='3';d.dataset.correctionPhase='keuze';d.dataset.correctionTrack=fixture.track;d.dataset.correctionBase=fixture.base;d.dataset.noseLength=fixture.lengthKind;d.dataset.correctionMode=correctionChoice.mode;d.dataset.redLine=correctionRedLine();d.dataset.redPosition=String(redPlacement?.percent??'');d.dataset.targetUnreachable='false';d.dataset.targetFirstBand='west';d.dataset.targetKind=result.kind;d.dataset.targetCount=String(result.options.length);d.dataset.targetTrack=selected?.track||'';d.dataset.targetPart=selected?.key||'';
    const show=(correctionStages[fixture.track]||0)%2===0;correctionReveal.hidden=false;correctionReveal.disabled=false;correctionReveal.textContent=show?'Verberg sporen':'Toon sporen';
    correctionAimNav.hidden=!selected;
    if(selected){
      const source=selected.source,nose=source.neusPart,noCorrection=result.kind==='past'&&Math.hypot(white.x-nose.from.x,white.y-nose.from.y)<1e-6,dx=nose.to.x-nose.from.x,dy=nose.to.y-nose.from.y,atStip=white.y+(-g.dotOffsetCm-white.x)*dy/dx,nominalA=(1-atStip/g.heightCm)*80,sign=selected.direction||correctionDirection({track:selected.track,nominalA,white,geometry:g,delta:correctionClockDirections[selected.track]||Math.sign(fixture.delta)});
      const available=clockChoices.filter(choice=>correctionAimReachable({track:selected.track,nominalA,white,geometry:g},choice.minutes,sign));d.dataset.targetUnreachable=String(chosen&&!available.length);if(available.length&&!available.some(choice=>choice.minutes===correctionClockMinutes))correctionClockMinutes=available.at(-1).minutes;
      d.dataset.targetCorrectionNeeded=String(!noCorrection&&result.kind!=='onvolledig');const example={track:selected.track,delta:sign,nominalA,white,geometry:g,requiredDirection:selected.direction};renderCorrectionAimNav(example);correctionAimNav.hidden=!chosen||noCorrection||result.kind==='onvolledig';for(const button of correctionAimNav.querySelectorAll('[data-clock-minutes]'))button.disabled=!correctionAimReachable(example,Number(button.dataset.clockMinutes),sign);
      if(show){const parts=new Map(source.journey.map(part=>[part.key,part]));for(const key of ['neus','romp','kruis','been'])if(source[key+'Part'])parts.set(key,source[key+'Part']);for(const part of parts.values())el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,...parallelAttrs(source.track,part.key),'stroke-width':part.key===selected.key?2:1,opacity:part.key===selected.key?1:.55,'data-target-reference':part.key,'data-target-track':source.track,...(['romp','kruis','been'].includes(part.key)?{['data-matching-'+part.key]:source.track}:{})});el('line',{x1:selected.part.from.x,y1:selected.part.from.y,x2:selected.part.to.x,y2:selected.part.to.y,...parallelAttrs(source.track,selected.key),'stroke-dasharray':'','stroke-width':2*r,opacity:.2,'data-target-contact-width':'true'});for(const other of result.options)if(other!==selected){const alternative=new Map(other.source.journey.map(part=>[part.key,part]));for(const key of ['neus','romp','kruis','been'])if(other.source[key+'Part'])alternative.set(key,other.source[key+'Part']);for(const part of alternative.values())el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,...parallelAttrs(other.track,part.key),'stroke-width':.8,opacity:.7,'data-target-alternative':other.track,'data-target-alternative-part':part.key});}const q=[.25,.75,.5].map(t=>lerp(selected.part.from,selected.part.to,t)).sort((a,b)=>Math.min(Math.hypot(b.x-red.x,b.y-red.y),Math.hypot(b.x-white.x,b.y-white.y))-Math.min(Math.hypot(a.x-red.x,a.y-red.y),Math.hypot(a.x-white.x,a.y-white.y)))[0];el('text',{x:q.x+2,y:q.y-3,'font-size':6,'data-target-label':source.track},names[selected.key]);}
      const parallelA=SpoorGeometry.point({band:'west',value:nominalA},g),parallelT=(g.inset-white.x)/(parallelA.x-white.x),parallel=lerp(white,parallelA,parallelT);if(chosen&&show&&parallel.y>=g.inset&&parallel.y<=g.heightCm-g.inset){const parallelSource={...source,neusPart:{...nose,from:white,to:parallel}},neusZones=correctionNoseZones(parallelSource);if(neusZones)drawCorrectionNoseZones(parallelSource,neusZones);}if(parallel.y>=g.inset&&parallel.y<=g.heightCm-g.inset){el('line',{x1:white.x,y1:white.y,x2:parallel.x,y2:parallel.y,...parallelAttrs(source.track,'neus'),'stroke-width':1,'data-target-neus':source.track});el('line',{x1:parallel.x,y1:parallel.y,x2:parallelA.x,y2:parallelA.y,...parallelAttrs(source.track,'neus'),'stroke-width':.45,'data-neus-extension':source.track});}
      const direction=selected.direction||correctionDirection(example),correctedA=nominalA+direction*correctionClockMinutes/6;
      if(chosen&&!noCorrection&&result.kind!=='onvolledig'&&Number.isFinite(correctedA)){const aim=SpoorGeometry.point({band:'west',value:correctedA},g),westT=(g.inset-white.x)/(aim.x-white.x),northT=(g.inset-white.y)/(aim.y-white.y),southT=(g.heightCm-g.inset-white.y)/(aim.y-white.y),firstT=Math.min(westT,...[northT,southT].filter(value=>Number.isFinite(value)&&value>0)),firstBand=firstT===westT?'west':firstT===northT?'noord':'zuid',contact=lerp(white,aim,firstT);d.dataset.targetFirstBand=firstBand;el('line',{x1:white.x,y1:white.y,x2:contact.x,y2:contact.y,...parallelAttrs(source.track,'neus'),'stroke-width':3,'data-correction-neus':'true','data-corrected-a':correctedA,'data-original-a':nominalA,'data-indicative':'true','data-clock-name':correctionClockName(nominalA,direction,correctionClockMinutes),'data-clock-minutes':correctionClockMinutes,'data-first-band':firstBand});$('lklDiamondCaption').textContent=targetTrackName(selected.track)+' · corr '+(direction>0?'+':'−')+' '+clockChoices.find(choice=>choice.minutes===correctionClockMinutes).label;$('lklDiamondCaption').hidden=false;
        const label=$('lklDiamondCaption').textContent+' · proefrichting';correctionFeedback(firstBand==='west'?label:'Deze correctie bereikt West niet als eerste');
        el('circle',{cx:contact.x,cy:contact.y,r:.8,fill:'white',stroke:parallelAttrs(source.track,'neus').stroke,'stroke-width':.4,'data-correction-contact':'true'});
        if(firstBand==='west'){el('line',{x1:contact.x,y1:contact.y,x2:aim.x,y2:aim.y,...parallelAttrs(source.track,'neus'),'stroke-width':.55,'data-correction-extension':'true','data-extension-line':'neus','data-extension-track':source.track});el('circle',{cx:aim.x,cy:aim.y,r:1.25,fill:'white',stroke:parallelAttrs(source.track,'neus').stroke,'stroke-width':.55,'data-correction-stip':'true','data-stip-value':correctedA});}
        if(firstBand==='west')el('text',{x:contact.x+4,y:Math.max(8,Math.min(g.heightCm-8,contact.y-4)),'font-size':5.2,'paint-order':'stroke',stroke:'#155843','stroke-width':1.5,fill:'white','data-correction-label':'true'},'corr '+(direction>0?'+':'−')+' '+clockChoices.find(choice=>choice.minutes===correctionClockMinutes).label);
      }
      const noseKind=white.x<g.widthCm*.5*.65?'kort':white.x>g.widthCm*.5*1.35?'lang':'midden';
      correctionRuleText.textContent='Bij '+targetTrackName(selected.track)+' is de Neus vanaf Wit '+noseKind+'. De dunne lijn is de ongecorrigeerde parallel; de dikke lijn toont je gekozen proefrichting. Dezelfde verschuiving van het richtpunt draait een korte Neus sterker dan een lange. Daarom is Kruins startregel: kort klein beginnen, midden ongeveer een kwart, lang ongeveer een half. Tien is een tussenstap om te testen, geen gemeten beste correctie. De kloktaal geldt hier voor '+activeCourse+' en zijn beschikbare parallellen. Dezelfde hoeveelheid is niet voor al die sporen of tafels bewezen. Rood tussen twee gemeten lijnen onderbouwt de keuze van referenties; het bewijst geen rechte interpolatie van de uitkomst. Toets de gekozen richting én hoeveelheid aan de contactzone, met de breedte van Wit en Rood. Effect, afstoot en tafel kunnen de uitkomst veranderen.';
      if(!chosen)correctionFeedback('Kies eerst een spoor; daarna verschijnt de gekozen correctieneus.');
      if(noCorrection)correctionFeedback(targetTrackName(selected.track)+' · doel past · geen correctie');
      if(result.kind==='onvolledig')correctionFeedback('Referentie beschikbaar; geen onderbouwde correctiekeuze.');
      if(noCorrection){$('lklDiamondCaption').textContent=targetTrackName(selected.track)+' · doel past';$('lklDiamondCaption').hidden=false;}$('lklExerciseTitle').textContent=!chosen?'Rood tussen twee sporen':(result.kind==='onvolledig'?'Dichtste referentie: ':'Rood bepaalt: ')+targetTrackName(selected.track);$('lklExerciseText').textContent='Rood ligt '+(result.kind==='past'?'binnen balbereik van ':result.kind==='correctie'?'tussen twee bekende doelsporen bij ':'buiten de bekende contactzones; dichtstbij ligt ')+names[selected.key]+' '+targetTrackName(selected.track)+'. Wit bepaalt de vertrekpositie. De Neus door Wit is parallel aan de opgeslagen Neus en draagt dezelfde spoorcode; de verdere lijnen blijven referenties uit de meetbasis. Ik vergelijk Romp, Kruis en Been.';
      $('lklApproach').textContent=result.kind==='correctie'?'Kies het spoor met corr + of het spoor met corr −. De tekens betekenen bijsturen naar een hogere of lagere stipwaarde op West. De grootte kies je in kloktaal.':noCorrection?'Wit ligt op het gemeten vertrek en Rood binnen balbereik. Vanuit deze meetbasis is geen extra richtcorrectie nodig.':result.kind==='onvolledig'?'Geen tweede spoor aan de andere kant van Rood beschikbaar. Er wordt geen correctierichting verzonnen.':'Het doelspoor past bij Rood. Vanaf een andere positie van Wit kan nog een vertrekcorrectie nodig zijn; die is indicatief.';
    }else{$('lklExerciseTitle').textContent='Nog geen bekend doelspoor bij Rood';$('lklExerciseText').textContent='Verplaats Rood of verfijn het raster. Er worden geen ontbrekende lijnen bijgetekend.';$('lklApproach').textContent='Rood bepaalt het doelspoor; Wit blijft onafhankelijk verplaatsbaar.';}
    $('lklLessonProgress').textContent='Rood bepaalt het doelspoor';$('lklCourseSimulationNote').textContent='De contactzone telt de breedte van Wit én Rood. Corr +/− is een indicatieve richtkeuze, geen voorspelde aankomst. Been stopt bij de opgeslagen uitloop.';
    if(correctionGridState().step<10){const missing=correctionTargetSources().filter(source=>source.track.startsWith('HALF')&&!source.rompPart).map(source=>targetTrackName(source.track));$('lklGeometryNotice').textContent='Halve sporen van '+correctionChoice.pattern+'. '+(missing.length?'Geen geldige Romp beschikbaar voor '+missing.join(', ')+'.':'');}
    if(!configured)$('lklGeometryNotice').textContent+=' Geen opgeslagen Neus voor voorbeeld '+fixture.track+'; Wit is niet naar een verzonnen spoor verplaatst.';
    if(d.dataset.targetUnreachable==='true')$('lklGeometryNotice').textContent+=' Vanaf Wit is de gekozen correctierichting naar West niet beschikbaar.';else if(d.dataset.targetFirstBand!=='west')$('lklGeometryNotice').textContent+=' Deze richting raakt '+(d.dataset.targetFirstBand==='noord'?'Noord':'Zuid')+' vóór West.';
    const proef=document.createElement('button');
    proef.type='button';proef.id='openKlos3B';proef.textContent='Klosproef · B1 en B2';
    const startKlos=mode=>window.openKlos3B({mode,sources:correctionTargetSources().filter(s=>!s.track.startsWith('HALF')||correctionGridState().step<10),reference:chosen&&selected?selected.source:configured,red,targets:result.options,kind:result.kind});
    proef.onclick=()=>startKlos('');
    correctionPatternNav.prepend(proef);
    if(['losbander','via-b2'].includes(initialKlos)){
      const mode=initialKlos;
      requestAnimationFrame(()=>{
       if(!initialKlos||!proef.isConnected||!d.open||lesson!==5)return;
       initialKlos=null;startKlos(mode);
      });
    }
    renderCorrectionGrid(white,red,g,r);
  }
  function renderKarkasLesson(){
    data=adapter.lesson1Data(courseTrack());quietStep();field();d.dataset.line='karkas';d.dataset.chapter='1';
    $('lklExerciseTitle').textContent='Karkas van '+data.track;
    $('lklLessonProgress').textContent='Voorbeeld '+(index+1)+' van '+karkasExamples.length+' · '+data.tableLabel;
    $('lklExerciseText').textContent=index===0?'Het Karkas bestaat binnen LKL uit de Neus en de Romp van hetzelfde spoor. Rood helpt de passende Romp herkennen; de bijbehorende Neus geeft de stootrichting. Kop en Nek verbinden deze twee lijnen.':'Bekijk het Karkas van '+data.track+'. Welke Romp past bij Rood, en welke Neus hoort erbij?';
    $('lklApproach').textContent='Neus en Romp van '+data.track+'.';$('lklCourseSimulationNote').textContent='';
    for(const part of [data.neusPart,data.rompPart].filter(Boolean)){el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:colors[part.key],'stroke-width':data.radiusCm*2,opacity:.18});courseSegment(part);drawKarkasDiamonds(part,data.geometry);}
    if(data.neusPart)numberedBall(data.neusPart.from,1,'white','lesson-ball');if(data.rompPart)numberedBall(lerp(data.rompPart.from,data.rompPart.to,.55),3,'#f34d4d','lesson-target');else $('lklGeometryNotice').textContent='De Romp van '+data.track+' ontbreekt op deze tafel.';
  }
  function renderNoseLesson(){
    data=adapter.lesson1Data(activeCourse);quietStep();field();const nose=data.neusPart,g=data.geometry,r=data.radiusCm,kind=['midden','kort','lang'][index];
    const zones=correctionNoseZones(data,kind),start=zones.start;drawCorrectionNoseZones(data,zones,kind);courseSegment({...nose,from:start});numberedBall(start,1,'white','lesson-ball');
    $('lklExerciseTitle').textContent=activeCourse+' · Neus '+kind;
    $('lklLessonProgress').textContent='Voorbeeld '+(index+1)+' van 3 · '+data.tableLabel;
    $('lklExerciseText').textContent=index===0?'Dezelfde Neusrichting van '+activeCourse+', met bal 1 op een andere afstand van de eerste band. Kort, midden en lang zijn indicatieve afstandszones. Midden heette eerder gewoon. De grenzen zijn geen gemeten correctiegrenzen.':kind==='kort'?'Bal 1 ligt dicht bij de eerste band: de korte Neus van '+activeCourse+'. Dit zijn indicatieve posities.':'Bal 1 ligt verder van de eerste band: de lange Neus van '+activeCourse+'. Dit zijn indicatieve posities.';
    $('lklApproach').replaceChildren(Object.assign(document.createElement('a'),{href:courseUrl(activeCourse,5),textContent:'Uitleg: Correctie'}));
    $('lklCourseSimulationNote').textContent='Alle drie posities liggen op de echte Neuslijn van '+activeCourse+'. De lengtevoorbeelden voorspellen geen gelijke aankomst. Bij een korte Neus let je ook op rollend bandcontact.';
    d.dataset.chapter='2';d.dataset.line='neuzen';d.dataset.noseLength=kind;
  }
  const comparisonPanel=document.createElement('section');comparisonPanel.id='courseComparison';comparisonPanel.hidden=true;$('lklExerciseText').after(comparisonPanel);
  style.textContent+='#courseComparison[hidden]{display:none!important}#courseComparison table{width:100%;border-collapse:collapse;font-size:.88em;margin:8px 0}#courseComparison th,#courseComparison td{padding:6px 4px;border-bottom:1px solid #bac9bd;text-align:left}#courseComparison [aria-current=true]{background:#e2eddd}#courseComparison a{display:inline-flex;align-items:center;min-height:44px;color:#176f4f}';
  function comparisonMetrics(row){const nose=row.journey.find(p=>p.key==='neus'),kop=row.journey.find(p=>p.key==='kop'),g=row.geometry;if(!nose||!kop)throw Error('VIJF: Neus of Kop ontbreekt in de vergelijkingsbasis.');const dx=nose.from.x-nose.to.x,dy=nose.from.y-nose.to.y,ox=kop.to.x-kop.from.x,oy=kop.from.y-kop.to.y;return {table:row.table,A:Number(row.route.kop.to.value),aCm:Number(row.route.kop.to.value)*g.widthCm/40,noseLength:Math.hypot(dx,dy),inAngle:Math.atan2(dy,dx)*180/Math.PI,outAngle:Math.atan2(oy,ox)*180/Math.PI,response:(oy/ox)/(dy/dx),slope:dy/dx,nose,kop,g};}
  function renderComparison(){
    const rows=adapter.comparisonData(),metrics=rows.map(comparisonMetrics);data=rows.find(row=>row.table===(adapter.tableTextSettings?.().courseTable||'klein'))||rows[0];const m=metrics.find(row=>row.table===data.table);quietStep();field();d.dataset.line='vergelijk-klein-groot';d.dataset.chapter='4';d.dataset.comparisonStep=String(index);d.dataset.comparisonA=String(m.A);comparisonPanel.replaceChildren();
    const f=value=>value.toFixed(1).replace('.',','),table=document.createElement('table'),caption=document.createElement('caption');caption.textContent='VIJF · Klein ingespeeld / Groot LKL';table.append(caption);const head=document.createElement('tr');for(const text of ['','Klein','Groot']){const th=document.createElement('th');th.textContent=text;th.scope='col';head.append(th);}table.append(head);
    const lines=index===0?[['Kop A · gemeten',r=>String(r.A)],['A op Noord vanaf West',r=>f(r.aCm)+' cm']]:[['Neus tot West',r=>f(r.noseLength)+' cm'],['Invalshoek bij West',r=>f(r.inAngle)+'°'],['Uitgaande hoek bij West',r=>f(r.outAngle)+'°']];
    for(const [label,value]of lines){const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=label;tr.append(th);for(const row of metrics){const td=document.createElement('td');td.textContent=value(row);td.setAttribute('aria-current',String(row.table===data.table));tr.append(td);}table.append(tr);}comparisonPanel.append(table);
    const detail=document.createElement('a');detail.href='doc/vergelijk-klein-groot.md';detail.target='_blank';detail.rel='noopener';detail.textContent='Onderbouwing en meetafspraken ↗';comparisonPanel.append(detail);
    for(const part of [m.nose,m.kop]){courseSegment(part);drawKarkasDiamonds(part,m.g);const a=SpoorGeometry.point(data.route[part.key].to,m.g);el('line',{x1:part.to.x,y1:part.to.y,x2:a.x,y2:a.y,stroke:colors[part.key],'stroke-width':.55,'data-comparison-extension':part.key,'data-extension-line':part.key});}numberedBall(m.nose.from,1,'white','lesson-ball');el('circle',{cx:m.kop.from.x,cy:m.kop.from.y,r:1,fill:'#fff','data-comparison-derived-r':'west'});
    $('lklExerciseTitle').textContent=['VIJF · Kop A: 19 en 15','Dezelfde 9,5 cm, een andere hoek','Fysiek aannemelijk · oorzaak nog te toetsen'][index];
    $('lklExerciseText').textContent=["Kruins actuele Kop A is 17 op Klein en 15 op Groot. Vanaf West is dat 48,9 en 53,3 cm op de noordelijke stiplijn. De eerdere Klein-waarde 19 is vervangen na Kruins nieuwe meting. Wissel Klein/Groot om de echte Neus en Kop te bekijken.","De stiplijn staat bij beide tafels 9,5 cm buiten de band. De balmaat blijft ook gelijk. Daardoor zijn de twee opstellingen geen zuivere vergroting. De standaard Neus is op Groot ongeveer 24 cm langer. De uitgaande hoek volgt uit Kruins gemeten Kop A.","17 en 15 zijn afzonderlijke metingen op Klein en Groot; het verschil vraagt geen automatische middeling. De langere aanloop kan snelheid, rollen/schuiven en de verhouding tussen zijspin en snelheid bij West veranderen. Ook band en laken spelen mee. De geometrie bepaalt niet welke oorzaak hier overheerst."][index];
    $('lklApproach').textContent=index===0?'A is het einde van de Kop op de stiplijn. Het raakpunt R is afgeleid; 19 en 15 zijn geen bandraakpunten.':index===1?'De hoeken staan ten opzichte van de loodlijn op West. Ze zijn berekend uit de getoonde lijnen.':'Bij opnieuw meten: noteer afstoot, effect en tempo en vergelijk meerdere stoten per tafel. Uit alleen de neuslengte volgt niet of de bal bij West nog schuift.';
    const [small,big]=metrics,modelA=40/big.g.widthCm*(big.kop.from.x+(big.kop.from.y+big.g.dotOffsetCm)/(small.response*big.slope));
    $('lklGeometryNotice').textContent=index===2?'Rekenproef, geen meting: met dezelfde relatieve bandreactie als op Klein komt Groot uit op Kop A ≈ '+f(modelA)+'. Dat verklaart 15 nog niet volledig.':'';
    $('lklLessonProgress').textContent='VIJF · '+(index+1)+' van 3';$('lklLessonSource').textContent='Metingen: Kruin · Klein ingespeeld 19 / Groot 15';$('lklCourseSimulationNote').textContent='De tafel toont meetlijnen. Lengtes en hoeken zijn geometrisch afgeleid; rollen, schuiven en spin worden hier niet gesimuleerd.';
  }

  function renderComparisonEight(){
    const rows=adapter.comparisonData('ACHT');data=rows.find(row=>row.table===(adapter.tableTextSettings?.().courseTable||'klein'))||rows[0];quietStep();field();d.dataset.line='vergelijk-acht';d.dataset.chapter='4';d.dataset.comparisonStep=String(index);d.dataset.comparisonV=String(data.route.romp.from.value);delete d.dataset.comparisonA;comparisonPanel.replaceChildren();
    const table=document.createElement('table'),caption=document.createElement('caption');caption.textContent='ACHT · Klein ingespeeld / Groot LKL';table.append(caption);const header=document.createElement('tr');for(const text of ['','Klein','Groot']){const th=document.createElement('th');th.scope='col';th.textContent=text;header.append(th);}table.append(header);
    for(const [label,side]of [['Romp V · Oost','from'],['Romp A · Zuid','to']]){const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=label;tr.append(th);for(const row of rows){const td=document.createElement('td');td.textContent=String(row.route.romp[side].value);td.setAttribute('aria-current',String(row.table===data.table));tr.append(td);}table.append(tr);}comparisonPanel.append(table);
    if(index===1){const note=document.createElement('p');note.dataset.comparisonSpecial='nieuw-laken';note.textContent='Speciaal geval · Klein nieuw laken: Romp V = 43 (Oost). De bijbehorende Romp A is nog een referentie; daarom tekenen we hier geen nieuwe meetlijn voor 43.';comparisonPanel.append(note);}
    if(index===2){const note=document.createElement('p');note.dataset.comparisonSourcePending='mister100';note.textContent='Mister 100 · de passage en paginaverwijzing volgen van Kruin. Daarna vergelijken we de uitspraak met 45/48 en het speciale geval nieuw laken.';comparisonPanel.append(note);}
    const link=document.createElement('a');link.href='doc/vergelijk-klein-groot.md';link.target='_blank';link.rel='noopener';link.textContent='ACHT · onderbouwing en bronnen ↗';comparisonPanel.append(link);
    const part=data.rompPart;if(part){courseSegment(part);for(const side of ['from','to']){const point=SpoorGeometry.point(data.route.romp[side],data.geometry),anchor=side==='from'?part.from:part.to;el('line',{x1:anchor.x,y1:anchor.y,x2:point.x,y2:point.y,stroke:colors.romp,'stroke-width':.55,'data-comparison-extension':'romp-'+side,'data-extension-line':'romp'});drawKarkasDiamonds(part,data.geometry,data.route.romp[side]);}numberedBall(part.from,1,'white','lesson-ball');el('circle',{cx:part.to.x,cy:part.to.y,r:1,fill:'white','data-comparison-derived-r':'zuid'});}else $('lklGeometryNotice').textContent='Voor deze tafel ontbreekt een geldige Romp; er wordt geen lijn geschat.';
    $('lklExerciseTitle').textContent=['ACHT · Romp V: 45 en 48','Nieuw laken · 43 als speciaal geval','Mister 100 · aanvulling volgt'][index];
    $('lklExerciseText').textContent=['Bij ACHT vergelijken we het vertrek van de Romp: V = 45 op Oost bij Klein ingespeeld en V = 48 bij Groot. De Romp komt volgens de meetbasis aan op Zuid bij 20 en 18. Wissel Klein/Groot om beide meetlijnen te bekijken.','Klein nieuw laken heeft een eigen meting: Romp V = 43. Die hoort bij dat laken en vervangt de standaardwaarde 45 van Klein ingespeeld niet. We houden dit als apart geval bij de vergelijking.','Dit onderdeel is voorbereid voor de uitleg uit Mister 100. De meetwaarden en de betekenis van V/A staan vast; de vergelijking met Ceulemans voegen we toe zodra de bedoelde passage beschikbaar is.'][index];
    $('lklApproach').replaceChildren(Object.assign(document.createElement('a'),{href:courseUrl(activeCourse,13),textContent:'Uitleg: lijnen · V, R en A'}));
    $('lklLessonProgress').textContent='ACHT · '+(index+1)+' van 3';$('lklLessonSource').textContent='Metingen: Kruin · Klein ingespeeld L62/M62 · Groot Raedthuys M62/O62';$('lklCourseSimulationNote').textContent='Je ziet alleen de bekende Romp. De aanloop over Neus, Kop en Nek wordt hier niet aangevuld of als botsingsmodel gesimuleerd.';
  }

  function renderPatternCourse(){
    data=adapter.lesson1Data(activeCourse);quietStep();field();d.dataset.chapter='1';d.dataset.line='patrooncursus';const key=['neus','romp','kruis'][index],modelHidden=window.ThreeBDrawingMode?.get(data.table)!=='model'&&window.ThreeBLineBasis.drawing(data.route,key).model,part=modelHidden?null:key==='neus'?data.neusPart:data[key+'Part'];$('lklLessonTitle').textContent='Cursus '+activeCourse+' · '+names[key];$('lklLessonProgress').textContent=activeCourse+' · '+(index+1)+' van 3';
    $('lklExerciseTitle').textContent=activeCourse+' · '+names[key];$('lklExerciseText').textContent=modelHidden?'Deze lijn vereist een modelaanname. Kies Toon rekenmodel om de constructie te bekijken.':key==='neus'?'Ik begin met de Neus van '+activeCourse+'. De vertrekpositie en het richtpunt horen bij dit patroon.':key==='romp'?'Bekijk de Romp van '+activeCourse+' en zijn eigen waarden.':'Ik bekijk het Kruis van '+activeCourse+', na de Romp. Het vertrek volgt uit de bandbal aan het einde van de Romp.';
    if(part){courseSegment(part,false,data.track);if(key==='romp'){drawKarkasDiamonds(part,data.geometry,data.route.romp.from);drawKarkasDiamonds(part,data.geometry,data.route.romp.to);}else drawKarkasDiamonds(part,data.geometry);numberedBall(part.from,1,'white','lesson-ball');}else $('lklGeometryNotice').textContent='Voor '+names[key]+' ontbreken voldoende geldige meetgegevens. Er wordt geen lijn geschat.';
    $('lklApproach').textContent='';$('lklCourseSimulationNote').textContent='In deze basisles volgen we alleen '+activeCourse+'. Ontbrekende tussenlijnen worden niet aangevuld.';
  }

  const viaTwoRecovery=document.createElement('a');viaTwoRecovery.href='doc/bochtjes.html?v=v208-r214#via-b2';viaTwoRecovery.target='_blank';viaTwoRecovery.rel='noopener';viaTwoRecovery.textContent='Uitleg · herstel na B2';if(showKruinTopics)viaTwo.append(viaTwoRecovery);
  function renderViaTwo(){
    quietStep();d.dataset.chapter='later';d.dataset.line='via-bal-2';$('lklLessonProgress').textContent='Introductie · de Sporen · '+data.tableLabel;$('lklExerciseTitle').textContent='Via bal 2 naar het gekozen patroon';$('lklExerciseText').textContent='Rood ligt op het gekozen patroon. Nu speel je bal 1 eerst tegen bal 2. Na dat contact moet bal 1 op de bijbehorende Neus vertrekken. VIJF is hier het eerste voorbeeld.'+(showKruinTopics?' Onderscheid de directe afslag na B2, het herstel en de latere aankomstrichting.':'');$('lklApproach').textContent='De tafel toont de gewenste Neus van VIJF na bal 2; het schema ernaast onderscheidt de aanloop en het vertrek.';$('lklCourseSimulationNote').textContent='De getekende Neus komt uit Kruins meetbasis. Het schema toont geen berekende botsing, herstelbocht of zekerheid over een klos.';field();const nose=data.journey.find(p=>p.key==='neus'),body=data.rompPart||data.journey.find(p=>p.key==='romp');
    if(body)courseSegment(body,true);if(nose){courseSegment(nose);drawKarkasDiamonds(nose,data.geometry);numberedBall(nose.from,1,'white','lesson-ball');}if(body)numberedBall(lerp(body.from,body.to,.55),3,'#f34d4d','lesson-target');
  }

  // Finite centre trajectories; a stationary Rood can be reached within r1+r3.
  const doubles=document.createElement('section');doubles.id='h1DoubleTracks';
  info.prepend(doubles);
  style.textContent+=`#lklLesson1[data-kz-active=true] .lkl-course-stage{grid-template-rows:minmax(0,1fr);gap:0}#lklLesson1[data-kz-active=true] #lklDiamondCaption{display:none}#lklLesson1 #kzResults{position:sticky;top:0;z-index:1;background:#faf8ef;padding-bottom:4px}#lklLesson1 #kzResults button{margin:0;min-height:44px}#lklLesson1 #h1DoubleTracks{margin:0}#lklLesson1[data-kz-active=true] .lkl-course-info{padding-top:0}`;
  function distanceToPart(p,b){const x=b.to.x-b.from.x,y=b.to.y-b.from.y,t=Math.max(0,Math.min(1,((p.x-b.from.x)*x+(p.y-b.from.y)*y)/(x*x+y*y)));return Math.hypot(p.x-b.from.x-t*x,p.y-b.from.y-t*y);}
  function doubleZone(a,b,r){
    const at=t=>lerp(a.from,a.to,t),dist=t=>distanceToPart(at(t),b);
    let lo=0,hi=1;for(let k=0;k<90;k++){const u=(2*lo+hi)/3,v=(lo+2*hi)/3;if(dist(u)<dist(v))hi=v;else lo=u;}
    const mid=(lo+hi)/2;if(dist(mid)>r+1e-8)return null;
    let l=0,h=mid;for(let k=0;k<60;k++){const t=(l+h)/2;if(dist(t)<=r)h=t;else l=t;}const start=dist(0)<=r?0:h;
    l=mid;h=1;for(let k=0;k<60;k++){const t=(l+h)/2;if(dist(t)<=r)l=t;else h=t;}const end=dist(1)<=r?1:l;
    const ax=a.to.x-a.from.x,ay=a.to.y-a.from.y,bx=b.to.x-b.from.x,by=b.to.y-b.from.y,det=ax*by-ay*bx,dx=b.from.x-a.from.x,dy=b.from.y-a.from.y;
    const t=(dx*by-dy*bx)/det,u=(dx*ay-dy*ax)/det;
    const nearA=at(mid),vx=b.to.x-b.from.x,vy=b.to.y-b.from.y,bt=Math.max(0,Math.min(1,((nearA.x-b.from.x)*vx+(nearA.y-b.from.y)*vy)/(vx*vx+vy*vy))),nearB=lerp(b.from,b.to,bt);
    return {nearA,nearB,from:at(start),to:at(end),length:(end-start)*Math.hypot(ax,ay),hit:Math.abs(det)>1e-9&&t>=0&&t<=1&&u>=0&&u<=1?at(t):null};
  }




  const correctionDraftKey='3b-course-correction-drafts-v1';let correctionDrafts={},correctionConfigOpen=false,lastCorrectionContext=null;
  try{const saved=JSON.parse(localStorage.getItem(correctionDraftKey));if(saved&&typeof saved==='object'&&!Array.isArray(saved))correctionDrafts=saved;}catch(_){}
  const correctionHome=document.createComment('lesson correction settings');info.prepend(correctionHome);
  const correctionSettings=document.createElement('section');correctionSettings.id='courseCorrectionSettings';correctionSettings.hidden=true;
  correctionSettings.innerHTML='<h3 id="courseCorrectionTitle"></h3><p>Invulling volgt. Hier kun je alvast afspraken en meetnotities bewaren. Concepten worden nog niet op de sporen toegepast.</p><label for="courseCorrectionDraft">Concept · correcties</label><textarea id="courseCorrectionDraft" rows="4" placeholder="Nog geen correctieregels ingevuld."></textarea><p id="courseCorrectionStatus" role="status"></p>';
  correctionHome.after(correctionSettings);
  const correctionContext=()=>lesson===4?'viaBal2':'losbander';
  const parallelSettings=window.ThreeBParallelDisplay?.controls('courseParallelSettings');if(parallelSettings){parallelSettings.hidden=true;correctionHome.after(parallelSettings);}
  const correctionParallelSettings=window.ThreeBParallelDisplay?.controls('correctionParallelSettings',{course:false});if(correctionParallelSettings)correctionSettings.append(correctionParallelSettings);
  function renderCorrectionSettings(){
    if(parallelSettings)parallelSettings.hidden=!canConfigureCourse()||lesson!==2||!parallelConfigOpen;
    if(lesson===2){correctionSettings.hidden=true;return;}
    const context=correctionContext();if(lastCorrectionContext!==context){correctionConfigOpen=false;lastCorrectionContext=context;}
    correctionHome.after(correctionSettings);correctionSettings.hidden=!canConfigureCourse()||lesson===3||!correctionConfigOpen;correctionSettings.dataset.context=context;
    $('courseCorrectionTitle').textContent='Correcties · '+(context==='viaBal2'?'via bal 2':'losbander');
    $('courseCorrectionDraft').value=typeof correctionDrafts[context]==='string'?correctionDrafts[context]:'';
    $('courseCorrectionStatus').textContent=$('courseCorrectionDraft').value?'Concept bewaard · nog niet toegepast.':'Invulling volgt · geen correctieregels ingevuld.';
  }
  $('courseCorrectionDraft').oninput=event=>{correctionDrafts[correctionContext()]=event.target.value;try{localStorage.setItem(correctionDraftKey,JSON.stringify(correctionDrafts));$('courseCorrectionStatus').textContent=event.target.value?'Concept bewaard · nog niet toegepast.':'Invulling volgt · geen correctieregels ingevuld.';}catch(_){$('courseCorrectionStatus').textContent='Kon dit concept niet bewaren.';}};
  style.textContent+=`#lklLesson1 #courseCorrectionSettings[hidden]{display:none}#lklLesson1 #courseCorrectionSettings{padding:8px 0;min-width:0}#lklLesson1 #courseCorrectionSettings h3{margin:6px 0;font-size:16px}#lklLesson1 #courseCorrectionDraft{display:block;box-sizing:border-box;width:100%;max-width:100%;min-height:100px;margin-top:6px;font:inherit}#lklLesson1 #courseCorrectionStatus{font-size:13px}`;
  const kzExplanation=document.createElement('details');kzExplanation.id='kzExplanation';kzExplanation.innerHTML='<summary>Meer uitleg</summary>';info.append(kzExplanation);kzExplanation.ontoggle=()=>{if(!kzExplanation.open)info.scrollTop=0;};
  const lineValuesHelp=document.createElement('a');lineValuesHelp.id='lklLineValuesHelp';lineValuesHelp.href=courseUrl(activeCourse,13);lineValuesHelp.target='_blank';lineValuesHelp.rel='noopener';lineValuesHelp.textContent='Stipwaarden: begin en eind van een lijn ↗';lineValuesHelp.style.cssText='display:inline-flex;align-items:center;min-height:44px;color:#176f4f';kzExplanation.append(lineValuesHelp);
  const kzExplanationNodes=['lklFixedQuestions','lklExerciseTitle','lklExerciseText','lklApproach','lklAnimationStatus','lklGeometryNotice','lklCourseSimulationNote','lklLessonSource','lklCourseBasis'].map(id=>{const node=$(id),marker=document.createComment('course explanation');node.before(marker);return {node,marker};});
  style.textContent+=`#lklLesson1 #openCourseCardConfig{min-width:44px;min-height:44px;margin:0;padding:4px}#lklLesson1 #openCourseCardConfig[hidden],#lklLesson1 #kzExplanation[hidden]{display:none}#lklLesson1 #kzExplanation>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}#lklLesson1 #kzAlternativeConfig>summary{display:none}#lklLesson1 #kzAlternativeConfig[open]{padding:8px;border:1px solid #78988b;border-radius:6px}`;
  const kzCases=new Map();
  const kzPositions=new Map(),kzPresetIndices=new Map();let kzSelected=null,kzPointer=null,kzMultipleActive=false;
  function kzContact(part,center,D){
    if(!part)return null;
    const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
    const along=(center.x-part.from.x)*ux+(center.y-part.from.y)*uy,perp=(center.x-part.from.x)*uy-(center.y-part.from.y)*ux;
    if(Math.abs(perp)>D)return null;
    const travel=along-Math.sqrt(Math.max(0,D*D-perp*perp));
    return travel>=0&&travel<=length?{x:part.from.x+travel*ux,y:part.from.y+travel*uy}:null;
  }

  const kzAlternativeSettingKey='3b-kz-alternative-limit-v1';
  let kzAlternativeLimit=1,kzConfigOpen=false;
  try{const saved=localStorage.getItem(kzAlternativeSettingKey);if(saved==='all')kzAlternativeLimit=Infinity;else if(saved!==null&&Number.isInteger(+saved)&&+saved>=0&&+saved<=10)kzAlternativeLimit=+saved;}catch(_){}
  const kzTrackSets=new Map();
  function kzCase(){
    const table=adapter.tableTextSettings?.().courseTable||'klein',baseKey=crossTracks[index],key=table+':'+(adapter.tableTextSettings?.().measurementTable||'')+':'+index+':'+baseKey;
    if(kzCases.has(key))return kzCases.get(key);
    if(!kzTrackSets.has(table)){
      const tracks=[];for(const name of adapter.courseTrackKeys()){try{tracks.push(adapter.lesson1Data(name));}catch(_){}}
      kzTrackSets.set(table,tracks);
    }

    const definition=kzDefinitions[index],tracks=kzTrackSets.get(table);
    const base=tracks.find(t=>t.track===definition.miss),one=tracks.find(t=>t.track===definition.romp),two=tracks.find(t=>t.track===definition.kruis);
    const incoming=base?.rompPart,cross=base?.kruisPart,D=2*(base?.radiusCm||0);
    const projection=(p,part)=>{const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y;return ((p.x-part.from.x)*dx+(p.y-part.from.y)*dy)/(dx*dx+dy*dy);};
    const joined=t=>t.rompPart&&t.kruisPart&&Math.hypot(t.rompPart.to.x-t.kruisPart.from.x,t.rompPart.to.y-t.kruisPart.from.y)<1e-4;
    const center=one?.rompPart&&two?.kruisPart?doubleZone(one.rompPart,two.kruisPart,D)?.hit:null;
    let result=null;
    if(center&&incoming&&cross&&joined(base)&&joined(two)){
      const before=distanceToPart(center,incoming),after=distanceToPart(center,cross),t=projection(center,cross);
      const atY=part=>{const u=(center.y-part.from.y)/(part.to.y-part.from.y);return u>=0&&u<=1?part.from.x+u*(part.to.x-part.from.x):null;};
      const x1=atY(incoming),x2=atY(cross),between=x1!==null&&x2!==null&&center.x>Math.min(x1,x2)&&center.x<Math.max(x1,x2);
      const contact1=kzContact(one.rompPart,center,D),contact2=kzContact(two.kruisPart,center,D);
      if(contact1&&contact2&&projection(contact1,one.rompPart)>.35&&projection(center,incoming)>.35&&before>D+.25&&after>D+.25&&distanceToPart(center,two.rompPart)>D+.25&&between&&t>0&&t<1)
        result={center,before,after,t,contact1,contact2,base,one,two,D};
    }
    kzCases.set(key,result);return result;
  }

  function openKzMultiple(){
    window.ThreeBMeasurementTables?.select('groot-lkl');window.ThreeBTableText.update({courseTable:'groot'});
    index=0;kzSelected=null;kzTrackSets.delete('groot');kzCases.clear();data=readLessonData();kzCase();
    const g=data.geometry;kzPositions.set('groot',{x:g.widthCm*5/40,y:g.heightCm*(1-10/80)});kzPresetIndices.set('groot',index);kzMultipleActive=true;render();info.scrollTop=0;
  }
  function kzMove(point){
    if(lesson!==3||!data)return;
    const g=data.geometry,r=data.radiusCm;
    kzPositions.set(data.table,{x:Math.max(r,Math.min(g.widthCm-r,point.x)),y:Math.max(r,Math.min(g.heightCm-r,point.y))});
    renderDoubles();stepNavigation();
  }
  function renderDoubles(){
    stop();doubles.replaceChildren();field();const labels=[],table=data.table,g=data.geometry,r=data.radiusCm;
    if(kzPresetIndices.get(table)!==index||!kzPositions.has(table)){
      const example=kzCase();kzPositions.set(table,example?{...example.center}:{x:g.widthCm/2,y:g.heightCm*.75});kzPresetIndices.set(table,index);kzSelected=null;
    }
    const center=kzPositions.get(table),tracks=kzTrackSets.get(table)||[];
    const matches=window.ThreeBKzSolver.solutions(tracks,center,r);
    const selected=matches.find(m=>kzSelected?.table===table&&m.track===kzSelected.track&&m.kind===kzSelected.kind)||matches[0];
    kzSelected=selected?{table,track:selected.track,kind:selected.kind}:null;
    if(selected)data=selected.trackData;
    const alternatives=matches.filter(item=>item!==selected),showAlternatives=kzAlternativeLimit>0&&alternatives.length<=kzAlternativeLimit;
    const name=key=>key.replace('-','−');
    const presets=document.createElement('nav');presets.id='kzExamples';presets.setAttribute('aria-label','Startposities');presets.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
    for(const [i,definition]of kzDefinitions.entries()){
      const button=document.createElement('button');button.type='button';button.style.cssText='min-width:0;font-size:13px;padding:6px';button.textContent=name(definition.romp)+' × '+definition.kruis;button.dataset.kzExample='case-'+i;
      button.onclick=()=>{index=i;kzMultipleActive=false;kzPresetIndices.delete(table);kzSelected=null;render();info.scrollTop=0;};presets.append(button);
    }
    const multiple=document.createElement('button');multiple.type='button';multiple.dataset.kzExample='meerdere';multiple.textContent='Meerdere sporen · Groot';multiple.setAttribute('aria-pressed',String(kzMultipleActive&&table==='groot'));multiple.onclick=openKzMultiple;if(['VIJF','ZEVEN'].includes(activeCourse))presets.append(multiple);
    doubles.append(presets);
    const movement=document.createElement('nav');movement.id='kzMoveB3';movement.setAttribute('aria-label','Rood verplaatsen');movement.style.cssText='display:flex;gap:6px;margin:10px 0';
    for(const [text,dx,dy,direction]of [['←',-1,0,'links'],['↑',0,-1,'boven'],['↓',0,1,'beneden'],['→',1,0,'rechts']]){
      const button=document.createElement('button');button.type='button';button.textContent=text;button.setAttribute('aria-label','Rood naar '+direction);button.dataset.kzNudge=direction;button.onclick=()=>{const p=kzPositions.get(table);kzMove({x:p.x+dx,y:p.y+dy});svg.focus({preventScroll:true});};movement.append(button);
    }
    doubles.append(movement);
    const results=document.createElement('section');results.id='kzResults';results.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px';
    for(const [kind,title]of [['romp','Romp'],['kruis','Kruis']]){
      const items=matches.filter(m=>m.kind===kind),group=document.createElement('section'),heading=document.createElement('strong');group.style.minWidth='0';heading.textContent=title+' ('+items.length+')';group.append(heading);
      const list=document.createElement('div');list.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px';list.dataset.kzMatches=kind;
      for(const item of items){
        const button=document.createElement('button');button.type='button';button.textContent=name(item.track);button.dataset.kzMatch=kind+':'+item.track;button.setAttribute('aria-pressed',String(item===selected));button.style.cssText='font-size:14px;padding:6px 10px';const swatch=document.createElementNS(ns,'svg');swatch.setAttribute('viewBox','0 0 36 8');swatch.setAttribute('aria-hidden','true');swatch.style.cssText='display:block;width:36px;height:8px;max-width:100%';const sample=document.createElementNS(ns,'line');for(const [key,value]of Object.entries({...parallelAttrs(item.track,item.kind),x1:0,y1:4,x2:36,y2:4,'stroke-width':2}))sample.setAttribute(key,value);swatch.append(sample);button.append(swatch);
        if(item===selected){button.style.background=kind==='romp'?'#ffdc62':'#ed88b6';button.style.color='#173b30';}
        button.onclick=()=>{kzSelected={table,track:item.track,kind};render();};list.append(button);
      }
      if(!items.length){const empty=document.createElement('span');empty.textContent='Geen passende lijn op deze plek.';list.append(empty);}
      group.append(list);results.append(group);
    }
    doubles.prepend(results);
    if(matches.length>2||kzMultipleActive&&table==='groot'){const note=document.createElement('p');note.id='kzMultipleExplanation';const x=Math.round(center.x/g.widthCm*400)/10,y=Math.round((1-center.y/g.heightCm)*800)/10;note.textContent='Uitweiding · Rood ('+x+';'+y+'): '+matches.length+' kandidaatsporen. Vergelijk ze met de knoppen: Neus en vervolg van elk spoor horen bij elkaar. Kijk ook of Wit bij die Neus past.';results.before(note);}

    const config=document.createElement('details');config.id='kzAlternativeConfig';config.dataset.kruinOnly='true';config.hidden=!canConfigureCourse();config.open=kzConfigOpen;
    const summary=document.createElement('summary');summary.textContent='⚙ Config · alternatieve paden';summary.style.cssText='cursor:pointer;padding:8px 0';config.append(summary);
    const setting=document.createElement('label');setting.textContent='Toon dunne, klikbare lijnen bij ';setting.style.cssText='display:block;margin:6px 0';
    const limit=document.createElement('select');limit.id='kzAlternativeLimit';limit.setAttribute('aria-label','Aantal alternatieve paden');limit.style.cssText='max-width:100%;min-height:44px;font:inherit';
    for(const [value,text]of [['0','Uit'],...Array.from({length:10},(_,i)=>[String(i+1),'maximaal '+(i+1)+(i?' alternatieven':' alternatief')]),['all','alle aantallen']])limit.add(new Option(text,value));
    limit.value=Number.isFinite(kzAlternativeLimit)?String(kzAlternativeLimit):'all';setting.append(limit);config.append(setting);
    const note=document.createElement('p');note.textContent='Boven dit aantal blijven de alternatieve lijnen verborgen. De spoorknoppen blijven beschikbaar.';config.append(note);
    config.ontoggle=()=>{kzConfigOpen=config.open;};
    limit.onchange=()=>{kzAlternativeLimit=limit.value==='all'?Infinity:Number(limit.value);kzConfigOpen=true;try{localStorage.setItem(kzAlternativeSettingKey,limit.value);}catch(_){}render();};
    config.append(correctionSettings);correctionSettings.hidden=false;results.after(config);
    if(kzAlternativeLimit>0&&!showAlternatives){const alert=document.createElement('p');alert.dataset.kzAlternativesAlert='true';alert.setAttribute('role','status');alert.style.cssText='padding:8px;border:2px solid #b86e00;border-radius:6px;font-weight:bold';alert.textContent=alternatives.length+' alternatieve paden. Kies een spoor via de knoppen.'+(canConfigureCourse()?' Ingesteld maximum voor dunne lijnen: '+kzAlternativeLimit+'.':'');results.after(alert);}

    const label=(p,text,color)=>{const n=el('text',{x:p.x+4,y:p.y-3,'font-size':6,style:'fill:'+color},text);labels.push(n);return n;};
    const line=(part,color,text,dashed=false)=>{
      const code=parallelAttrs(selected.track,part.key);color=code.stroke;
      el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:color,'stroke-width':2*r,'stroke-linecap':'round',opacity:.38,'data-kz-ballwidth':text});
      el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,...code,'stroke-width':1.2,...(dashed?{opacity:.7}:{}),'data-kz-line':text});
      const dx=part.to.x-part.from.x,dy=part.to.y-part.from.y,len=Math.hypot(dx,dy);if(len<1e-9)return label(part.from,text,color);const tip=lerp(part.from,part.to,.65),ux=dx/len,uy=dy/len,head=Math.min(4,len*.45),half=head*.45;
      el('polygon',{points:tip.x+','+tip.y+' '+(tip.x-head*ux-half*uy)+','+(tip.y-head*uy+half*ux)+' '+(tip.x-head*ux+half*uy)+','+(tip.y-head*uy-half*ux),fill:color});
      return label(lerp(part.from,part.to,.4),text,color);
    };
    const selectedNose=selected?.trackData.neusPart||selected?.trackData.journey?.find(part=>part.key==='neus');
    if(selectedNose)line(selectedNose,'#82dcd4','Neus '+name(selected.track));
    // Display all alternatives only when their count fits the configured limit.
    for(const alternative of (showAlternatives?alternatives:[])){
      const {track,kind,part,contact,trackData}=alternative;
      const group=el('g',{'data-kz-alternative':kind+':'+track,role:'button',tabindex:'0','aria-label':'Kies '+(kind==='romp'?'Romp ':'Kruis ')+name(track),style:'cursor:pointer'});
      const choose=event=>{event.preventDefault();event.stopPropagation();kzSelected={table,track,kind};render();};
      group.onpointerdown=event=>event.stopPropagation();group.onclick=choose;group.onkeydown=event=>{if(event.key==='Enter'||event.key===' ')choose(event);};
      const color=kind==='romp'?'#ffdc62':'#ed88b6';
      const parts=kind==='kruis'?[trackData.rompPart,{...part,to:contact}]:[{...part,to:contact}];
      for(const [i,p]of parts.entries()){
        const attrs={x1:p.from.x,y1:p.from.y,x2:p.to.x,y2:p.to.y};
        const hit=el('line',{...attrs,stroke:'transparent','stroke-width':6,'pointer-events':'stroke'});group.append(hit);
        const guide=el('line',{...attrs,...parallelAttrs(track,p.key),'stroke-width':.55,'pointer-events':'none'});group.append(guide);
      }
      const caption=label(lerp(part.from,contact,.5),'Alternatief: '+(kind==='romp'?'Romp ':'Kruis ')+name(track),color);group.append(caption);
    }
    let b1=null,b1Label=null,points=null;
    if(selected){
      const {track,kind,contact,part,trackData}=selected;
      if(kind==='romp'){
        line({...part,to:contact},'#ffdc62','Romp '+name(track));points=[part.from,contact];
      }else{
        line(trackData.rompPart,'#e3e9db','Aanloop '+name(track),true);
        const caption=line({...part,to:contact},'#ed88b6','Kruis '+name(track));if(Math.hypot(contact.x-part.from.x,contact.y-part.from.y)<6*r)caption.setAttribute('y',Number(caption.getAttribute('y'))+10);
        points=[trackData.rompPart.from,trackData.rompPart.to,contact];
      }
      b1=el('circle',{cx:contact.x,cy:contact.y,r:trackData.radiusCm,fill:'white',stroke:'#222','stroke-width':.4,'data-kz-b1':'true'});
      b1Label=label(contact,'B1','#fff');
      const play=document.createElement('button');play.type='button';play.id='kzFollowB1';play.textContent='Volg '+(kind==='romp'?'Romp ':'Kruis ')+name(track);results.after(play);
      play.onclick=()=>{
        stop();svg.dataset.kzDemo='running';const begin=performance.now(),lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y)),length=lengths.reduce((a,b)=>a+b,0);
        const at=p=>{b1.setAttribute('cx',p.x);b1.setAttribute('cy',p.y);b1Label.setAttribute('x',p.x+4);b1Label.setAttribute('y',p.y-3);};at(points[0]);
        const tick=now=>{const fraction=Math.min(1,(now-begin)/2400);let travel=fraction*length,i=0;while(i<lengths.length-1&&travel>lengths[i]){travel-=lengths[i];i++;}at(lerp(points[i],points[i+1],lengths[i]?travel/lengths[i]:1));if(fraction<1)frame=requestAnimationFrame(tick);else{frame=0;svg.dataset.kzDemo='contact';}};frame=requestAnimationFrame(tick);
      };
    }
    const ball=el('circle',{cx:center.x,cy:center.y,r,fill:'#f34d4d',stroke:'#222','stroke-width':.4,'data-kz-b3':'true',style:'cursor:grab'});
    ball.setAttribute('aria-label','Rood, verplaats op tafel');label(center,'Rood','#fff');
    svg.dataset.kzSolutionKind=selected?.kind||'none';svg.dataset.kzSolutionTrack=selected?.track||'';svg.dataset.kzMatchCount=String(matches.length);
    svg.style.touchAction='none';svg.style.cursor='crosshair';svg.setAttribute('tabindex','0');svg.setAttribute('aria-label','Verplaats Rood op de biljarttafel; het systeem toont passende Rompen en Kruisen');
    const local=event=>new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.onpointerdown=event=>{if(lesson!==3||event.button!==0)return;const p=local(event);if(p.x<0||p.x>g.widthCm||p.y<0||p.y>g.heightCm)return;event.preventDefault();kzPointer=event.pointerId;svg.setPointerCapture(event.pointerId);svg.focus({preventScroll:true});kzMove(p);};
    svg.onpointermove=event=>{if(lesson!==3||kzPointer!==event.pointerId)return;event.preventDefault();kzMove(local(event));};
    svg.onpointerup=svg.onpointercancel=event=>{if(kzPointer===event.pointerId){kzPointer=null;if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);}};
    svg.onkeydown=event=>{if(lesson!==3)return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(d){event.preventDefault();const step=event.shiftKey?5:1;kzMove({x:center.x+d[0]*step,y:center.y+d[1]*step});}};
    requestAnimationFrame(()=>{const m=svg.getScreenCTM();if(m){const unit=Math.hypot(m.a,m.b);for(const n of labels)n.style.fontSize=(11/unit)+'px';}});
    $('lklDiamondCaption').hidden=true;if(kzPointer!==null)info.scrollTop=0;
  }
  function renderCross(){
    data=adapter.lesson1Data(courseTrack());quietStep();$('lklLessonTitle').textContent='H2 · '+activeCourse+' · Kruis-zones';d.dataset.line='kruis';
    $('lklLessonProgress').textContent='Rood bepaalt de keuze · '+data.tableLabel;
    $('lklExerciseTitle').textContent='Waar ligt Rood?';
    $('lklExerciseText').textContent='Sleep Rood: het systeem toont direct de passende Rompen en Kruisen.';
    $('lklApproach').textContent='Kies een gevonden lijn om de oplossing op tafel te zien.';
    $('lklCourseSimulationNote').textContent='De strook is één bal breed. Bij een Kruis-oplossing passeert de aanloop Rood vrij.';
    angleSketch.hidden=true;renderDoubles();
  }
  function renderBackwards(){
    data=adapter.lesson2Data(courseTrack());data.rompChoices=data.rompChoices.filter(choice=>choice.track==='VIJF');stop();const body=data.journey.find(p=>p.key==='romp'),nose=data.journey.find(p=>p.key==='neus'),g=data.geometry,extra=false,track='VIJF',view=extra?2:index;if(!body||!nose)throw Error('Neus of Romp is nog niet bepaald.');
    quietStep();d.dataset.line=extra?'zes-lange-neus':['ballen','romp','karkas','neus'][index];d.dataset.reverseStep=String(index);
    $('lklLessonProgress').textContent=`Stap ${index+1} van 4 · ${track} · terugredeneren · ${data.tableLabel||'Klein'}`;
    $('lklExerciseTitle').textContent=extra?'Extra voorbeeld · Rood op Romp ZES':['Eerst twee ballen','Welke Romp? VIJF past','Het Karkas van VIJF','De Neus: mijn stootrichting'][index];
    $('lklExerciseText').textContent=[
      'Ik zie bal 1 en Rood. Ik herken de Romp van VIJF bij Rood.',
      'De Romp van VIJF gaat door Rood. Ik volg deze lijn terug en zoek de bijbehorende Neus van VIJF.',
      'Ik herken het Karkas van VIJF en volg het terug naar de Neus. De eigen les Karkas bevat de uitleg en voorbeelden.',
      'Ik licht de Neus van VIJF uit als stootrichting: vanaf bal 1 naar 50 op de westelijke stiplijn. Balcontact met de band ligt vóór die stiplijn. Ik volg dezelfde gemeten VIJF; de Neus is niet uit alleen de Romp berekend.'
    ][index]+' Voor het gemak zijn bal 1 en Rood hier precies op hetzelfde Spoor VIJF geplaatst. Correcties als bal 1 niet helemaal bij dat Spoor past, komen later aan de orde.';
    if(extra){const length=Math.hypot(nose.to.x-nose.from.x,nose.to.y-nose.from.y);$('lklExerciseText').textContent='Rood ligt op de Romp van ZES. Bal 1 staat aan het begin van de volledige, lange Neus van ZES. Herken eerst de Romp bij Rood; volg daarna het Karkas terug naar de Neus van ZES.';$('lklCourseSimulationNote').textContent='ZES · volledige Neus '+length.toLocaleString('nl-NL',{maximumFractionDigits:1})+' cm, van balmiddelpunt tot de eerste bandpositie. Beide lijnen komen uit de opgeslagen meetbasis.';d.dataset.example='zes-lange-neus';}else delete d.dataset.example;
    if(index===1){const missing=data.rompChoices.filter(c=>!c.part).map(c=>c.track);if(missing.length){$('lklGeometryNotice').textContent='Voor '+data.tableLabel+' ontbreken Rompmeetwaarden van '+missing.join(', ')+'. Die lijn wordt niet getekend.';$('lklExerciseText').textContent='Ik vergelijk de beschikbare Rompen van '+data.rompChoices.filter(c=>c.part).map(c=>c.track).join(', ')+'. Van de getoonde Rompen past VIJF bij Rood: Rood ligt op VIJF. Voor het gemak liggen bal 1 en Rood precies op hetzelfde Spoor VIJF; correcties komen later.';}}
    $('lklApproach').textContent='Rood → Romp '+track+' → Karkas '+track+' → Neus '+track+'.';
    svg.replaceChildren();window.ThreeBUniformBalls.courseFrame(svg,g,data.table||'klein');el('rect',{x:0,y:0,width:g.widthCm,height:g.heightCm,fill:'#176548',stroke:'#f7df98','stroke-width':1.4});drawAllCourseDiamonds(g);$('lklDiamondCaption').hidden=index===0;
    if(index===1){for(const [i,{track,part}]of data.rompChoices.entries()){if(track==='VIJF'||!part)continue;const line=el('line',{'data-romp-choice':track,'data-source':'kruin',x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:['#d9c1a0','#37d3b2','#b3c7e9','#d9b0db','#dfcf8e'][i],'stroke-width':1.5,opacity:.85});const at=lerp(part.from,part.to,.3);el('text',{'data-romp-label':track,x:at.x+2,y:at.y-4,'font-size':6.5},track);}}
    if(view>=1){drawKarkasDiamonds(body,g);drawKarkasDiamonds(body,g,data.route.romp.to);courseSegment(body);if(index===1){const chosen=svg.querySelector('line[data-part=romp]');chosen.dataset.rompChoice='VIJF';chosen.dataset.source='kruin';chosen.dataset.selected='true';chosen.setAttribute('stroke','#ffdc62');const at=lerp(body.from,body.to,.3);el('text',{'data-romp-label':'VIJF',x:at.x+2,y:at.y-4,'font-size':7.5,style:'fill:#ffdc62'},'VIJF');}$('lklDiamondCaption').textContent=track+' · Romp · '+SpoorScreenFormat.format(data.route.romp.from.value)+' → '+SpoorScreenFormat.format(data.route.romp.to.value);}
    if(view>=2){courseSegment(nose);drawKarkasDiamonds(nose,g);}
    if(index===3){const target=SpoorGeometry.point(data.route.neus.to,g);el('line',{'data-part':'stootrichting',x1:nose.from.x,y1:nose.from.y,x2:target.x,y2:target.y,stroke:'#ffdc62','stroke-width':1.3,'stroke-dasharray':'3 2'});const q=lerp(nose.from,target,.45);el('text',{x:q.x+3,y:q.y-4,'font-size':7},'Neus · naar 50');}
    numberedBall(data.lessonTwoTarget||lerp(body.from,body.to,.55),3,'#f34d4d','lesson-target');numberedBall(nose.from,1,'white','lesson-ball');info.scrollTop=0;d.scrollTop=0;
  }

  let comparisonTrack=activeCourse;
  const measurementTracks=[activeCourse],southChecked=new Set(),southReviewSignatures=new Map();
  let measurementSource='own';
  function reviewSignature(track,table){const status=adapter.courseMeasurementStatus(track,table);return JSON.stringify([adapter.courseTableIdentity?.(),table,adapter.tableTextSettings?.().measurementTable,status.route]);}
  function readMeasurementData(track,table=adapter.tableTextSettings?.().courseTable||'klein'){return measurementSource==='kruin'?adapter.lesson1Data(track,table):(adapter.courseDraftData?.(track,table)||adapter.personalLessonData?.(track,table)||adapter.lesson1Data(track,table));}
  let kopMeasurementView='without';
  const kopMeasurementViews=document.createElement('nav');kopMeasurementViews.id='courseKopViews';kopMeasurementViews.hidden=true;kopMeasurementViews.setAttribute('aria-label','VIJF met en zonder Kop A');kopMeasurementViews.innerHTML='<button type="button" id="courseKopWithout">Zonder Kop A</button><button type="button" id="courseKopWith">Met gemeten Kop A</button>';progressRow.after(kopMeasurementViews);style.textContent+='#courseKopViews{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#courseKopViews[hidden]{display:none!important}#courseKopViews button{min-height:44px;padding:8px;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30}#courseKopViews [aria-pressed=true]{background:#173b30;color:white}';$('courseKopWithout').onclick=()=>{kopMeasurementView='without';render();};$('courseKopWith').onclick=()=>{kopMeasurementView='with';render();};
  const measurementCase=()=>({track:measurementTracks[Math.min(measurementTracks.length-1,Math.floor(index/4))],phase:index%4});
  const measurementPanel=document.createElement('section');measurementPanel.id='courseMeasurementTask';measurementPanel.hidden=true;measurementPanel.innerHTML='<p id="coursePatternScope"></p><p id="courseKopPrecision"><strong>LKL · meet Kop A precies.</strong> De Neus legt de bandbal op West vast, de Romp die op Oost. Kop A meet de aankomstrichting vlak vóór Noord, na het herstel vanaf West. Het lijnmodel gebruikt die waarde voor het tussenstuk. Een fout in A maakt de berekende Kop en Nek onbetrouwbaar, ook als Neus en Romp kloppen. Kruins waarde hoort bij zijn tafel en afstoot; het is geen meting van jouw spel.</p><button type="button" id="courseMeasureInput">Open meetinvoer</button><label id="courseSouthControl"><input type="checkbox" id="courseSouthChecked"> Aankomst aan tafel gecontroleerd</label><p id="courseMeasureStatus" role="status"></p><a id="courseKopExplanation" href="doc/kop-a.html?v=v208-r214" target="_blank" rel="noopener">Uitleg · waarom Kop A nodig is</a><p id="courseProfileMal" hidden>Snel meekijken is hiervoor onvoldoende nauwkeurig. De profielmal moet helpen bij het vastleggen van Kop A; zie <a href="doc/profielmal.html?v=v208-r214" target="_blank" rel="noopener">Werken met de profielmal · volgt nog</a>. Ook bij de verkorte vierbander is Kop A onmisbaar; die behandelen we later. Bandstoten: later.</p><button type="button" id="courseMeasureLater">Meten later · verder met de cursus</button><a id="courseNextPattern" hidden>Volgende cursus: ZES</a>';$('lklExerciseText').after(measurementPanel);
  const sourceSwitch=document.createElement('nav');sourceSwitch.id='courseMeasurementSource';sourceSwitch.setAttribute('aria-label','Meetspoor vergelijken');sourceSwitch.innerHTML='<button type="button" id="courseShowOwn">Eigen spoor</button><button type="button" id="courseShowKruin">Kruins voorbeeld</button>';measurementPanel.prepend(sourceSwitch);
  $('courseShowOwn').onclick=()=>{measurementSource='own';render();};$('courseShowKruin').onclick=()=>{measurementSource='kruin';render();};
  const saveDraft=document.createElement('button');saveDraft.id='courseSaveDraft';saveDraft.type='button';saveDraft.textContent=adapter.inputOwner?.()==='user'?'Download tussenstand (.json)':'Bewaar tussenstand';saveDraft.onclick=async()=>{saveDraft.disabled=true;try{await adapter.exportCourseTable();$('courseMeasureStatus').textContent='Reservekopie aangeboden. Bewaar het bestand; je meetstap blijft beschikbaar.';}catch(error){$('courseMeasureStatus').textContent=error.message;}finally{saveDraft.disabled=false;}};$('courseMeasureLater').before(saveDraft);const savingHelp=document.createElement('a');savingHelp.id='courseSavingHelp';savingHelp.href='doc/bewaren.html?v=v208-r214';savingHelp.target='_blank';savingHelp.rel='noopener';savingHelp.textContent='Bewaren: browser, online en JSON';savingHelp.hidden=adapter.inputOwner?.()==='kruin';if(window.ThreeBUserSpace?.id){const u=new URL(savingHelp.href);u.searchParams.set('ruimte',window.ThreeBUserSpace.id);savingHelp.href=u.href;}saveDraft.after(savingHelp);
  $('courseMeasureInput').onclick=()=>{stop();if(d.open)d.close();practiceActive=false;restoreCanvas();adapter.setCourseScope?.(false);if(adapter.inputOwner?.()==='user'&&!adapter.measurementSetup?.())adapter.saveMeasurementSetup?.(adapter.tableTextSettings?.().courseTable||'klein');adapter.prepareLklCourse(measurementCase().track);setBridge();window.openThreeBSpoorScreen?.({framework:true,line:['romp','kop','neus'][measurementCase().phase],recenter:true});};
  $('courseMeasureLater').onclick=()=>{remember('table');independent();};
  $('courseSouthChecked').onchange=()=>{const key=(adapter.tableTextSettings?.().courseTable||'klein')+':'+measurementCase().track;if($('courseSouthChecked').checked){southChecked.add(key);southReviewSignatures.set(key,reviewSignature(measurementCase().track,adapter.tableTextSettings?.().courseTable||'klein'));}else{southChecked.delete(key);southReviewSignatures.delete(key);}remember();};
  function renderMeasurementLesson(){const c=measurementCase(),showKop=c.phase!==1||kopMeasurementView==='with',table=adapter.tableTextSettings?.().courseTable||'klein',status=adapter.courseMeasurementStatus(c.track,table);data=readMeasurementData(c.track,table);quietStep();field();d.dataset.line='zelf-meten';d.dataset.measureTrack=c.track;d.dataset.measurePhase=String(c.phase);d.dataset.chapter='1';$('lklLessonSource').textContent=status.complete?'Jouw meetgegevens · '+c.track:'Kruins voorbeeld · jij meet '+c.track+' aan je eigen tafel';$('lklExerciseTitle').textContent=c.track+' · LKL · '+['Speel en noteer Romp','Kop A fysiek meten','Afstoot controleren','Aankomst controleren en bewaren'][c.phase];$('lklExerciseText').textContent=[
    (c.track===activeCourse&&activeCourse!=='VIER'?'Meet jouw LKL-patroon. Meten is weten. Je hebt Kruins aankomsten op Zuid gezien. Eigen betekent ook jouw afstoot, effect en tempo: je meet jouw resultaten op jouw tafel. ':'')+'Speel '+c.track+' tot hoogstens half Been. Noteer de gespeelde Romp: V en het kijkpunt A. Daarna meet je Kop A fysiek met pionnen of profielmal.',
    'Meet nu Kop A fysiek met pionnen of profielmal. Kop A is nodig. Tijdens de stoot kun je niet snel genoeg goed in de Kop-lijn kijken om Kop A precies vast te leggen. De bal raakt Noord bij R, niet bij Kop A op de stiplijn achter de band. Ook het meetsysteem mist zo een betrouwbare Kop A: alleen Neus en Romp bepalen die niet. Een schatting is geen meting. Voer A pas in als je die betrouwbaar hebt bepaald; dan berekent de app Kop V en R.',
    'Controleer de Neus van dezelfde gespeelde afstoot. Leg jouw Neus A vast; V en R worden berekend.'+(data.route.romp.to?.band==='west'?' West telt vanaf Zuid; 74 vanaf Noord is West 6.':''),
    'Controleer de aankomst aan de echte tafel. Daarna bewaar je dit spoor in jouw tafelbestand, vóór je verdergaat.'
  ][c.phase];$('lklApproach').textContent='Speel → Romp noteren → Kop A fysiek meten → dezelfde afstoot en aankomst controleren. Afgeleide waarden hoef je niet apart te meten.';$('lklLessonProgress').textContent=c.track+' · '+(c.phase+1)+' van 4';$('coursePatternScope').textContent='Jouw LKL-patroon · '+c.track+'. Je meet jouw afstoot en resultaten binnen dit patroon.';$('courseKopPrecision').hidden=true;$('courseMeasureInput').hidden=c.phase===3;$('courseMeasureInput').textContent='Meetinvoer · '+['Romp','Kop A','Neus'][c.phase];$('courseSouthControl').hidden=c.phase!==3;$('courseSouthChecked').checked=southChecked.has(table+':'+c.track);$('courseProfileMal').hidden=c.phase!==1;$('courseMeasureStatus').textContent=['neus','kop','romp'].map(key=>({neus:'Neus',kop:'Kop A',romp:'Romp V/A'}[key])+': '+(status.checks[key]?'ingevuld':'nog meten')).join(' · ');$('lklCourseSimulationNote').textContent=status.complete?'Eigen meetwaarden; het vervolg blijft berekend.':'Dit is Kruins voorbeeld. Jouw eigen metingen staan apart.';
    const isOwn=data.source==='own-draft'||data.source==='measurement-preview';
    $('lklLessonSource').textContent=isOwn?'Eigen spoor · '+c.track+(status.complete?'':' · in opbouw'):'Kruins voorbeeld · '+c.track;
    if(activeCourse==='VIJF'){
      $('lklExerciseText').textContent=['De Neuslijn ligt vast. Speel jouw '+c.track+' tot hoogstens half Been. Noteer Romp V en A.','Leg de aankomstrichting bij Noord fysiek vast. Verleng naar A op de stiplijn; R is het bandcontact. Nog onzeker? Bewaar de tussenstand.','Controleer Neus A van dezelfde afstoot.','Speel opnieuw. Controleer de aankomst op Zuid en bewaar je tafel.'][c.phase];
      $('lklApproach').textContent='';$('coursePatternScope').textContent='';
      $('courseKopExplanation').hidden=c.phase!==1;
      $('courseProfileMal').textContent='De precieze opstelling met pionnen of profielmal wordt nog beproefd.';
    }
    const hasOwn=isOwn||Boolean(adapter.courseDraftData?.(c.track,table));$('courseShowOwn').disabled=!hasOwn;
    for(const [id,value]of [['courseShowOwn','own'],['courseShowKruin','kruin']])$(id).setAttribute('aria-pressed',String(value==='own'?isOwn:!isOwn));
    const reviewKey=table+':'+c.track;if(southChecked.has(reviewKey)&&southReviewSignatures.get(reviewKey)!==reviewSignature(c.track,table)){southChecked.delete(reviewKey);southReviewSignatures.delete(reviewKey);}$('courseSouthChecked').checked=southChecked.has(reviewKey);
    kopMeasurementViews.hidden=c.phase!==1;if(c.phase===1){for(const [id,value]of [['courseKopWithout','without'],['courseKopWith','with']])$(id).setAttribute('aria-pressed',String(kopMeasurementView===value));$('courseKopWith').textContent=Number.isFinite(data.route.kop.to.value)?'Met Kop A '+SpoorScreenFormat.format(data.route.kop.to.value):'Kop A nog invullen';$('courseKopWith').disabled=!Number.isFinite(data.route.kop.to.value);const number=p=>SpoorScreenFormat.format(p.value);$('lklApproach').textContent=c.track+': Neus A '+number(data.route.neus.to)+'; Romp V '+number(data.route.romp.from)+' → A '+number(data.route.romp.to)+'. '+(showKop?'Kop A '+number(data.route.kop.to)+' legt in het rechte lijnmodel met de bekende bandbal op West de Kop-lijn vast. De aansluitende Nek loopt naar de bekende bandbal op Oost.':'Deze bekende lijnen blijven gelijk. Zonder Kop A blijft het tussenstuk via Noord onbekend.');$('lklCourseSimulationNote').textContent='Kop A is een zelfstandig meetanker. Zonder die waarde blijven Kop en Nek onbekend. De praktische meetopstelling wordt nog beproefd.';}
    for(const part of (data.measurementParts||data.journey).filter(p=>(showKop?['neus','kop','nek','romp']:['neus','romp']).includes(p.key))){const active=part.key===['neus','kop','romp','romp'][c.phase];el('line',{x1:part.from.x,y1:part.from.y,x2:part.to.x,y2:part.to.y,stroke:colors[part.key],'stroke-width':active?2.5:1,opacity:active?1:.45,'data-measurement-reference':status.complete?'user':'kruin','data-part':part.key,'data-measurement-line':part.key});}
    if(c.phase===1){for(const p of [data.neusPart?.to,data.rompPart?.from].filter(Boolean))el('circle',{cx:p.x,cy:p.y,r:data.radiusCm,fill:'#fffaf0',stroke:'#173b30','stroke-width':.4,'data-kop-known-ball':'true'});if(!showKop)el('text',{x:data.geometry.widthCm/2,y:data.geometry.heightCm*.2,'text-anchor':'middle','font-size':5,fill:'#fffaf0','data-kop-missing':'true'},'Kop en Nek onbekend');}
    if(c.phase===1&&showKop){const part=data.journey.find(p=>p.key==='kop');if(part){const g=data.geometry,ref=data.route.kop.to,A=SpoorGeometry.point(ref,g),contact=wallPoint(part.to,part.band,g);el('line',{x1:part.to.x,y1:part.to.y,x2:A.x,y2:A.y,stroke:colors.kop,'stroke-width':.7,'stroke-dasharray':'2 1','data-kop-meet-extension':'true','data-extension-line':'kop'});el('circle',{cx:part.to.x,cy:part.to.y,r:data.radiusCm,fill:'#fffaf0',stroke:'#173b30','stroke-width':.4});for(const [label,p]of [['A',A],['R',contact]]){el('circle',{cx:p.x,cy:p.y,r:.9,fill:label==='A'?'#ffdc68':'#ec8ca5','data-kop-meet-point':label});el('text',{x:p.x+(label==='A'?3:-3),y:p.y+(label==='A'?-2:7),'text-anchor':label==='A'?'start':'end','font-size':5.5,fill:'#fffaf0',stroke:'#176548','stroke-width':.5,'paint-order':'stroke'},label==='A'?'Kop A '+SpoorScreenFormat.format(ref.value):'R');}}}
    if(c.phase===3&&data.rompPart)drawContactLesson(data,data.rompPart,null);
    $('courseSouthChecked').disabled=!status.complete;
    for(const track of c.phase===3?[]:measurementTracks){const own=adapter.courseDraftData?.(track,table)||adapter.personalLessonData?.(track,table);if(!own?.rompPart||own.route.romp.to?.band!=='zuid')continue;el('circle',{cx:own.rompPart.to.x,cy:own.rompPart.to.y,r:own.radiusCm,fill:track===c.track?'#ffdc68':'#c0d5c9',stroke:'#173b30','stroke-width':.4,'data-personal-south-ball':track});}
    $('courseMeasureLater').textContent='Pauze · later hervatten';$('courseNextPattern').hidden=activeCourse!=='VIJF'||index!==measurementTracks.length*4-1;$('courseNextPattern').href=courseUrl('ZES',12);info.scrollTop=0;remember();}
  style.textContent+=`#lklLesson1.meetbeeld-lesson .lkl-course-info>:not(#courseMeetbeeld),#lklLesson1.meetbeeld-lesson .course-progress-row,#lklLesson1.meetbeeld-lesson #lklDiamondCaption{display:none!important}#lklLesson1.meetbeeld-lesson .lkl-course-stage{grid-template-rows:minmax(0,1fr)}#lklLesson1.meetbeeld-lesson .lkl-course-info{padding:0;border:0}@media(max-width:700px) and (min-height:501px){#lklLesson1.meetbeeld-lesson .lkl-lesson-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(180px,1fr) auto;gap:6px}#lklLesson1.meetbeeld-lesson .lkl-course-info{max-height:40dvh}}`;
  const meetbeeldHost=document.createElement('section');meetbeeldHost.id='courseMeetbeeld';$('lklExerciseText').after(meetbeeldHost);const meetbeeld=window.ThreeBMeetbeeld.mount({svg,host:meetbeeldHost});
  meetbeeldHost.querySelector('details p').textContent='De Neus is de vaste referentielijn. De lijngegevens vermelden de herkomst. Met Mijn metingen, Toon rekenmodel en Toon Kruins lijnen kies je wat je op tafel ziet.';
  function renderMeetbeeld(){const table=adapter.tableTextSettings?.().courseTable||'klein',ref=adapter.lesson1Data(comparisonTrack,table),own=adapter.courseDraftData?.(comparisonTrack,table);data=own||ref;quietStep();d.dataset.line='metingen-berekening';d.dataset.track=comparisonTrack;$('lklExerciseTitle').textContent='Hetzelfde spoor, twee weergaven';$('lklExerciseText').textContent='Schakel de berekening aan en uit. Je spoor en meetwaarden blijven gelijk.';$('lklLessonSource').textContent=(own?'Eigen metingen':'Kruins voorbeeld')+' · '+comparisonTrack;meetbeeld.show(ref,own);}
  function render(){restoreCardSettings();d.classList.toggle('meetbeeld-lesson',lesson===15);if(lesson!==15)meetbeeld.hide();document.getElementById('southParallelOverview')?.remove();document.getElementById('openArrivalInventory')?.remove();measurementPanel.hidden=lesson!==14;kopMeasurementViews.hidden=lesson!==14;if(lesson!==2)parallelStages.hidden=true;if(lesson!==5)correctionDrag=null;if(lesson!==3){kzPointer=null;svg.style.touchAction='';svg.style.cursor='';svg.removeAttribute('tabindex');svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onkeydown=null;}renderCorrectionSettings();renderCorrectionSetup();comparisonPanel.hidden=lesson!==10&&lesson!==11;lineLearningPanel.hidden=lesson!==6&&lesson!==13;lineLearningPanel.replaceChildren();southTrackNav.hidden=lesson!==6||activeCourse==='VIJF';correctionReveal.hidden=lesson!==5;kzExplanation.hidden=lesson!==3;for(const {node,marker}of kzExplanationNodes){if(lesson===3)kzExplanation.append(node);else marker.after(node);}d.dataset.kzActive=String(lesson===3);doubles.hidden=lesson!==3;targetControls.hidden=lesson!==5;targetDock.hidden=lesson!==5;correctionRule.hidden=lesson!==5;correctionPatternNav.hidden=lesson!==5&&lesson!==9;correctionAimNav.hidden=lesson!==5||correctionCase().kind==='bibu';bibuLineNav.hidden=lesson!==9;parallelNames.hidden=lesson!==2;viaTwo.hidden=lesson!==4;d.dataset.chapter=String(chapterOf(lesson));angleSketch.hidden=lesson!==3;$('lklCourseSimulationNote').textContent=lesson===6?'Je ziet dezelfde speelbal op vijf mogelijke aankomstplekken: vijf afzonderlijke afstoten.':lesson===3?'Je bekijkt de Romp, het Kruis en de uitloop over het Been van één afstoot.':'Dit is een weergave van het actieve Spoor, geen voorspelling van snelheid. Rood staat alvast op de Romp; bal 2 en de volledige carambole komen later.';$('previousLklLesson').textContent=lesson===0?'← Waaier en stipwaarden':'← Vorige les';$('previousLklExercise').textContent=lesson===0&&index===0?'← Introductie':'← Vorige stap';document.getElementById('openParallelExamples')?.toggleAttribute('hidden',lesson!==2||index>=parallelTracks.length);d.dataset.track=data.track;d.dataset.coursePattern=activeCourse;d.dataset.table=data.table||'klein';if(lesson!==3){delete d.dataset.caseIndex;delete d.dataset.onTrack;delete d.dataset.checked;}if(lesson!==2)delete d.dataset.view;parallelViews.hidden=lesson!==2;checkExercise.hidden=true;delete d.dataset.reverseStep;if(lesson===southOverviewLesson){renderVijfSouthOverview();remember();return;}if(lesson===15){renderMeetbeeld();remember();return;}if(lesson===14){renderMeasurementLesson();return;}if(lesson===13){renderLineLearning();remember();return;}if(lesson===12){renderPatternCourse();remember();return;}if(lesson===11){renderComparisonEight();remember();return;}if(lesson===10){renderComparison();remember();return;}if(lesson===9){renderBibuLesson(bibuExamples[index]);stepDemo();remember();return;}if(lesson===8){renderKarkasLesson();stepDemo();remember();return;}if(lesson===7){renderNoseLesson();stepDemo();remember();return;}if(lesson===6){renderSouthArrivals();remember();return;}if(lesson===5){renderCorrectionLesson();if(!correctionGridUpdating)stepDemo();remember();return;}if(lesson===4){renderViaTwo();stepDemo();remember();return;}if(lesson===3){renderCross();stepDemo();remember();return;}if(lesson===1){renderBackwards();stepDemo();remember();return;}if(lesson===2){renderParallel();stepDemo();remember();return;}$('lklRoll').hidden=false;$('repeatLklLine').hidden=false;$('lklApproach').replaceChildren(Object.assign(document.createElement('a'),{href:courseUrl(activeCourse,13),textContent:'Uitleg: lijnen · V, R en A'}));$('nextLklExercise').textContent='Volgende stap →';stop();progress=0;const part=data.journey[index],g=data.geometry;d.dataset.lesson=String(lesson+2);d.dataset.line=part.key;d.dataset.source=data.source;d.dataset.pattern=data.pattern;d.dataset.endpoint=JSON.stringify(data.journey.at(-1));d.dataset.signature=JSON.stringify(data.route);$('lklLessonTitle').textContent=lessons[lesson].title;$('lklLessonProgress').textContent=`Stap ${index+1} van ${data.journey.length} · ${data.trackLabel} · ${data.pattern} · ${data.tableLabel||'Klein'}`;$('lklLessonSource').textContent='Kruins tafel · metingen van Kruin';$('lklExerciseTitle').textContent=`${index+1}. ${part.runOut&&part.key==='been'?'Half Been':names[part.key]}`;$('lklExerciseText').textContent=['Zesbander','Zevenbander'].includes(data.pattern)?(part.key==='neus'?'Dit is de '+data.pattern+', met eigen meetwaarden. Ik volg de bal opnieuw vanaf de Neus.':part.key==='hiel'?'De 6–7-bander doorloopt de hele Hiel tot de volgende band. Daarna volgt de ingestelde extra uitloop.':part.key==='uitloop'?'Na de Hiel rolt de bal nog '+data.runOutCm+' cm door. Deze uitloop is instelbaar per basisspoor en tafel.':part.key==='romp'?'Na de Nek volgt de Romp. Bij 6–7 banden zijn Neus en Been de karkasankers.':part.key==='been'?'Na het Kruis volgt het Been. In dit afzonderlijke patroon is Been een Karkasanker; het vervolg loopt door over de Hiel.':explanations[part.key]):explanations[part.key];$('courseRunOutConfig').hidden=data.pattern!=='Zevenbander';$('courseRunOutCm').value=data.runOutCm;$('harderLkl').hidden=true;$('lklGeometryNotice').textContent=data.unavailable?'Het vervolg vanaf '+names[data.unavailable]+' is in deze configuratie niet geldig of nog niet bepaald. Ik teken daar geen verzonnen lijn.':'';$('previousLklExercise').disabled=index===0&&!systemIntro;$('nextLklExercise').disabled=index===data.journey.length-1;$('previousLklLesson').disabled=lesson===0&&!systemIntro;$('nextLklLesson').disabled=nextLesson()===undefined;
    $('lklRouteSequence').replaceChildren();for(const key of order){const chip=document.createElement('button');chip.type='button';chip.textContent=names[key]+(key==='been'&&data.pattern==='LKL'?' (45%)':'');chip.dataset.line=key;const target=data.journey.findIndex(p=>p.key===key);chip.disabled=target<0;chip.setAttribute('aria-label','Toon '+names[key]);chip.onclick=()=>{if(target>=0){index=target;render();}};if(key===part.key)chip.setAttribute('aria-current','step');$('lklRouteSequence').append(chip);}
    svg.replaceChildren();window.ThreeBUniformBalls.courseFrame(svg,g,data.table||'klein');el('rect',{x:0,y:0,width:g.widthCm,height:g.heightCm,fill:'#176548',stroke:'#f7df98','stroke-width':1.4});
    $('lklDiamondCaption').hidden=true;drawAllCourseDiamonds(g);if(!guidedUser||referenceView)drawKarkasDiamonds(part,g);
    for(let n=0;n<=index;n++){const p=data.journey[n],current=n===index;const line=el('line',{x1:p.from.x,y1:p.from.y,x2:current?p.from.x:p.to.x,y2:current?p.from.y:p.to.y,stroke:colors[p.key],'stroke-width':current?3.5:2.5,opacity:current?1:.6});line.dataset.part=p.key;extendCourseLine(p);if(!guidedUser||referenceView)courseEndpointLabels(p);if(current)lineNode=line;const mid=lerp(p.from,p.to,.5);if(!guidedUser||referenceView||current)el('text',{'data-part':p.key,x:mid.x+2,y:mid.y+(p.key==='been'?12:-4),'font-size':7.5},p.runOut&&p.key==='been'?'Half Been':names[p.key]);}
    const body=data.journey.find(p=>p.key==='romp');if(body){const target=lerp(body.from,body.to,.55);el('circle',{cx:target.x,cy:target.y,r:data.radiusCm,fill:'#f34d4d',stroke:'#222','stroke-width':.4,class:'lesson-target'});el('text',{x:target.x+data.radiusCm+3,y:target.y,'font-size':5.2,class:'rood-label',style:'fill:white;stroke:#176548;stroke-width:1'},'Rood');}
    ballNode=el('circle',{r:data.radiusCm,fill:'#fff',stroke:'#222','stroke-width':.5,class:'lesson-ball'});position(0);if(d.open){info.scrollTop=0;d.scrollTop=0;roll();}remember();
  }
  function setMode(mode){document.body.dataset.learningMode=mode;for(const [id,m]of [['levelLklCourse','course'],['levelLklPractice','practice']])document.getElementById(id)?.setAttribute('aria-pressed',String(m===mode));document.getElementById('lklUseStatus').textContent=mode==='course'?'Cursus · de bal lijn na lijn volgen.':mode==='reference'?'Uitleg · hoofdstukken en meetwerkwijze.':'Geoefend · zelfstandig oefenen en meten.';}
  let startedCourse=false,practiceActive=false,checked=false,checkpointReady=false,parallelView='whole',bridgeVisible=false,restoreTable=false;
  const editorReturn=document.createElement('button');editorReturn.id='returnToCourseMeasure';editorReturn.type='button';editorReturn.hidden=true;editorReturn.textContent='Terug naar meetstap';document.querySelector('#spoorScreen footer')?.append(editorReturn);
  editorReturn.onclick=()=>{if(window.hasThreeBSpoorChanges?.()||document.querySelector('#spoorScreen input:invalid')){document.getElementById('spoorScreenStatus').textContent='Bewaar eerst je invoer of kies Herlaad; je meetstap blijft behouden.';return;}document.getElementById('closeSpoorScreen')?.click();resumeLesson();};
  const checkpointKey='3b-vijf-course-progress-v2';
  const bridge=document.createElement('nav');bridge.id='courseBridge';bridge.hidden=true;bridge.setAttribute('aria-label','Cursus en tafel');bridge.innerHTML='<button type="button" id="returnToVijfLesson">← Terug naar mijn les</button><button type="button" id="checkVijfOnTable" hidden>Toon Karkas</button><button type="button" id="cycleVijfView" hidden>View: spoor</button>';document.body.append(bridge);
  function remember(view){if(!data)return;stepNavigation();linkNamedTerms(d);if(cardConfig.open)mountCardSettings();if(referenceView||!checkpointReady||!startedCourse)return;try{localStorage.setItem(checkpointKey+':'+activeCourse,JSON.stringify({practiceFlowVersion:1,vijfSouthSteps:true,comparisonTrack,measurementTrack:measurementTracks[0],together:together.open,measurementSource,southReviews:[...southReviewSignatures].map(([key,signature])=>({key,signature})),course:activeCourse,lesson,index,clockMinutes:correctionClockMinutes,clockDirections:correctionClockDirections,correctionRevealed,correctionRompShown,correctionStages,correctionChoice,track:courseTrack(),checked,parallelView,fraction:progress,view:view||(practiceActive?'table':'lesson')}));}catch(_){} }
  function setBridge(){const hasCourse=referenceReturn?referenceReturn.startedCourse:startedCourse;document.getElementById('resumeCourseMain')?.toggleAttribute('hidden',!hasCourse);document.getElementById('courseContentsMain')?.toggleAttribute('hidden',!hasCourse&&adapter.inputOwner?.()!=='kruin');bridge.hidden=!startedCourse||d.open;bridge.setAttribute('aria-label','Terug naar cursus');const back=document.getElementById('returnToVijfLesson');back.textContent=lesson===14?'← Hervat · '+['Romp','Kop A','Neus','Zuidcontrole'][measurementCase().phase]:'← Terug naar '+lessons[lesson].title.replace(/^(?:H\d+|Les \d+) · /,'');back.setAttribute('aria-label','Terug naar '+lessons[lesson].title+', stap '+(index+1));const check=document.getElementById('checkVijfOnTable');check.hidden=true;document.getElementById('cycleVijfView').hidden=!practiceActive||lesson!==2||index>=parallelTracks.length;document.getElementById('cycleVijfView').textContent='View: '+({whole:'Spoor',framework:'Karkas',arrivals:'Aankomst'}[parallelView]);check.textContent=checked?'Volgende oefening →':'Toon Karkas';}
  function restoreCanvas(){svg.classList.remove('table-svg','course-linked-svg');svg.removeAttribute('style');delete svg.dataset.viewTable;delete svg.dataset.desktopAngle;for(const text of svg.querySelectorAll('text')){text.style.removeProperty('transform');text.style.removeProperty('transform-box');text.style.removeProperty('transform-origin');}stage.prepend(svg);}
  function fitLinked(){if(!practiceActive||d.open)return;adapter.fitCourseTable?.();const angle=Number(svg.dataset.desktopAngle)||0;for(const text of svg.querySelectorAll('text')){text.style.transformBox='fill-box';text.style.transformOrigin='center';text.style.transform=angle?'rotate('+(-angle)+'deg)':'';}window.ThreeBUniformBalls.apply(svg); }
  function dockCanvas(){if(!practiceActive||d.open)return;const card=document.querySelector('#svgMount .drawing-card');if(!card)return;const current=card.querySelector('.table-svg');svg.classList.add('table-svg','course-linked-svg');svg.dataset.viewTable=data.table||'klein';if(current!==svg){if(current)current.replaceWith(svg);else card.append(svg);}let marker=svg.querySelector('[data-config-neus-center]');if(!marker){marker=document.createElementNS(ns,'g');marker.setAttribute('data-config-neus-center','');svg.append(marker);}const n=data.journey.find(p=>p.key==='neus');if(n){marker.dataset.x=(n.from.x+n.to.x)/2;marker.dataset.y=(n.from.y+n.to.y)/2;}else marker.remove();document.body.classList.add('course-table-linked');fitLinked();setBridge();}
  function validSelection(){const s=adapter.courseSelection?.();return s?.track===courseTrack()&&s.table===(adapter.tableTextSettings?.().courseTable||'klein')&&s.mode===s.table&&s.direction==='west'&&s.pattern==='lkl';}
  function practice(){if(lesson===6&&!adapter.courseTrackKeys().includes(courseTrack())){independent();adapter.selectCoursePattern?.(activeCourse);window.ThreeBVersionSafety?.notify?.('Dit is een aankomstvoorstel. De tafel toont voorlopig het basisspoor '+activeCourse+'. Test de voorgestelde aankomst op jouw tafel.');return;}const fraction=progress;stop();chooser.close();if(d.open)d.close();startedCourse=true;bridgeVisible=true;practiceActive=false;restoreCanvas();adapter.enterCoursePractice?.(courseTrack());if(lesson===6)adapter.setCourseView?.('arrivals');if(lesson===2)adapter.setCourseView?.(index>=parallelTracks.length?'framework':parallelView);practiceActive=true;data=readLessonData();render();if(lesson===0){progress=fraction;position(progress);}dockCanvas();setMode('practice');setBridge();remember('table');window.dispatchEvent(new Event('threeb-table-return'));}
  function leaveReference(){if(!referenceView)return;referenceView=false;if(referenceReturn){({lesson,index,progress,parallelView,startedCourse}=referenceReturn);data=readLessonData();}referenceReturn=null;}
  function openReferenceLesson(number){if(!referenceView)referenceReturn={lesson,index,progress,parallelView,startedCourse};referenceView=true;openLesson(number);}
  function independent(){window.ThreeBCourseEntry?.finish();leaveReference();bridgeVisible=false;adapter.setCourseScope?.(false);stop();chooser.close();if(d.open)d.close();practiceActive=false;document.body.classList.remove('course-table-linked');restoreCanvas();adapter.enterPractice?.();setMode('practice');setBridge();remember('normal');window.dispatchEvent(new Event('threeb-table-return'));}
  function openLesson(number=0){if(number===15&&lesson===6&&data)comparisonTrack=data.track;if(number===14&&lesson===15)measurementTracks[0]=comparisonTrack;if(!isReferenceLesson(number)&&!referenceView&&!courseAccess(()=>openLesson(number)))return;if(isReferenceLesson(number)&&!referenceView){openReferenceLesson(number);return;}if(number===12&&activeCourse==='VIJF')number=0;if(!courseOrder.includes(number)&&!isReferenceLesson(number)&&!(number===4&&activeCourse==='VIJF')){location.assign(courseUrl(lessonCourse(number),number));return;}if(number===6)southSourceCache.clear();if(number===5)correctionChoice.pattern=correctionPatternNames.includes(courseParams.get('figuur'))?courseParams.get('figuur'):activeCourse;if(document.getElementById('spoorScreen')?.open){alert('Sluit eerst het spoorscherm; je meetinvoer blijft behouden.');return;}try{syncCourseScreen();if(number===5)for(const track of Object.keys(correctionStages)){correctionRevealed[track]=false;correctionRompShown[track]=false;correctionStages[track]=0;}practiceActive=false;if(number!==lesson)southPhase=number===6&&activeCourse!=='VIJF'?1:0;lesson=number;adapter.setCourseScope?.(true,courseScopeTracks());document.body.classList.remove('course-table-linked');restoreCanvas();adapter.refreshCourseTable?.();stop();startedCourse=true;lesson=number;if(lesson===2)parallelView='whole';index=0;checked=false;data=readLessonData();render();if(!d.open)d.showModal();window.ThreeBCourseEntry?.finish();info.scrollTop=0;d.scrollTop=0;setMode(referenceView?'reference':'course');setBridge();remember('lesson');roll();}catch(e){window.ThreeBCourseEntry?.finish();alert('De les kan niet starten: '+e.message);}}
  window.openThreeBChapter2=()=>openLesson(courseChapters.find(chapter=>chapter.number===2).lessons[0]);window.openThreeBChapter3=()=>{const chapter=courseChapters.find(chapter=>chapter.number===3);if(chapter)openLesson(chapter.lessons[0]);else openCourseContents();};window.openThreeBChapter4=()=>{const chapter=courseChapters.find(chapter=>chapter.number===4);if(chapter)openLesson(chapter.lessons[0]);else openCourseContents();};window.openThreeBLaterViaTwo=()=>openLesson(4);
  function resumeLesson(){if(!referenceView&&!courseAccess(resumeLesson))return;if(lesson===6)southSourceCache.clear();if(document.getElementById('spoorScreen')?.open){alert('Sluit eerst het spoorscherm; je meetinvoer blijft behouden.');return;}const oldProgress=progress;practiceActive=false;adapter.setCourseScope?.(true,courseScopeTracks());document.body.classList.remove('course-table-linked');restoreCanvas();adapter.refreshCourseTable?.();data=readLessonData();render();if(!d.open)d.showModal();window.ThreeBCourseEntry?.finish();if(lesson===0){progress=oldProgress;position(progress);roll();}setMode('course');setBridge();remember('lesson');}
  function launchCourse(){
    chooser.close();
    document.getElementById('closeExplanation')?.click();
    const url=new URL(location.href);
    const fromDemo=activeCourse==='VIJF'&&url.searchParams.get('van')==='demo';
    if(fromDemo){
      url.searchParams.delete('van');
      history.replaceState(history.state,'',url);
      const arrivalsLesson=6;
      if(!startedCourse||courseOrder.indexOf(lesson)<courseOrder.indexOf(arrivalsLesson)){
        openLesson(arrivalsLesson);
        return;
      }
    }
    if(startedCourse)resumeLesson();else openCourseExplanation();
  }
  const systemIntro=window.ThreeBMeetsysteemIntro?.create({owner:adapter.inputOwner(),setup:()=>adapter.measurementSetup?.(),chooseSetup:table=>adapter.saveMeasurementSetup?.(table),geometry:()=>adapter.courseIntroGeometry(),route:(track='VIJF',table=null)=>adapter.lesson1Data(track,table),onContinue:({parallel=false,foundation=false,table='klein'}={})=>{if(foundation){window.ThreeBTableText.update({courseTable:table});chooser.close();document.getElementById('closeExplanation')?.click();if(activeCourse==='VIJF')openLesson(0);else location.assign(courseUrl('VIJF',0));return;}if(parallel)launchCourse();else{chooser.close();document.getElementById('closeExplanation')?.click();openLesson(0);}},onClose:independent});
  // Demo is public; course entry uses the existing verified email account.
  function courseAccess(next){
    if(adapter.inputOwner?.()==='kruin'||window.THREEB_TEST_ENVIRONMENT)return true;
    const access=window.ThreeBCourseAccess;if(access?.allowed())return true;
    if(access)access.request(next);else requestAnimationFrame(()=>{if(window.ThreeBCourseAccess)window.ThreeBCourseAccess.request(next);else {window.ThreeBCourseEntry?.finish();window.ThreeBVersionSafety?.notify?.('Aanmelden is nog niet beschikbaar. Probeer het opnieuw.');}});
    return false;
  }
  function showDemoWelcome(){
    let welcome=document.getElementById('demoCourseWelcome');if(!welcome){
      welcome=document.createElement('dialog');welcome.id='demoCourseWelcome';welcome.setAttribute('aria-labelledby','demoCourseTitle');
      welcome.innerHTML='<h2 id="demoCourseTitle">De Waaier</h2><button type="button" id="chooseDemo"><strong>Demo</strong><span>Direct proberen</span></button><button type="button" id="chooseRegisteredCourse"><strong>Cursus</strong><span>Zelf spelen en meten · aanmelden met e-mail</span></button>';
      const css=document.createElement('style');css.textContent='#demoCourseWelcome{max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;width:min(400px,calc(100vw - 24px));padding:20px;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;font:18px system-ui}#demoCourseWelcome::backdrop{background:#0007}#demoCourseWelcome h2{margin:0 0 16px}#demoCourseWelcome button{display:grid;gap:5px;width:100%;min-height:76px;margin:10px 0;padding:12px;text-align:left;border:1px solid #78988b;border-radius:8px;background:white;color:inherit;font:inherit}#demoCourseWelcome span{font-size:15px}#demoCourseWelcome #chooseDemo{background:#176f4f;color:white}';document.head.append(css);document.body.append(welcome);
      const kruin=window.ThreeBCourseApproach.kruin({expanded:true});kruin.id='welcomeKruin';welcome.querySelector('#chooseDemo').before(kruin);
      welcome.querySelector('#chooseDemo').onclick=()=>window.ThreeBDemo.start();
      welcome.querySelector('#chooseRegisteredCourse').onclick=()=>{welcome.close();startCourse();};
    }if(!welcome.open)welcome.showModal();
  }
  const introOpen=systemIntro.open.bind(systemIntro);systemIntro.open=options=>{if(!courseAccess(()=>systemIntro.open(options)))return;const result=introOpen(options);window.ThreeBCourseEntry?.finish();return result;};
  window.addEventListener('threeb-course-signed-out',()=>{systemIntro?.dialog?.close();contentsDialog.close();independent();});
  function startCourse(){if(document.getElementById('spoorScreen')?.open){window.ThreeBCourseEntry?.finish();alert('Sluit eerst het spoorscherm; je meetinvoer blijft behouden.');return;}window.ThreeBCourseEntry?.begin();if(!courseAccess(startCourse))return;leaveReference();document.getElementById('cleanConfigDialog')?.close();chooser.close();stop();if(d.open)d.close();launchCourse();}
  const parallelExamples=document.createElement('button');parallelExamples.id='openParallelExamples';parallelExamples.type='button';parallelExamples.textContent='Voorbeelden · VIJF−2 t/m VIJF+3';parallelExamples.hidden=true;parallelExamples.onclick=()=>{stop();if(d.open)d.close();systemIntro?.open({parallel:true});};$('lklExerciseText').after(parallelExamples);
  document.getElementById('returnToVijfLesson').onclick=resumeLesson;
  document.getElementById('checkVijfOnTable').onclick=()=>{if(checked){index=(index+1)%6;checked=false;}else checked=true;render();dockCanvas();remember('table');};
  document.getElementById('cycleVijfView').onclick=()=>{parallelView=['whole','framework','arrivals'][(['whole','framework','arrivals'].indexOf(parallelView)+1)%3];adapter.setCourseView?.(parallelView);};
  window.addEventListener('threeb-spoor-state',()=>{if(!practiceActive||d.open)return;if(!validSelection()){practiceActive=false;document.body.classList.remove('course-table-linked');restoreCanvas();setBridge();remember('normal');return;}if(lesson===2&&index<parallelTracks.length){const s=adapter.courseSelection();parallelView=s.display==='arrivals'?'arrivals':s.framework?'framework':'whole';}try{const fraction=progress;data=readLessonData();render();if(lesson===0){progress=fraction;position(progress);}dockCanvas();}catch(_){practiceActive=false;restoreCanvas();setBridge();}});
  window.addEventListener('resize',()=>requestAnimationFrame(fitLinked));
  $('saveCourseRunOut').onclick=()=>{};
  $('closeLklLesson').onclick=independent;d.addEventListener('cancel',e=>{e.preventDefault();independent();});d.addEventListener('close',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();$('lklRoll').textContent='Verder rollen';}});
  style.textContent+=`
    #lklLesson1.guided-first-course > :is(.course-progress-row,#lklLessonSource,#lklCourseBasis,#lklLessonNavigation),
    #lklLesson1.guided-first-course .lkl-course-info > :not(#lklExerciseText),
    #lklLesson1.guided-first-course :is(#repeatLklLesson,#lklDiamondCaption,.lesson-target,.rood-label) {
      display:none!important;
    }
    #lklLesson1.guided-first-course .lkl-course-stage { grid-template-rows:minmax(0,1fr); }
    #lklLesson1.guided-first-course .lkl-course-info { padding:12px; }
    #lklLesson1.guided-first-course #lklExerciseText { margin:0; max-width:36ch; }
    #lklLesson1.guided-first-course #lklStepNavigation { grid-template-columns:1fr 1fr; }
    #lklLesson1.guided-first-course #nextLklExercise { background:#176f4f; color:white; }
    @media(max-width:600px) and (orientation:portrait) {
      #lklLesson1.guided-first-course .lkl-lesson-layout { grid-template-rows:minmax(0,1fr) 76px; }
      #lklLesson1.guided-first-course .lkl-course-info { padding:8px 4px; border:0; }
    }
  `;
  const drawingExplanation=document.createElement('details');drawingExplanation.id='courseDrawingExplanation';drawingExplanation.innerHTML='<summary>Over deze tekening</summary>';
  $('lklCourseSimulationNote').before(drawingExplanation);
  const courseDrawingControl=document.createElement('section');courseDrawingControl.id='courseDrawingMode';info.prepend(courseDrawingControl);
  const lineBasis=document.createElement('section');lineBasis.id='courseLineBasis';$('lklExerciseText').after(lineBasis);
  style.textContent+='#courseDrawingMode,#editorDrawingMode{font:14px/1.35 system-ui;margin:6px 0}#courseDrawingMode select,#editorDrawingMode select{font:inherit;min-height:44px;max-width:100%}.table-drawing-mode{position:absolute;z-index:9;top:48px;left:8px;background:#faf8eff2;border-radius:6px;padding:4px;font:12px system-ui}.table-drawing-mode select{font:inherit;min-height:36px;max-width:170px}#courseLineBasis{font:14px/1.35 system-ui;margin:6px 0}#courseLineBasis p{margin:4px 0}#courseLineBasis summary{cursor:pointer;min-height:36px;display:flex;align-items:center}#courseLineBasis ul{padding-left:20px}';
  style.textContent+="#lklLesson1[data-intro-example=true][data-south-phase='0'] #lklLessonTable :is([data-detail-label='A'],[data-detail-stip='A'],[data-detail-extension='A']){display:inline}";
  function introductoryExample(){return !referenceView&&activeCourse==='VIJF'&&[0,1,6].includes(lesson);}
  function renderLineBasis(){
    lineBasis.hidden=introductoryExample()||![0,12].includes(lesson)||!data?.route;if(lineBasis.hidden)return;
    const current=lesson===12?['neus','romp','kruis'][index]:data.journey[index]?.key;
    const lines=['neus','kop','nek','romp','kruis','been'].filter(key=>data.route[key]).map(key=>({key,V:data.route[key].from,A:data.route[key].to,available:key==='neus'?Boolean(data.neusPart||data.journey.some(p=>p.key===key)):key==='romp'?Boolean(data.rompPart||data.journey.some(p=>p.key===key)):key==='kruis'?Boolean(data.kruisPart||data.journey.some(p=>p.key===key)):data.journey.some(p=>p.key===key)}));
    for(const line of lines)line.hiddenByMode=window.ThreeBDrawingMode?.get(data.table)!=='model'&&window.ThreeBLineBasis.drawing(data.route,line.key).enough&&window.ThreeBLineBasis.drawing(data.route,line.key).model;
    window.ThreeBLineBasis.panel(lineBasis,lines,current,{owner:showKruinTopics?'kruin':'user',route:data.route});
  }
  function guidedMarks(){if(!guidedUser||referenceView||lesson!==0||!d.open||!data)return;window.ThreeBTableMarks.frame(svg,data.geometry);window.ThreeBTableMarks.draw(svg,data.geometry,{zero:true});}
  window.addEventListener('resize',()=>requestAnimationFrame(guidedMarks));
  function applyCourseDrawingMode(){
    d.dataset.introExample=String(introductoryExample());
    if(lesson===15){courseDrawingControl.hidden=true;return;}
    if(introductoryExample()){courseDrawingControl.hidden=true;for(const node of svg.querySelectorAll('[data-part],[data-detail-extension]')){node.style.display='';const view=showKruinTopics?'kruin':'user';node.style.setProperty('opacity',view==='user'&&lesson!==0?'.4':'1','important');node.dataset.presentation=view==='user'?'reference':'kruin';}if(lesson===0){ballNode?.style.setProperty('display','');$('lklRoll').disabled=false;}return;}
    if(!data?.route||data.pattern!=='LKL'){courseDrawingControl.hidden=true;return;}
    courseDrawingControl.hidden=false;window.ThreeBLineBasis.control(courseDrawingControl,data.table,()=>{data=readLessonData();render();});
    const model=window.ThreeBDrawingMode?.get(data.table)==='model';
    for(const node of svg.querySelectorAll('[data-part]')){
      const key=node.dataset.part;if(!data.route[key])continue;const basis=window.ThreeBLineBasis.presentation(data.route,key,{viewer:showKruinTopics?'kruin':'user'}),hidden=!model&&basis.model||!showKruinTopics&&window.ThreeBKruinLines?.get(data.table)===false&&basis.presentation==='reference';
      node.dataset.drawingBasis=basis.kind;node.dataset.presentation=basis.presentation;node.style.setProperty('opacity',String(basis.opacity),'important');node.style.display=hidden?'none':'';
      if(node.tagName.toLowerCase()==='line')node.style.setProperty('stroke-linecap','butt','important');
    }
    svg.querySelectorAll('[data-course-kruin-overlay]').forEach(n=>n.remove());
    if(!showKruinTopics&&lesson===14&&window.ThreeBKruinLines?.get(data.table)!==false){try{const reference=adapter.lesson1Data(data.track,data.table),keys=new Set([...svg.querySelectorAll('[data-part]')].map(n=>n.dataset.part));keys.add(['romp','kop','neus','romp'][measurementCase().phase]);const group=document.createElementNS(ns,'g');group.dataset.courseKruinOverlay='true';for(const p of reference.journey){if(!keys.has(p.key)||window.ThreeBLineBasis.drawing(reference.route,p.key).model&&!model)continue;const own=data.journey.find(x=>x.key===p.key);if(own&&['from','to'].every(side=>own[side].x===p[side].x&&own[side].y===p[side].y))continue;const line=document.createElementNS(ns,'line');for(const [k,v]of Object.entries({x1:p.from.x,y1:p.from.y,x2:p.to.x,y2:p.to.y,stroke:'#e4e9da','stroke-width':1.1,'stroke-dasharray':'4 4',opacity:.35,'pointer-events':'none','data-course-kruin-line':p.key}))line.setAttribute(k,String(v));group.append(line);}const first=svg.querySelector('[data-part]');if(first?.parentNode===svg)svg.insertBefore(group,first);else svg.append(group);}catch(_){}}
    const key=lesson===12?['neus','romp','kruis'][index]:lesson===0?data.journey[index]?.key:null;
    if(key){const basis=window.ThreeBLineBasis.drawing(data.route,key),hidden=!model&&basis.model;
      if(hidden){$('lklDiamondCaption').textContent='';stop();$('lklGeometryNotice').textContent=names[key]+' verborgen in Mijn metingen: hiervoor is een modelaanname nodig. Kies Toon rekenmodel om deze lijn te bekijken.';}
      if(lesson===0){ballNode?.style.setProperty('display',hidden?'none':'');$('lklRoll').disabled=hidden;}
      if(lesson===12)for(const node of svg.querySelectorAll('.lesson-ball,.ball-number'))node.style.display=hidden?'none':'';
    }
  }
  const startMeasuring=document.createElement('button');startMeasuring.id='courseStartMeasuring';startMeasuring.type='button';startMeasuring.textContent='Zelf · meet VIJF';startMeasuring.onclick=()=>openLesson(14);info.prepend(startMeasuring);
  const together=document.createElement('details');together.id='courseTogether';together.innerHTML='<summary>Samen aan tafel</summary><p id="courseCoachText"></p><a href="doc/instructeursplan.html?v=v208-r214" target="_blank" rel="noopener">Instructeursplan</a>';info.prepend(together);style.textContent+='#courseTogether{font:14px/1.4 system-ui;margin:4px 0}#courseTogether summary{cursor:pointer;min-height:40px;display:flex;align-items:center}#courseTogether p{margin:6px 0}#courseMeasurementSource{display:flex;gap:6px;flex-wrap:wrap}#courseMeasurementSource button{min-height:44px}#courseMeasurementSource [aria-pressed=true]{background:#176f4f;color:white}#lklLesson1[data-vijf-practice=true] #lklCourseBasis,#lklLesson1[data-vijf-practice=true] #lklFixedQuestions,#lklLesson1[data-vijf-practice=true] #coursePatternScope{display:none!important}';together.addEventListener('toggle',()=>{if(checkpointReady&&startedCourse)remember();});
  function renderVijfSupport(){
    d.dataset.vijfPractice=String(activeCourse==='VIJF'&&lesson===14&&!referenceView);
    together.hidden=activeCourse!=='VIJF'||referenceView||lesson===15;startMeasuring.hidden=activeCourse!=='VIJF'||lesson!==6||referenceView;
    if(!together.hidden){const phase=lesson===14?measurementCase().phase:null;$('courseCoachText').textContent=lesson===14?['Laat de speler Romp V en A aanwijzen en zelf invoeren. Vergelijk enkele herhalingen van dezelfde afstoot.','Help Kop A fysiek vastleggen. Een bandcontact R is op zichzelf nog geen gemeten Kop A. Laat een onzekere waarde open.','Controleer dat de Neus bij dezelfde afstoot hoort. Laat de speler de berekende aansluitingen aanwijzen.','Laat opnieuw spelen en de aankomst op Zuid controleren. Benoem wat gemeten, berekend of nog onbekend is.'][phase]:lesson===6?'Laat eerst één aankomst zien, daarna de reeks. Wijs de herkomst aan. Daarna meet de speler de eigen VIJF.':lesson===2?'Laat één parallel proberen. + en − horen bij P. Keer daarna terug naar Zuid; breid de reeks rustig uit.':'Laat de speler één lijn aanwijzen en benoemen. Houd uitleg kort; laat daarna zelf proberen.';}
    editorReturn.hidden=!(startedCourse&&lesson===14&&!referenceView);
    if(activeCourse==='VIJF'&&lesson===14&&!referenceView){$('courseSaveDraft').hidden=false;$('courseNextPattern').hidden=true;}
  }
  function previousCourseTrack(){
    if(![2,6,14].includes(lesson))return null;
    const track=courseTrack(),match=track?.match(/^(.+?)([+-]\d+)$/);
    if(!match)return null;
    const offset=Number(match[2]),previous=offset-Math.sign(offset);
    const target=match[1]+(previous>0?'+'+previous:previous||'');
    const tracks=lesson===2?parallelTracks:lesson===6?southArrivals().map(row=>row.track):measurementTracks;
    const position=tracks.indexOf(target);
    if(position<0)return null;
    return {target,index:lesson===14?position*4:position};
  }
  function courseShortcuts(host){
    const nav=document.createElement('nav');
    nav.className='course-shortcuts';
    nav.setAttribute('aria-label','Cursusnavigatie');
    nav.innerHTML='<button type="button" data-course-start>Start cursus</button><button type="button" data-course-prev-track>Vorig spoor</button><button type="button" data-course-list>Lessenoverzicht</button>';
    nav.querySelector('[data-course-start]').onclick=()=>{leaveReference();openLesson(courseOrder[0]);};
    nav.querySelector('[data-course-prev-track]').onclick=()=>{
      const previous=previousCourseTrack();
      if(!previous)return;
      index=previous.index;
      checked=false;
      data=readLessonData();
      render();
    };
    nav.querySelector('[data-course-list]').onclick=openCourseContents;
    host.prepend(nav);
    return nav.querySelector('[data-course-prev-track]');
  }
  const courseTrackShortcuts=[courseShortcuts($('lklStepNavigation')),courseShortcuts(stage)];
  style.textContent+=`
    #lklLesson1 .course-shortcuts{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;}
    #lklLesson1 #lklStepNavigation .course-shortcuts button,#lklLesson1 .lkl-course-stage .course-shortcuts button{margin:0;padding:4px;font-size:12px;min-height:44px;white-space:normal;}
    #lklLesson1 .lkl-course-stage>.course-shortcuts{display:none;}
    #lklLesson1.course-fullscreen .lkl-course-stage>.course-shortcuts{display:grid;position:absolute;z-index:3;top:6px;left:6px;right:58px;}
  `;
  const extensionPreferenceKey='3b-course-line-extensions';
  let allCourseExtensions=false;
  try{allCourseExtensions=localStorage.getItem(extensionPreferenceKey)==='all';}catch(_){}
  function showCourseExtensions(){
    const extensions=[...svg.querySelectorAll('[data-extension-line]')];
    const currentTrack=data.track;
    const currentExtensions=extensions.filter(node=>!node.dataset.extensionTrack||node.dataset.extensionTrack===currentTrack);
    const line=d.dataset.line;
    const preferred=lesson===2?'romp':lesson===6?'romp':lesson===12?['neus','romp','kruis'][index]:
      lesson===14?['romp','kop','neus','romp'][measurementCase().phase]:line;
    const currentLine=currentExtensions.some(node=>node.dataset.extensionLine===preferred)?
      preferred:currentExtensions[0]?.dataset.extensionLine;
    for(const node of extensions){
      const show=allCourseExtensions||currentExtensions.includes(node)&&node.dataset.extensionLine===currentLine;
      node.style.visibility=show?'':'hidden';
    }
  }
  function stepNavigation(){
    window.studio3B?.lesson({d,info,stage,lesson,index,data,active:!referenceView&&lesson===0&&data?.pattern==='LKL',
     go(n){index=n;checked=false;render()},change(t){stop();window.ThreeBTableText.update({courseTable:t});index=0;data=readLessonData();render()},
     toggle(){if(running){stop();}else roll()},seek(q){stop();progress=q;position(q)},
     state(){return {running,progress,index,lesson}}});

    const previousTrack=previousCourseTrack();
    for(const button of courseTrackShortcuts){
      button.disabled=!previousTrack;
      button.title=previousTrack?'Ga naar '+previousTrack.target:'Geen vorig spoor in dit scherm';
    }
    d.dataset.ownStage=!referenceView&&[0,1,6,15].includes(lesson)?'example':'edit';
    $('lklCourseBasis').hidden=lesson!==0||index!==0;
    renderVijfSupport();
    applyCourseDrawingMode();
    showCourseExtensions();
    renderLineBasis();
    const simple=(guidedUser||d.classList.contains('sLesson'))&&!referenceView&&lesson===0;d.classList.toggle('guided-first-course',simple);
    if(simple&&data.journey[index].key==='neus')$('lklExerciseText').textContent='Volg de witte bal van het acquit naar de westband. Dat is de Neus.';
    if(data&&lesson===0&&data.unavailable)$('lklCourseSimulationNote').textContent='Het getoonde spoor is beschikbaar tot '+names[data.journey.at(-1)?.key]+'. Voor '+(names[data.unavailable]||data.unavailable)+' ontbreken voldoende lijnwaarden; er wordt geen vervolg bijgetekend.';
    if(data){syncMeasurementChoice();tableToggle.textContent=(data.table==='groot'?'Groot':'Klein')+' ⇄';tableToggle.setAttribute('aria-label','Tafel '+(data.table==='groot'?'Groot':'Klein')+'; wissel naar '+(data.table==='groot'?'Klein':'Groot'));$('lklLessonProgress').textContent=$('lklLessonProgress').textContent.replace(/ · (Klein|Groot)$/,'');$('lklDiamondCaption').style.fontSize='';window.ThreeBUniformBalls.trackBadge(svg,data.geometry,lesson===6||lesson===13||lesson===3||lesson===5&&!correctionRevealed[data.track]?null:data.trackLabel);requestAnimationFrame(()=>window.ThreeBUniformBalls.apply(svg));}
    const genericDrawingNote=lesson!==14&&$('lklCourseSimulationNote').textContent==='Dit is een weergave van het actieve Spoor, geen voorspelling van snelheid. Rood staat alvast op de Romp; bal 2 en de volledige carambole komen later.';
    drawingExplanation.hidden=!genericDrawingNote;drawingExplanation.open=false;
    if(genericDrawingNote)drawingExplanation.append($('lklCourseSimulationNote'));else drawingExplanation.after($('lklCourseSimulationNote'));
    if(data?.route?.kruis?.to?.sourceConflict){drawingExplanation.hidden=true;drawingExplanation.after($('lklCourseSimulationNote'));$('lklCourseSimulationNote').textContent+=' ZES: de Kruis-constructie naar West is berekend uit de Romp en de ingestelde hoek. De strijdige bronwaarde Oost '+SpoorScreenFormat.format(data.route.kruis.to.sourceConflict.recordedValue)+' is als referentie behouden.';}
    if(activeCourse==='VIJF'&&lesson===14){$('lklApproach').textContent='';if(measurementCase().phase===1)$('lklCourseSimulationNote').textContent='Kop A is nodig. Zonder betrouwbare meting kun je de tussenstand bewaren en later verdergaan.';}
    const last=index===totalSteps()-1,next=nextLesson(),chapterChange=last&&next!==undefined&&chapterOf(next)!==chapterOf(lesson);$('previousLklExercise').textContent='← Vorige';$('nextLklExercise').textContent=chapterChange?lessons[next].title+' →':lesson===3?'Volgende startpositie →':last&&next===undefined?(lesson===5&&!correctionRevealed[data.track]?'Laatste voorbeeld':chapterOf(lesson)?'Hoofdstuk afgerond':'Einde introductie'):'Volgende →';$('nextLklExercise').classList.toggle('next-chapter',chapterChange);
    $('previousLklExercise').disabled=(!courseOrder.includes(lesson)&&!referenceView)||(index===0&&previousLesson()===undefined);
    $('nextLklExercise').disabled=nextLesson()===undefined&&index===totalSteps()-1;if(guidedUser&&!referenceView&&lesson===0){$('lklLessonTitle').textContent='VIJF · '+names[data.journey[index].key];$('lklExerciseTitle').textContent=names[data.journey[index].key];$('previousLklExercise').textContent='← Vorige';$('previousLklExercise').setAttribute('aria-label','Vorige lijn');$('nextLklExercise').textContent='Volgende →';requestAnimationFrame(guidedMarks);}if(referenceView){$('lklLessonTitle').textContent='H'+(chapterOf(lesson)||5)+' · '+plainLessonTitle(lessons[lesson].title);$('nextLklExercise').textContent='Volgend onderdeel →';$('previousLklExercise').textContent='← Vorig onderdeel';}else if(!(guidedUser&&lesson===0)&&!(activeCourse==='VIJF'&&lesson===6)){$('lklLessonTitle').textContent=courseLessonLabel(lesson);if(chapterChange&&next!==undefined)$('nextLklExercise').textContent=courseLessonLabel(next)+' →';}if(lesson===14&&!referenceView){const c=measurementCase(),table=adapter.tableTextSettings?.().courseTable||'klein',status=adapter.courseMeasurementStatus(c.track,table),ready=c.phase===3?status.complete&&southChecked.has(table+':'+c.track):status.checks[['romp','kop','neus'][c.phase]];$('nextLklExercise').disabled=!ready;$('nextLklExercise').textContent=c.phase===3?(nextLesson()===undefined&&index===measurementTracks.length*4-1?'Bewaar tafel en naar tafel →':'Bewaar tafel en ga verder →'):'Volgende meetstap →';}syncSouthPhases();if(!referenceView&&last&&next!==undefined)$('nextLklExercise').textContent=lesson===14?'Bewaar · volgende les →':'Volgende les →';if(guidedUser&&!referenceView&&lesson===14&&measurementCase().phase===3)$('nextLklExercise').textContent=last&&next!==undefined?'Download JSON · volgende les →':'Download JSON · verder →';if(!referenceView&&lesson===14&&measurementCase().phase===3&&window.ThreeBNextChoice?.open)$('nextLklExercise').textContent='Kies één vervolg →';requestAnimationFrame(syncFullscreenNavigation);
    if(data){
     const part=lesson===0?data.journey[index]?.key:lesson===2?parallelTracks[index]:lesson===14?measurementCase().track+'.'+(measurementCase().phase+1):lesson===15?comparisonTrack:lesson===6&&activeCourse!=='VIJF'?data.track:lesson===9?bibuExamples[index]?.track:null;
     if(lesson===5){
       const c=correctionCase(),size=data.table||'klein',line=correctionRedLine(),pos=Math.round(correctionChoice.redPosition*100);
       const code='H3-'+(size==='klein'?'K':'G')+'-'+(4+correctionPatternNames.indexOf(c.base))+(c.offset>0?'+':'')+(c.offset||'')+'-'+c.lengthKind[0].toUpperCase()+'-'+line[0].toUpperCase()+pos;
       Kaart3B.mark($('lklLessonTitle'),code,'./',{h3:'correctie',leerspoor:'VIJF',patroon:c.base,maat:size,parallel:c.offset,neus:c.lengthKind,roodlijn:line,roodpositie:pos,uCourse:1});
     }else Kaart3B.lesson($('lklLessonTitle'),activeCourse,lesson,index,part,data.table||'klein');
    }
  }
  const totalSteps=()=>lesson===15||lesson===southOverviewLesson?1:lesson===14?measurementTracks.length*4:lesson===13?4:lesson===12||lesson===10||lesson===11?3:lesson===9?bibuExamples.length:lesson===8?karkasExamples.length:lesson===7?3:lesson===6?(activeCourse==='VIJF'?vijfSouthSteps.length:Math.max(1,southArrivals().length)):lesson===5?(correctionChoice.mode==='fixed'?2:1):lesson===4?1:lesson===2?parallelStepCount():lesson===3?crossTracks.length:lesson===1?4:data.journey.length;
  $('previousLklExercise').onclick=()=>{if(index>0){index--;checked=false;render();}else if(previousLesson()!==undefined){openLesson(previousLesson());index=totalSteps()-1;render();}};$('nextLklExercise').onclick=async()=>{if(lesson===14){const c=measurementCase(),status=adapter.courseMeasurementStatus(c.track);if(c.phase===3){if(!status.complete||!$('courseSouthChecked').checked)return;if(window.ThreeBNextChoice?.open){window.ThreeBNextChoice.open({table:adapter.tableTextSettings?.().courseTable,baseTrack:c.track,direction:'west'});return;}try{await adapter.exportCourseTable();if(activeCourse==='VIJF'){openLesson(2);index=parallelTracks.indexOf('VIJF+1');render();return;}if(index===totalSteps()-1&&nextLesson()===undefined){independent();return;}}catch(error){$('courseMeasureStatus').textContent=error.message;return;}}else if(!status.checks[['romp','kop','neus'][c.phase]])return;}if(index<totalSteps()-1){index++;checked=false;render();}else if(nextLesson()!==undefined)openLesson(nextLesson());};$('previousLklLesson').onclick=()=>{if(previousLesson()!==undefined)openLesson(previousLesson());};$('nextLklLesson').onclick=()=>{if(nextLesson()!==undefined)openLesson(nextLesson());};$('repeatLklLesson').onclick=()=>openLesson(lesson);$('repeatLklLine').onclick=()=>{if(lesson===0){progress=0;roll();}else stepDemo();};$('lklRoll').onclick=()=>{if(running){stop();$('lklRoll').textContent='Verder rollen';$('lklAnimationStatus').textContent='Pauze · ik bekijk de '+names[data.journey[index].key]+'.';}else roll();};$('lessonToIndependent').onclick=practice;$('harderLkl').onclick=()=>{};
  const button=document.createElement('button');button.type='button';button.id='startLklLesson1';button.textContent='Cursus';button.onclick=startCourse;actions.prepend(button);const demoEntry=document.createElement('button');demoEntry.id='openDemo';demoEntry.type='button';demoEntry.textContent='Demo';demoEntry.onclick=()=>window.ThreeBDemo.start();button.before(demoEntry);
  const chooser=document.createElement('dialog');chooser.id='lklUseChoice';chooser.innerHTML=`<header><h2>De Waaier · cursus of geoefend</h2><button type="button" id="closeLklUseChoice">Sluiten</button></header><button type="button" id="chooseLklCourse"><strong>Cursus · stap voor stap</strong><span>De Waaier: ik begin bij benedenacquit 0 en bekijk VIER tot en met ACHT. Daaruit kies ik patroon VIJF en volg de bal lijn voor lijn.</span></button><button type="button" id="chooseLklPractice"><strong>Geoefend · zelfstandig</strong><span>Ik oefen en meet zelf aan tafel.</span></button><details><summary>Naslag en meetlessen</summary><button type="button" id="openLklReferences">Open naslag en meetlessen</button></details>`;document.body.append(chooser);
  const menu=document.querySelector('.onscreen-control-menuPanel .central-track-controls')||document.querySelector('.central-track-controls');const modes=document.createElement('section');modes.id='lklUseModes';modes.innerHTML='<button type="button" id="menuLklCourse">Cursus · stap voor stap</button><button type="button" id="menuLklPractice">Geoefend · zelfstandig</button><p id="lklUseStatus"></p>';menu?.append(modes);
  const level=document.createElement('nav');level.id='lklLevelBar';level.setAttribute('aria-label','Niveau');level.innerHTML='<strong>Niveau · LKL</strong><button type="button" id="levelLklCourse">Cursus · stap voor stap</button><button type="button" id="resumeCourseMain" hidden>Verder met mijn les</button><button type="button" id="courseContentsMain" hidden>Lessenoverzicht</button><button type="button" id="levelLklPractice">Geoefend · zelfstandig</button>';document.body.append(level);document.getElementById('resumeCourseMain').onclick=()=>{leaveReference();document.getElementById('cleanConfigDialog')?.close();resumeLesson();};document.getElementById('courseContentsMain').onclick=openCourseContents;
  const contentsDialog=document.createElement('dialog');contentsDialog.id='courseContentsDialog';contentsDialog.setAttribute('aria-labelledby','courseContentsTitle');
  contentsDialog.innerHTML='<header><h2 id="courseContentsTitle">Cursus '+activeCourse+'</h2><button type="button" id="closeCourseContents" aria-label="Inhoudsopgave sluiten">×</button></header><details id="courseCatalogMenu"><summary>Patronen · cursus kiezen</summary><nav aria-label="Kies je cursus" id="courseCatalog">'+coursePatterns.map(pattern=>'<a data-course-pattern="'+pattern+'" href="'+courseUrl(pattern)+'"'+(pattern===activeCourse?' aria-current="page"':'')+'>'+pattern+'</a>').join('')+'</nav></details><nav aria-label="Lessen en hoofdstukken"><button type="button" id="resumeCourseFromContents" hidden>Verder met mijn les</button>'+courseChapters.map(chapter=>'<details class="course-chapter" name="course-chapters" data-course-chapter="'+chapter.number+'"'+(chapter.number===1?' open':'')+'><summary>'+(chapter.standalone?'':'H'+chapter.number+' · ')+chapter.title+'</summary>'+chapter.lessons.map(number=>'<button type="button" data-course-lesson="'+number+'"'+(number===9?' data-course-bibu':'')+'>'+(number===13?'Betekenis en zelf meten':number===6?'Detailbeelden per spoor':number===12?activeCourse+' · lijnen en meetbasis':number===10?'VIJF · Kop A 17/15':lessons[number].title.replace(/^H\d+ · /,''))+'</button>').join('')+'</details>').join('')+(activeCourse==='VIJF'?'<details id="courseLater"><summary>Later · verdieping</summary><p>Verdieping na de eerste meetstappen.</p><button type="button" disabled>Profielmal (volgt)</button><button type="button" disabled>Verkorte vierbander (volgt)</button><a data-pattern-play="bandstoten" href="?cursus=bandstoten&amp;v=v208-r214#owner=user" target="_blank" rel="noopener">Bandstoten · eigen cursus</a><a data-pattern-play="kop-a" href="doc/patronen-vrij-spel.html?v=v208-r214#kop-a" target="_blank" rel="noopener">Kop A bij één- en tweebanders</a><button type="button" disabled>Verschil LKL / 6–7 (volgt) · VIER apart</button><button type="button" data-course-later="4">Via bal 2 (later)</button></details>':'')+'<details><summary>Algemene basis en namen</summary><button type="button" data-course-intro>Meetbasis · 0, waaier en parallellen</button><button type="button" data-course-names>Namen · begrippen en verwijzingen</button></details></nav>';
  const bochtjesCourseLink=document.createElement('a');bochtjesCourseLink.href='doc/bochtjes.html?v=v208-r214';bochtjesCourseLink.target='_blank';bochtjesCourseLink.rel='noopener';bochtjesCourseLink.textContent='Bochtjes';bochtjesCourseLink.dataset.bochtjesEntry='course';if(showKruinTopics)contentsDialog.querySelector('#courseCatalogMenu').after(bochtjesCourseLink);
  style.textContent+='#courseCatalogMenu>summary{cursor:pointer;min-height:44px;display:flex;align-items:center}#courseCatalog{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#courseCatalog a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 12px;border:1px solid #78988b;border-radius:6px;color:#173b30;text-decoration:none}#courseCatalog a[aria-current=page]{background:#173b30;color:white}';
  for(const chapter of contentsDialog.querySelectorAll('.course-chapter'))chapter.addEventListener('toggle',()=>{if(chapter.open)for(const other of contentsDialog.querySelectorAll('.course-chapter'))if(other!==chapter)other.open=false;});
  const laterButton=contentsDialog.querySelector('[data-course-later]');if(laterButton)laterButton.onclick=()=>{contentsDialog.close();openLesson(4);};
  const courseNav=contentsDialog.querySelector('nav[aria-label="Lessen en hoofdstukken"]'),introEntry=courseNav.querySelector('[data-course-intro]'),resumeEntry=courseNav.querySelector('#resumeCourseFromContents'),laterEntry=courseNav.querySelector('#courseLater'),lessonEntries=courseOrder.map(n=>{const button=courseNav.querySelector('[data-course-lesson="'+n+'"]')||document.createElement('button');button.type='button';button.dataset.courseLesson=String(n);return button;});introEntry.textContent='Les 1 · Waaier en Parallel';for(const entry of lessonEntries)entry.textContent=courseLessonLabel(Number(entry.dataset.courseLesson));courseNav.setAttribute('aria-label','Lessen');courseNav.replaceChildren(introEntry,resumeEntry,...lessonEntries,...(laterEntry?[laterEntry]:[]));
  const h3Entry=document.createElement('button');
  h3Entry.type='button';h3Entry.id='courseCorrectionEntry';h3Entry.textContent='Correctie · patronen en neuslengtes';
  h3Entry.onclick=()=>{contentsDialog.close();if(activeCourse==='VIJF'||activeCourse==='ZES')openLesson(5);else location.assign(courseUrl('VIJF',5,{figuur:activeCourse}))};
  const duplicate=courseNav.querySelector('[data-course-lesson="5"]');if(duplicate)duplicate.hidden=true;
  courseNav.insertBefore(h3Entry,laterEntry||null);
  if(laterEntry){
    const links=document.createElement('section');links.setAttribute('aria-label','Verdieping voor later');
    for(const [number,label]of [[3,'Kruis-zones'],[7,'Neuslengte'],[10,'Klein en Groot vergelijken']]){const button=document.createElement('button');button.type='button';button.dataset.laterReference=String(number);button.textContent=label+' (later)';button.onclick=()=>{contentsDialog.close();openReferenceLesson(number);};links.append(button);}
    laterEntry.querySelector('summary').after(links);
    if(showKruinTopics){bochtjesCourseLink.textContent='Bochtjes (later)';laterEntry.append(bochtjesCourseLink);}
  }
  const patternPlay=document.createElement('a');patternPlay.id='coursePatternPlay';patternPlay.href='doc/patronen-vrij-spel.html?v=v208-r214';patternPlay.target='_blank';patternPlay.rel='noopener';patternPlay.textContent='Patronen / Vrij spel · Kop A en bandstoten';contentsDialog.querySelector('#courseCatalogMenu').after(patternPlay);const bandLater=contentsDialog.querySelector('[data-pattern-play=bandstoten]');bandLater?.remove();if(showKruinTopics){const entry=document.createElement('a');entry.id='verkorteVierbanderEntry';entry.href='doc/verkorte-vierbander.html?owner=kruin&v=v208-r214';entry.textContent='Verkorte vierbander · in opbouw';contentsDialog.querySelector('#courseCatalog').append(entry);}style.textContent+='[data-pattern-play],#coursePatternPlay{display:flex;align-items:center;min-height:44px;color:#176f4f;padding:6px 0}';
  // One course explanation card: the entry and contents reuse the same dialog.
  const courseExplanation=document.createElement('dialog');
  courseExplanation.id='courseExplanation';
  courseExplanation.setAttribute('aria-labelledby','courseExplanationTitle');
  courseExplanation.innerHTML='<header><h2 id="courseExplanationTitle">Uitleg</h2><button type="button" id="closeCourseExplanation" aria-label="Uitleg sluiten">×</button></header><section id="courseExplanationBody"></section><nav aria-label="Uitleg navigatie"><button type="button" id="courseExplanationNext">Begin de cursus →</button></nav>';
  const courseApproach=window.ThreeBCourseApproach.create({expanded:true,track:activeCourse});
  courseExplanation.querySelector('#courseExplanationBody').append(courseApproach.querySelector('.course-approach-body'));
  document.body.append(courseExplanation);
  function openCourseExplanation(){
    if(spoorScreen.open)return;
    contentsDialog.close();
    document.getElementById('meetbasisIntro')?.close();
    if(d.open)d.close();
    courseExplanation.querySelector('#courseExplanationNext').textContent=startedCourse?'Verder met mijn les →':'Begin de cursus →';
    if(!courseExplanation.open)courseExplanation.showModal();
    courseExplanation.scrollTop=0;
    window.ThreeBCourseEntry?.finish();
  }
  document.getElementById('courseExplanationNext').onclick=()=>{courseExplanation.close();if(startedCourse)resumeLesson();else openLesson(0);};
  document.getElementById('closeCourseExplanation').onclick=()=>courseExplanation.close();
  window.ThreeBCourseExplanation=Object.freeze({open:openCourseExplanation});
  const explanationEntry=document.createElement('button');explanationEntry.type='button';explanationEntry.id='courseContentsApproach';explanationEntry.textContent='Uitleg';explanationEntry.onclick=openCourseExplanation;
  courseNav.prepend(explanationEntry);
  if(activeCourse==='VIJF'&&laterEntry){const catalog=contentsDialog.querySelector('#courseCatalogMenu');catalog.querySelector('summary').textContent='Andere sporen · later';laterEntry.append(catalog,patternPlay);}
  style.textContent+='#courseExplanation{box-sizing:border-box;width:min(620px,calc(100dvw - 16px));max-height:calc(100dvh - 16px);overflow:auto;border:2px solid #176f4f;border-radius:12px;padding:16px;background:#faf8ef;color:#173b30;font:16px/1.5 system-ui}#courseExplanation::backdrop{background:#0008}#courseExplanation header{display:flex;align-items:center;justify-content:space-between;gap:12px}#courseExplanation h2{margin:0}#courseExplanation button{min-height:44px;padding:8px 12px;font:inherit;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30}#courseExplanation nav{position:sticky;bottom:-16px;background:#faf8ef;padding:8px 0;display:flex;flex-wrap:wrap;gap:8px}#courseExplanationBody li{margin:12px 0}';
  const extensionConfig=document.createElement('details');
  extensionConfig.id='courseExtensionConfig';
  extensionConfig.hidden=true;
  extensionConfig.innerHTML='<summary>Config</summary><label>Lijnverlenging <select><option value="current">Alleen huidige lijn</option><option value="all">Alle lijnen</option></select></label><p>De lijnen zijn doorgetrokken. Bij de lijngegevens zie je of een waarde gemeten, berekend of een referentie is.</p>';
  const extensionSelect=extensionConfig.querySelector('select');
  extensionSelect.value=allCourseExtensions?'all':'current';
  extensionSelect.onchange=()=>{
    allCourseExtensions=extensionSelect.value==='all';
    try{localStorage.setItem(extensionPreferenceKey,extensionSelect.value);}catch(_){}
    if(data)showCourseExtensions();
  };
  contentsDialog.querySelector('#courseCatalogMenu').after(extensionConfig);
  const cardConfig=document.createElement('dialog');
  cardConfig.id='courseCardConfig';
  cardConfig.setAttribute('aria-labelledby','courseCardConfigTitle');
  cardConfig.innerHTML='<header><h2 id="courseCardConfigTitle">Config · deze kaart</h2><button type="button" data-close-course-config>Sluiten</button></header><label>Tafel <select data-card-table><option value="klein">Klein</option><option value="groot">Groot</option></select></label><label><input type="checkbox" data-show-stipnummers checked> Stipnummers tonen</label><div data-card-settings></div><button type="button" data-all-config>Alle Config</button>';
  d.append(cardConfig);
  const numberPreferenceKey='3b-course-show-stipnummers';
  const showNumbers=cardConfig.querySelector('[data-show-stipnummers]');
  try{showNumbers.checked=localStorage.getItem(numberPreferenceKey)!=='false';}catch(_){}
  const applyNumberPreference=()=>document.documentElement.classList.toggle('course-hide-stipnummers',!showNumbers.checked);
  showNumbers.onchange=()=>{
    applyNumberPreference();
    try{localStorage.setItem(numberPreferenceKey,String(showNumbers.checked));}catch(_){}
  };
  applyNumberPreference();
  style.textContent+=`
    .course-hide-stipnummers :is(#lklLesson1,#meetsysteemIntro,#lklLessonTable)
      text:is([data-number],[data-table-number-value],[data-south-stip-value],[data-stipnummer]){display:none!important}
  `;
  const cardSettings=cardConfig.querySelector('[data-card-settings]');
  const cardTable=cardConfig.querySelector('[data-card-table]');
  const movedCardSettings=new Map();
  function moveCardSetting(node){
    if(!node||node.hidden||cardSettings.contains(node))return;
    const home=document.createComment('config op kaart');
    node.before(home);
    movedCardSettings.set(node,home);
    cardSettings.append(node);
  }
  function restoreCardSettings(){
    for(const [node,home]of movedCardSettings)home.replaceWith(node);
    movedCardSettings.clear();
    cardSettings.querySelector('a.south-band-link')?.remove();
  }
  function mountCardSettings(){
    if(!data)return;
    cardTable.value=data.table;
    extensionConfig.hidden=false;
    extensionConfig.open=true;
    moveCardSetting(extensionConfig);
    moveCardSetting(measurementChoice);
    moveCardSetting(courseDrawingControl);
    moveCardSetting($('courseRunOutConfig'));
    if(lesson===5)moveCardSetting(correctionSetup);
    if(lesson===15)moveCardSetting(meetbeeldHost.querySelector('label.meetbeeld-reference-toggle'));
    if(lesson===2)moveCardSetting(parallelSettings);
    if(lesson===3){
      const alternatives=$('kzAlternativeConfig');
      if(alternatives)alternatives.open=true;
      moveCardSetting(alternatives);
    }else if([4,5].includes(lesson))moveCardSetting(correctionSettings);
    if(!cardSettings.querySelector('a.south-band-link')){
      const link=southBandLink();
      link.href+='#config';
      link.textContent='Config · halven op West en Zuid';
      cardSettings.append(link);
    }
  }
  function openCardConfig(){
    if(cardConfig.open)return;
    if(lesson===2)parallelConfigOpen=true;
    if([4,5].includes(lesson))correctionConfigOpen=true;
    if([2,4,5].includes(lesson))renderCorrectionSettings();
    mountCardSettings();
    cardConfig.showModal();
  }
  function closeCardConfig(){
    restoreCardSettings();
    extensionConfig.open=false;
    extensionConfig.hidden=true;
    parallelConfigOpen=false;
    correctionConfigOpen=false;
    kzConfigOpen=false;
    if(parallelSettings)parallelSettings.hidden=true;
    const alternatives=$('kzAlternativeConfig');
    if(alternatives)alternatives.open=false;
    else correctionSettings.hidden=true;
  }
  cardTable.onchange=()=>{if(data&&cardTable.value!==data.table)tableToggle.click();};
  cardConfig.querySelector('[data-close-course-config]').onclick=()=>cardConfig.close();
  cardConfig.querySelector('[data-all-config]').onclick=()=>window.ThreeBOpenGeneralConfig?.();
  cardConfig.addEventListener('close',closeCardConfig);
  d.addEventListener('close',()=>{if(cardConfig.open)cardConfig.close();});
  const courseConfigButton=document.createElement('button');
  courseConfigButton.type='button';
  courseConfigButton.id='openCourseCardConfig';
  courseConfigButton.textContent='Config';
  courseConfigButton.onclick=openCardConfig;
  d.querySelector('header').insertBefore(courseConfigButton,$('closeLklLesson'));
  const fullscreenConfig=courseConfigButton.cloneNode(true);
  fullscreenConfig.id='openFullscreenCourseConfig';
  fullscreenConfig.onclick=openCardConfig;
  stage.querySelector('.course-shortcuts').append(fullscreenConfig);
  const configFromContents=courseConfigButton.cloneNode(true);
  configFromContents.id='openCourseConfigFromContents';
  configFromContents.onclick=()=>{
    contentsDialog.close();
    if(!d.open){if(startedCourse)resumeLesson();else openLesson(courseOrder[0]);}
    if(d.open)openCardConfig();
  };
  extensionConfig.before(configFromContents);
  style.textContent+=`
    #courseCardConfig{box-sizing:border-box;width:min(510px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;border:1px solid #176548;border-radius:10px;background:#faf8ef;color:#173b30;padding:14px;font:16px/1.45 system-ui;}
    #courseCardConfig::backdrop{background:#0005}
    #lklLesson1 #courseCardConfig header{height:auto;min-height:44px}
    #courseCardConfig label{display:block;min-height:44px;margin:6px 0}
    #courseCardConfig select{min-height:44px;font:inherit;max-width:100%}
    #courseCardConfig [data-all-config]{margin-top:12px}
    #courseCardConfig #courseExtensionConfig>summary{display:none}
    #lklLesson1.course-fullscreen>dialog[open]{display:block!important}
    #lklLesson1.course-fullscreen .lkl-course-stage>.course-shortcuts{grid-template-columns:repeat(4,minmax(0,1fr));}
  `;
  if(activeCourse==='VIJF')extensionConfig.after(southBandLink());
  document.body.append(contentsDialog);contentsDialog.querySelector('#closeCourseContents').onclick=()=>contentsDialog.close();
  function openCourseContents(){if(!courseAccess(openCourseContents))return;leaveReference();if(document.getElementById('spoorScreen')?.open){alert('Sluit eerst het spoorscherm; je meetinvoer blijft behouden.');return;}syncCourseScreen();stop();chooser.close();document.getElementById('cleanConfigDialog')?.close();const resume=contentsDialog.querySelector('#resumeCourseFromContents');resume.hidden=!startedCourse;if(startedCourse)resume.textContent='Verder · '+lessons[lesson].title;resume.onclick=()=>{contentsDialog.close();resumeLesson();};if(!contentsDialog.open)contentsDialog.showModal();window.ThreeBCourseEntry?.finish();const current=startedCourse?chapterOf(lesson):courseChapters[0].number;for(const chapter of contentsDialog.querySelectorAll('.course-chapter'))chapter.open=Number(chapter.dataset.courseChapter)===(current||1);contentsDialog.scrollTop=0;}
  window.openThreeBCourseContents=openCourseContents;
  window.ThreeBCorrectionExample=({track,lengthKind})=>{if(!courseAccess(()=>window.ThreeBCorrectionExample({track,lengthKind})))return;if(document.getElementById('spoorScreen')?.open)throw Error('Sluit eerst de editor.');const match=track.match(/^(VIER|VIJF|ZES|ZEVEN|ACHT)([+-]\d+)?$/);if(!match)throw Error('Onbekend spoor.');if(match[1]!==activeCourse){location.assign(courseUrl(match[1],5,{parallel:String(Number(match[2]||0)),neus:lengthKind}));return;}openLesson(5);correctionChoice.mode='custom';correctionChoice.offset=Number(match[2]||0);correctionChoice.lengthKind=lengthKind;index=0;resetCorrectionChoice();};

  // Read the validated course position without changing a lesson or saving data.
  window.ThreeBCoursePosition={get:()=>startedCourse||d.open||practiceActive?{active:d.open||practiceActive,title:lessons[lesson]?.title||'Cursus',track:courseTrack(),table:data?.table||adapter.tableTextSettings?.().courseTable||'klein',step:index+1,task:lesson===14?['Romp meten','Kop A meten','Neus controleren','Zuid controleren'][measurementCase().phase]:'Deze lesstap rustig volgen',reference:referenceView}:null,resume:resumeLesson,start:showDemoWelcome,leave:independent};

  contentsDialog.querySelector('[data-course-intro]').onclick=()=>{contentsDialog.close();if(d.open)d.close();systemIntro?.open();};
  contentsDialog.querySelectorAll('[data-course-lesson]').forEach(button=>{button.onclick=()=>{contentsDialog.close();if(Number(button.dataset.courseLesson)===9)openBibuExample();else openLesson(Number(button.dataset.courseLesson));};});

  const namesDialog=document.createElement('dialog');namesDialog.id='tableNamesDialog';namesDialog.setAttribute('aria-labelledby','tableNamesTitle');
  namesDialog.innerHTML='<header><h2 id="tableNamesTitle">Namen</h2><button type="button" id="closeTableNames" aria-label="Namen sluiten">×</button></header><p>Begrippen in de volgorde van de cursus.</p><dl><dt>Waaier</dt><dd><button type="button" data-named-intro="2">Waaier · introductie</button></dd><dt>Patroon</dt><dd>VIER, VIJF, ZES, ZEVEN en ACHT zijn namen van afzonderlijke patronen. We zeggen bijvoorbeeld: de Neus van VIJF of de Romp van ACHT. HALF VIJF is het patroon tussen VIER en VIJF; zo zijn er ook HALF ZES, HALF ZEVEN en HALF ACHT. Bij fijn raster worden hun beschikbare lijnen meegenomen.</dd><dt>LKL</dt><dd>De familie met bandvolgorde lang–kort–lang. De keuze begint voorlopig bij VIER. Voor DRIE ontbreken Kop- en Rompmeetgegevens op Klein en Groot.</dd><dt>Spoor</dt><dd>Het concrete lijnverloop van een patroon, eventueel met een +/−-stand.</dd><dt>Rood</dt><dd>De doelbal (de rode bal). Na de introductie noemen we hem Rood. W = Wit (bal 1, mijn speelbal), G = Geel, R = Rood. In meetvelden betekent Raakpunt R het bandcontact; bij balnamen betekent R Rood.</dd><dt>Stipwaarden V en A</dt><dd><button type="button" data-named-lesson="13" data-named-step="0">Lijnen · V en A</button></dd><dt>Raakpunt R</dt><dd><button type="button" data-named-lesson="13" data-named-step="1">R bij de overgang tussen twee lijnen</button></dd><dt>Karkas</dt><dd><button type="button" data-named-lesson="8">Karkas · uitleg en voorbeelden</button></dd><dt>Neus</dt><dd><button type="button" data-named-lesson="7" data-named-step="0">Neus · uitleg en voorbeelden</button></dd><dt>Kop</dt><dd>De lijn na de Neus: bij LKL naar de korte noordband.</dd><dt>Nek</dt><dd>De verbinding van de Kop naar de lange oostband.</dd><dt>Romp</dt><dd><button type="button" data-named-line="romp">Romp · lijn na lijn</button></dd><dt>Kruis</dt><dd><button type="button" data-named-line="kruis">Kruis · lijn na lijn</button></dd><dt>Been</dt><dd>De lijn na het Kruis. De schematische LKL-weergave eindigt op 45% van Been. Praktijk: afstoot tot hoogstens half Been.</dd></dl>';
  const lklEndNote=document.createElement('p');lklEndNote.id='lklEndPointNote';lklEndNote.textContent="Binnen LKL volgen we bal 1 maximaal tot het getoonde eindpunt op het Been. Voor een vervolg over meer banden ga je naar het aparte patroon ZES/ZEVEN (6\u20137 banden), met eigen meetgegevens.";const endHeading=document.createElement('dt');endHeading.id='lklEndPointTitle';endHeading.textContent='LKL-eindpunt';const endDefinition=document.createElement('dd');endDefinition.append(lklEndNote);namesDialog.append(endHeading,endDefinition);
  const namedAdditions=document.createElement('dl');namedAdditions.innerHTML='<dt>Vergelijk Klein en Groot</dt><dd><button type="button" data-named-lesson="10">H4 · VIJF: Kop A 17/15</button> <button type="button" data-named-lesson="11">ACHT: Romp V 45/48</button></dd><dt>Parallel</dt><dd><button type="button" data-named-intro="3">Parallel · uitleg</button></dd><dt>Aankomsten</dt><dd><button type="button" data-named-lesson="6">Aankomsten op ZUID · detailbeelden per spoor</button></dd><dt>Neuslengte</dt><dd><button type="button" data-named-lesson="7">Neuzen · kort, midden en lang</button></dd><dt>Aanloop</dt><dd>De weg naar een gekozen lijn of naar bal 2, voordat de bijbehorende Neus begint.</dd><dt>BIBU / BUBI</dt><dd><button type="button" data-named-lesson="9" data-named-step="0">BIBU / BUBI · uitleg en sporen</button></dd><dt>Kruis-zones</dt><dd><button type="button" data-named-lesson="3">Kruis-zones · posities en oplossingen</button></dd><dt>Correctie</dt><dd><button type="button" data-named-lesson="5">Correctie · uitleg en voorbeelden</button></dd>';namedAdditions.insertAdjacentHTML('beforeend','<dt id="clockNamesTitle">Klok</dt><dd>Met half, kwart, tien en vijf vóór/over benoem je tussenrichtingen op de stiplijn. Half ZEVEN ligt tussen ZES en ZEVEN. Kwart vóór ZEVEN, tien vóór ZEVEN en vijf vóór ZEVEN liggen steeds dichter bij ZEVEN. Kwart over ZEVEN, tien over ZEVEN en vijf over ZEVEN liggen aan de andere kant; half ACHT ligt tussen ZEVEN en ACHT. Je gebruikt deze richtnamen in de Waaier en bij Correctie.</dd>');namesDialog.append(namedAdditions);
  const nameDefinitions=new Map([...namesDialog.querySelectorAll('dt')].map(term=>[term.textContent,{term,description:term.nextElementSibling}]));for(const [name,entry]of nameDefinitions)if(['Kop','Nek','Been','Patroon','LKL','Spoor','Rood','Aanloop'].includes(name))entry.term.id='courseName'+name;
  const nameGroups=[
    {chapter:1,title:'H1 · Herkennen',groups:[{title:'Basisbegrippen',terms:['Waaier','Patroon','LKL','Spoor','Rood','Stipwaarden V en A','Raakpunt R']},{title:'Lijnen en Karkas',terms:['Neus','Kop','Nek','Romp','Kruis','Been','Karkas','LKL-eindpunt']}]},
    {chapter:2,title:'H2 · Kiezen',groups:[{terms:['Parallel','Aankomsten','Neuslengte','Aanloop','Kruis-zones','BIBU / BUBI']}]},
    {chapter:3,title:'H3 · Correctie',groups:[{terms:['Correctie','Klok']}]},
    {chapter:4,title:'H4 · Vergelijk Klein en Groot',groups:[{terms:['Vergelijk Klein en Groot']}]}
  ];
  const playerNameGroups=[
    {title:'Aan tafel',groups:[{terms:['Rood','Romp','Karkas','Neus','Aanloop']}]},
    {title:'Spoor kiezen',groups:[{terms:['Patroon','Spoor','Parallel','Aankomsten','Neuslengte','Kruis-zones','BIBU / BUBI']}]},
    {title:'Bijsturen',groups:[{terms:['Correctie','Klok']}]},
    {title:'Overige begrippen',groups:[{terms:['Waaier','LKL','Stipwaarden V en A','Raakpunt R','Kop','Nek','Kruis','Been','LKL-eindpunt']}]}
  ];
  let namesView='course';try{const saved=localStorage.getItem('3b-names-view-v1');if(['course','player','alpha'].includes(saved))namesView=saved;}catch(_){}
  const namesViewDescription=namesDialog.querySelector(':scope > p'),namesViewNav=document.createElement('nav');namesViewNav.id='namesViewNav';namesViewNav.setAttribute('aria-label','Volgorde van namen');namesViewDescription.after(namesViewNav);
  const namesBody=document.createElement('div');namesBody.id='namesDefinitions';namesDialog.append(namesBody);
  function renderNamesView(){
    namesBody.replaceChildren();namesViewNav.replaceChildren();namesDialog.dataset.namesView=namesView;
    namesViewDescription.textContent={course:'Begrippen in de volgorde van de cursus.',player:'Vanuit de ligging aan tafel.',alpha:'Begrippen op alfabet.'}[namesView];
    for(const [view,label]of [['course','Cursus'],['player','Speler'],['alpha','A–Z']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.namesView=view;button.setAttribute('aria-pressed',String(view===namesView));button.onclick=()=>{namesView=view;try{localStorage.setItem('3b-names-view-v1',view);}catch(_){}renderNamesView();namesDialog.scrollTop=0;};namesViewNav.append(button);}
    const groups=namesView==='course'?nameGroups:namesView==='player'?playerNameGroups:[{groups:[{terms:[...nameDefinitions.keys()].sort((a,b)=>a.localeCompare(b,'nl',{sensitivity:'base'}))}]}];
    for(const group of groups){const section=document.createElement('section');if(group.chapter)section.dataset.namesChapter=group.chapter;if(group.title){const heading=document.createElement('h3');heading.textContent=group.title;section.append(heading);}for(const list of group.groups){if(list.title){const subheading=document.createElement('h4');subheading.textContent=list.title;section.append(subheading);}const dl=document.createElement('dl');for(const name of list.terms){const entry=nameDefinitions.get(name);if(entry)dl.append(entry.term,entry.description);}section.append(dl);}namesBody.append(section);}
    for(const dl of namesDialog.querySelectorAll(':scope > dl'))if(!dl.children.length)dl.remove();
  }
  renderNamesView();
  const namesContentsButton=document.createElement('button');namesContentsButton.type='button';namesContentsButton.id='namesToContents';namesContentsButton.textContent='Cursus · inhoudsopgave';namesContentsButton.onclick=()=>{namesDialog.close();document.getElementById('meetsysteemIntro')?.close();openCourseContents();};namesDialog.append(namesContentsButton);
  const oldNamesEntry=contentsDialog.querySelector('[data-course-names]');if(oldNamesEntry)oldNamesEntry.onclick=()=>{contentsDialog.close();namesDialog.showModal();namesDialog.scrollTop=0;};
  namesDialog.querySelectorAll('[data-named-lesson]').forEach(button=>button.onclick=()=>{namesDialog.close();openReferenceLesson(Number(button.dataset.namedLesson));if(button.dataset.namedStep){index=Math.min(Number(button.dataset.namedStep),totalSteps()-1);data=readLessonData();render();}});for(const button of namesDialog.querySelectorAll('[data-named-intro]'))button.onclick=()=>{namesDialog.close();systemIntro.open({at:Number(button.dataset.namedIntro)||0});};for(const button of namesDialog.querySelectorAll('[data-named-line]'))button.onclick=()=>{namesDialog.close();openReferenceLesson(activeCourse==='VIJF'?0:12);index=button.dataset.namedLine==='romp'?(activeCourse==='VIJF'?3:1):(activeCourse==='VIJF'?4:2);data=readLessonData();render();};
  document.body.append(namesDialog);namesDialog.querySelector('#closeTableNames').onclick=()=>namesDialog.close();
  const systemDialog=document.createElement('dialog');systemDialog.id='systemGuideDialog';systemDialog.setAttribute('aria-labelledby','systemGuideTitle');systemDialog.innerHTML='<header><h2 id="systemGuideTitle">Meetsysteem</h2><button type="button" id="closeSystemGuide" aria-label="Meetsysteem sluiten">×</button></header><section class="system-guide-content">'+(window.THREEB_SYSTEM_GUIDE_HTML||'').replace(/^<h1>.*?<\/h1>\s*/,'')+'</section>';document.body.append(systemDialog);systemDialog.querySelector('#closeSystemGuide').onclick=()=>systemDialog.close();
  for(const link of systemDialog.querySelectorAll('[data-system-lesson]')){link.href=courseUrl(activeCourse,Number(link.dataset.systemLesson),{stap:Number(link.dataset.systemStep)||0});link.onclick=event=>{if(event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();systemDialog.close();openExplanationLesson(Number(link.dataset.systemLesson),Number(link.dataset.systemStep)||0);};}const systemHome=systemDialog.querySelector('[data-system-home]');systemHome.href=courseUrl(activeCourse);systemHome.textContent='Cursus '+activeCourse;
  function openExplanationLesson(number,step=0){const intro=systemIntro.dialog?.open?systemIntro.dialog:document.getElementById('meetsysteemIntro');if(intro?.open){const isPhased=intro.id==='meetbasisIntro',back=isPhased?null:{at:Number(intro.dataset.step)||0,parallel:true};systemIntro.pause();intro.close();d.addEventListener('close',()=>queueMicrotask(()=>{if(isPhased){if(!intro.open)intro.showModal();}else systemIntro.open(back);}),{once:true});}openReferenceLesson(number);if(lesson===number){index=Math.min(step,totalSteps()-1);data=readLessonData();render();}}
  document.addEventListener('click',event=>{const link=event.target.closest?.('a[data-explanation-lesson]');if(!link||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();openExplanationLesson(Number(link.dataset.explanationLesson));});
  window.openThreeBMeetsysteem=()=>{if(systemDialog.open)return;stop();systemIntro?.pause();if(d.open&&lesson===0)$('lklRoll').textContent='Verder rollen';document.getElementById('cleanConfigDialog')?.close();systemDialog.showModal();systemDialog.scrollTop=0;};
  const systemButton=document.createElement('button');systemButton.id='lklSystemGuide';systemButton.type='button';systemButton.textContent='Meetsysteem';systemButton.onclick=window.openThreeBMeetsysteem;progressRow.after(systemButton);const courseNamesButton=document.createElement('button');courseNamesButton.id='lklCourseNames';courseNamesButton.type='button';courseNamesButton.textContent='Namen';courseNamesButton.onclick=()=>{if(!namesDialog.open)namesDialog.showModal();namesDialog.scrollTop=0;};systemButton.after(courseNamesButton);

  const namesButton=document.createElement('button');namesButton.id='lklOutlineToggle';namesButton.type='button';namesButton.textContent='Namen';namesButton.title='Namen · begrippen';namesButton.setAttribute('aria-label','Namen · begrippen');namesButton.onclick=()=>{document.getElementById('cleanConfigDialog')?.close();if(!namesDialog.open)namesDialog.showModal();namesDialog.scrollTop=0;};document.getElementById('levelLklCourse').after(namesButton);
  const namesStyle=document.createElement('style');namesStyle.textContent='#tableNamesDialog{box-sizing:border-box;width:min(600px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:16px;border:2px solid #176f4f;border-radius:10px;background:#faf8ef;color:#173b30;font:16px/1.5 system-ui;overflow:auto}#tableNamesDialog::backdrop{background:#0006}#tableNamesDialog header{position:sticky;top:-16px;z-index:1;background:#faf8ef;display:flex;align-items:center;justify-content:space-between;gap:12px}#tableNamesDialog h2{font-size:21px;margin:0}#tableNamesDialog button{min-width:44px;min-height:44px;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30;font:inherit}#tableNamesDialog dt{font-weight:750;margin-top:10px}#tableNamesDialog dd{margin:0 0 8px}';namesStyle.textContent=namesStyle.textContent.replaceAll('#tableNamesDialog',':is(#tableNamesDialog,#systemGuideDialog,#courseContentsDialog,#referenceContentsDialog)')+'#lklLesson1 :is(#lklSystemGuide,#lklCourseNames){display:inline-flex;align-items:center;min-height:44px;margin:0;padding:0 2px;border:0;background:transparent;color:#176f4f;font-size:15px;text-decoration:underline}';namesStyle.textContent+='#courseContentsDialog nav{display:grid;gap:8px;margin-top:12px}#courseContentsDialog nav button{width:100%;text-align:left;padding:8px 12px;white-space:normal}#courseContentsDialog nav button[hidden]{display:none}#courseContentsDialog .course-chapter,#courseContentsDialog #courseLater{display:grid;gap:8px}#courseContentsDialog summary{box-sizing:border-box;min-height:48px;padding:10px 12px;border:1px solid #78988b;border-radius:6px;background:#e4eee6;font-weight:700;cursor:pointer}#courseContentsDialog details>button{margin:6px 0 0}#courseContentsDialog nav h3{font-size:17px;line-height:1.35;margin:8px 0 0}#courseContentsDialog [data-course-lesson="2"],#courseContentsDialog [data-course-lesson="5"],#courseContentsDialog [data-course-lesson="4"]{font-weight:700;margin-top:4px}#courseContentsDialog [data-course-bibu]{font-size:14px;padding-left:24px}';document.head.append(namesStyle);

  // Register every named screen here; prose links share these destinations.
  const namedScreens=[
    {names:['Klok','kloktaal','richtnamen'],section:'clockNamesTitle'},
    {names:['Kruis-zones'],lesson:3},{names:['Karkas'],lesson:8},{names:['Neuslengte','Neuszone','Neuszones','Neuzen','Neus'],lesson:7},
    {names:['De Parallel van VIJF','Parallel'],lesson:2},{names:['Aankomsten','Aankomst'],lesson:6},{names:['Correctie'],lesson:5},
    {names:['Vergelijk Klein en Groot'],lesson:10},{names:['Via bal 2'],lesson:4},{names:['BIBU / BUBI','BIBU/BUBI','BUBI'],lesson:9},{names:['BIBU'],lesson:9,course:'ZEVEN'},
    {names:['Kop'],...(activeCourse==='VIJF'?{lesson:0,step:1}:{section:'courseNameKop'})},{names:['Nek'],...(activeCourse==='VIJF'?{lesson:0,step:2}:{section:'courseNameNek'})},{names:['Romp'],lesson:activeCourse==='VIJF'?0:12,step:activeCourse==='VIJF'?3:1},{names:['Kruis'],lesson:activeCourse==='VIJF'?0:12,step:activeCourse==='VIJF'?4:2},{names:['Been'],...(activeCourse==='VIJF'?{lesson:0,step:5}:{section:'courseNameBeen'})},
    {names:['VIER'],lesson:12,course:'VIER'},{names:['VIJF'],lesson:0},{names:['ZES'],lesson:12,course:'ZES'},{names:['ZEVEN'],lesson:12,course:'ZEVEN'},{names:['ACHT'],lesson:12,course:'ACHT'},
    ...['Patroon','LKL','Spoor','Rood','Aanloop'].map(name=>({names:[name],section:'courseName'+name})),
    {names:['Waaier'],intro:true,at:2},{names:['Stipwaarden V en A','Stipwaarden','stiplijnwaarde','Raakpunt R'],lesson:13}
  ];
  const namedTargets=new Map(namedScreens.flatMap(target=>target.names.map(name=>[name.toLocaleLowerCase('nl'),target])));
  const escapedNames=[...namedTargets.keys()].sort((a,b)=>b.length-a.length);
  const namedPattern=new RegExp('(?<![A-Za-zÀ-ÖØ-öø-ÿ0-9_+−-])('+escapedNames.join('|')+')(?![A-Za-zÀ-ÖØ-öø-ÿ0-9_+−-])','giu');
  function visitNamedScreen(target){if(target.course&&target.course!==activeCourse){location.assign(courseUrl(target.course,target.lesson));return;}if(target.lesson!==undefined&&!isReferenceLesson(target.lesson)&&!courseOrder.includes(target.lesson)&&!(target.lesson===4&&activeCourse==='VIJF')){location.assign(courseUrl(lessonCourse(target.lesson),target.lesson));return;}if(target.section){if(!namesDialog.open)namesDialog.showModal();requestAnimationFrame(()=>document.getElementById(target.section)?.scrollIntoView({block:'start'}));return;}for(const modal of [namesDialog,systemDialog,contentsDialog])if(modal.open)modal.close();document.getElementById('meetsysteemIntro')?.close();if(target.intro){if(d.open)d.close();systemIntro?.open({at:target.at||0});return;}openReferenceLesson(target.lesson);if(target.step){index=Math.min(target.step,totalSteps()-1);data=readLessonData();render();}}
  function linkNamedTerms(root){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes){const parent=node.parentElement;if(!parent||!parent.closest('p,li,dt,dd')||parent.closest('a,button,svg,script,style,textarea,select,[contenteditable]'))continue;
      const text=node.textContent;namedPattern.lastIndex=0;const matches=[...text.matchAll(namedPattern)];if(!matches.length)continue;const fragment=document.createDocumentFragment();let from=0,changed=false;
      for(const match of matches){const target=namedTargets.get(match[0].toLocaleLowerCase('nl'));if(!target)continue;if(target.section&&(parent.closest('dt')?.id===target.section||parent.closest('dd')?.previousElementSibling?.id===target.section))continue;if(['VIER','VIJF','ZES','ZEVEN','ACHT'].includes(match[0].toUpperCase())&&match[0]!==match[0].toUpperCase())continue;if(parent.closest('#lklLesson1')&&target.lesson===lesson&&(target.step||0)===index)continue;
        fragment.append(document.createTextNode(text.slice(from,match.index)));const a=document.createElement('a');a.className='course-name-link';a.textContent=match[0];a.dataset.namedScreen=target.section?'klok':target.intro?'waaier':target.url?'stipwaarden':String(target.lesson);
        a.setAttribute('href',target.url||(target.section?'?cursus=klok':target.intro?'?cursus=waaier':'?cursus=les&les='+target.lesson+'&stap='+(target.step||0)));
        if(target.url){a.target='_blank';a.rel='noopener';}else a.onclick=event=>{if(event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();visitNamedScreen(target);};
        fragment.append(a);from=match.index+match[0].length;changed=true;
      }
      if(changed){fragment.append(document.createTextNode(text.slice(from)));node.replaceWith(fragment);}
    }
  }
  // Older cards keep their diagrams and personal edits, but share the current explanation homes.
  const legacyHelp={
    'lesson-five-goal':{text:'Volg de speelbal. Kies Aanleg om jouw tafel in te stellen.',name:'Karkas'},
    'lesson-framework':{text:'Zoek Rood op de Romp; bekijk daarna de bijbehorende Neus.',name:'Karkas'},
    'lesson-record-body':{text:'Noteer de V en A van jouw gespeelde Romp.',name:'Stipwaarden'},
    'diamond-lines':{text:'Bekijk de stiplijnen rond de tafel.',name:'Stipwaarden'},
    'av':{text:'Bekijk de waarden bij de gekozen lijn.',name:'Stipwaarden'},
    'parallel-first-goal':{text:'Vergelijk VIJF+1 met VIJF. Het dunne spoor blijft als referentie staan.',name:'Parallel'},
    'lesson-waaier':{text:'Probeer het basisspoor, de HALF-stand en het volgende spoor.',name:'Waaier'},
    'lesson-minus-start-plus':{text:'Vergelijk de +/−-standen met het basisspoor.',name:'BIBU / BUBI'}
  };
  window.ThreeBLegacyExplanation=key=>legacyHelp[key]||null;
  window.ThreeBOpenNamedExplanation=name=>{const alias={stiplijn:'Stipwaarden',v:'Stipwaarden',a:'Stipwaarden'}[name]||name,target=namedTargets.get(alias.toLocaleLowerCase('nl'));if(!target)return false;document.getElementById('courseGlossary')?.close();const card=document.getElementById('explanationCarousel');if(target.lesson!==undefined&&card&&!card.hidden)d.addEventListener('close',()=>queueMicrotask(()=>document.getElementById('openLklReferences')?.click()),{once:true});visitNamedScreen(target);return true;};
  window.ThreeBLinkNamedTerms=linkNamedTerms;linkNamedTerms(namesDialog);linkNamedTerms(systemDialog);
  namesStyle.textContent+='#clockNamesTitle{scroll-margin-top:112px}#namesViewNav{display:flex;gap:6px;position:sticky;top:44px;z-index:1;background:#faf8ef;padding:6px 0}#namesViewNav button{padding:6px 12px}#namesViewNav [aria-pressed=true]{background:#173b30;color:white}.course-name-link{color:#176f4f;text-decoration:underline;text-underline-offset:2px;cursor:pointer}.course-name-link:focus-visible{outline:2px solid #176f4f;outline-offset:2px}';
  namesStyle.textContent+='#referenceTopics{display:flex;gap:8px;flex-wrap:wrap}#referenceTopics>a,#referenceTopics>button,[data-bochtjes-entry=course]{display:inline-flex;align-items:center;box-sizing:border-box;min-height:44px;padding:8px 12px;margin:6px 0;border:1px solid #78988b;border-radius:7px;font:inherit;background:white;color:#173b30;text-decoration:none}#referenceContentsDialog details{margin:8px 0}#referenceContentsDialog summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700}#referenceContentsDialog details>button{display:block;width:100%;margin:6px 0;text-align:left;padding:8px 12px}';const referenceContents=document.createElement('dialog');referenceContents.id='referenceContentsDialog';referenceContents.setAttribute('aria-labelledby','referenceContentsTitle');referenceContents.innerHTML='<header><h2 id="referenceContentsTitle">Uitleg · hoofdstukken</h2><button type="button" id="closeReferenceContents">×</button></header>'+courseChapters.slice().sort((a,b)=>a.number-b.number).map(chapter=>'<details data-reference-chapter="'+chapter.number+'"'+(chapter.number===1?' open':'')+'><summary>H'+chapter.number+' · '+chapter.title+'</summary>'+(chapter.number===1?'<button type="button" id="referenceMeetsysteem">Meetsysteem · hoe meet je?</button>':'')+chapter.lessons.map(n=>'<button type="button" data-reference-lesson="'+n+'">'+plainLessonTitle(lessons[n].title)+'</button>').join('')+'</details>').join('')+'<details data-reference-chapter="7"><summary>H7 · Namen</summary><div id="referenceNames"></div></details>'+'<details data-reference-chapter="8"><summary>H8 · Kop A — waarom meten?</summary><a href="doc/kop-a.html?v=v208-r214" target="_blank" rel="noopener">Kop A · in opbouw</a></details>'+'<details data-reference-chapter="9"><summary>H9 · Werken met de profielmal</summary><a href="doc/profielmal.html?v=v208-r214" target="_blank" rel="noopener">Werken met de profielmal · volgt nog</a></details>'+'<details data-reference-chapter="10"><summary>H10 · LKL-tempo en lijnmodel</summary><a href="doc/lkl-tempo.html?v=v208-r214" target="_blank" rel="noopener">Afstoot tot hoogstens half Been</a></details>';document.body.append(referenceContents);const topics=document.createElement('nav');topics.id='referenceTopics';topics.setAttribute('aria-label','Onderwerpen');topics.innerHTML='<button type="button" id="referencePatterns">Patrooncursussen</button><a id="referencePatternPlay" href="doc/patronen-vrij-spel.html?v=v208-r214" target="_blank" rel="noopener">Patronen / Vrij spel</a>'+(showKruinTopics?'<a data-bochtjes-entry="reference" href="doc/bochtjes.html?v=v208-r214&amp;owner=kruin" target="_blank" rel="noopener">Bochtjes</a>':'');referenceContents.querySelector('header').after(topics);topics.querySelector('button').onclick=()=>{referenceContents.close();openCourseContents();};referenceContents.querySelector('#closeReferenceContents').onclick=()=>referenceContents.close();referenceContents.querySelector('#referenceMeetsysteem')?.addEventListener('click',()=>{referenceContents.close();window.openThreeBMeetsysteem();});for(const button of referenceContents.querySelectorAll('[data-reference-lesson]'))button.onclick=()=>{referenceContents.close();openReferenceLesson(Number(button.dataset.referenceLesson));};window.openThreeBReferenceContents=()=>{document.getElementById('cleanConfigDialog')?.close();if(!referenceContents.open)referenceContents.showModal();};referenceContents.querySelector('#referenceNames').append(namesButton);systemDialog.querySelector('#systemGuideTitle').textContent='H1 · Meetsysteem';namesDialog.querySelector('#tableNamesTitle').textContent='H7 · Namen';
  namesStyle.textContent+='#referenceContentsDialog{box-sizing:border-box;width:min(680px,calc(100dvw - 16px));max-height:calc(100dvh - 16px);overflow:auto;padding:16px;border:2px solid #176f4f;border-radius:12px;background:#faf8ef;color:#173b30;font:16px/1.45 system-ui}#referenceContentsDialog header{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-16px;background:#faf8ef;z-index:1}#referenceContentsDialog h2{font-size:20px}#referenceContentsDialog button{display:block;min-height:44px;margin:6px 0;padding:8px 12px;font:inherit;color:inherit;background:white;border:1px solid #78988b;border-radius:7px}#referenceContentsDialog summary{min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer}';
  for(const id of ['chooseLklCourse','menuLklCourse','levelLklCourse'])document.getElementById(id).onclick=startCourse;for(const id of ['chooseLklPractice','menuLklPractice','levelLklPractice'])document.getElementById(id).onclick=independent;
  const legacy=document.getElementById('openExplanation');legacy?.addEventListener('click',e=>{if(reference)return;e.preventDefault();e.stopImmediatePropagation();adapter.prepareCourseReference?.();reference=true;try{legacy.click();}finally{reference=false;}},true);chooser.querySelector('#closeLklUseChoice').onclick=()=>chooser.close();chooser.querySelector('#openLklReferences').onclick=()=>{chooser.close();adapter.prepareCourseReference?.();reference=true;try{legacy.click();}finally{reference=false;}};
  const entryParams=new URLSearchParams(location.search),directTable=!!window.THREEB_PHONE_VIEW_APPLIED||entryParams.get('entry')==='table'||entryParams.get('demo')==='1'||entryParams.get('cursus')==='bandstoten'||entryParams.get('cursus')==='verkorte-vierbander'||entryParams.has('bandstoot')||entryParams.has('editor')||entryParams.has('meten')||entryParams.has('pattern')||entryParams.has('testUser');
  try{const originalCheckpoint=localStorage.getItem(checkpointKey+':'+activeCourse)||localStorage.getItem(checkpointKey);let saved=JSON.parse(originalCheckpoint);if(saved){if(adapter.courseTrackKeys().includes(saved.comparisonTrack))comparisonTrack=saved.comparisonTrack;if(adapter.courseTrackKeys().includes(saved.measurementTrack))measurementTracks[0]=saved.measurementTrack;measurementSource=saved.measurementSource==='kruin'?'kruin':'own';together.open=saved.together===true;for(const item of Array.isArray(saved.southReviews)?saved.southReviews:[])if(/^(klein|groot):(VIJF|VIER|ZES|ZEVEN|ACHT)$/.test(item?.key)&&typeof item.signature==='string'){southChecked.add(item.key);southReviewSignatures.set(item.key,item.signature);}}if(saved&&activeCourse==='VIJF'&&(!saved.course||saved.course===activeCourse)&&!saved.practiceFlowVersion&&([3,5,7,10].includes(saved.lesson)||saved.lesson===14&&saved.index>=4)){const stamp=new Date().toLocaleString('sv-SE',{timeZone:'Europe/Amsterdam'}).replace(/[ :]/g,'-'),table=adapter.tableTextSettings?.().courseTable||'klein';localStorage.setItem(checkpointKey+':reserve-'+stamp+'-'+table+'-VIJF-v208-r151-voor-v208-r152',originalCheckpoint);saved={...saved,practiceFlowVersion:1,lesson:saved.lesson===14?2:6,index:0,track:saved.lesson===14?(saved.track||'VIJF+1'):'VIJF',fraction:0,view:'lesson'};localStorage.setItem(checkpointKey+':'+activeCourse,JSON.stringify(saved));queueMicrotask(()=>window.ThreeBVersionSafety?.notify?.('VIJF is gefaseerd. Je oude lespositie is als lokale reservekopie bewaard; je meetwaarden blijven behouden. Verdieping staat bij Uitleg.'));}
if(saved?.lesson===8&&activeCourse==='VIJF'&&(!saved.course||saved.course===activeCourse)){const stamp=new Date().toLocaleString('sv-SE',{timeZone:'Europe/Amsterdam'}).replace(/[ :]/g,'-')+'-'+crypto.randomUUID().slice(0,8),table=adapter.tableTextSettings?.().courseTable||'klein';localStorage.setItem(checkpointKey+':reserve-'+stamp+'-'+table+'-'+activeCourse+'-voor-v208-r130-Karkas',originalCheckpoint);saved={...saved,lesson:2,index:0,track:'VIJF',checked:false,overview:false,fraction:0,view:'lesson'};localStorage.setItem(checkpointKey+':'+activeCourse,JSON.stringify(saved));queueMicrotask(()=>window.ThreeBVersionSafety?.notify?.('Karkas staat nu bij Uitleg → H1. Je vervolgt de cursus bij Parallel. Je oude lespositie is lokaal als reservekopie bewaard; je meetgegevens zijn behouden.'));}if(saved&&courseOrder.includes(saved.lesson)&&(!saved.course||saved.course===activeCourse)&&Number.isInteger(saved.lesson)&&saved.lesson>=0&&saved.lesson<lessons.length&&Number.isInteger(saved.index)&&saved.index>=0&&saved.index<Math.max(crossTracks.length,parallelStepCount(),correctionCases.length,saved.lesson===5?29:0)){if(saved.correctionChoice&&correctionPatternNames.includes(saved.correctionChoice.pattern)&&['fixed','custom','random'].includes(saved.correctionChoice.mode)&&Number.isInteger(saved.correctionChoice.offset)&&Math.abs(saved.correctionChoice.offset)<=3&&['kort','midden','lang'].includes(saved.correctionChoice.lengthKind))correctionChoice={...saved.correctionChoice};else if(saved.lesson===5&&saved.track?.startsWith('ZES'))correctionChoice.pattern='ZES';for(const [key,value]of Object.entries(saved.correctionStages||{}))if(Number.isInteger(value)&&value>=0&&value<=4)correctionStages[key]=value;for(const [key,value]of Object.entries(saved.clockDirections||{}))if([-1,1].includes(value))correctionClockDirections[key]=value;correctionClockMinutes=[30,15,10,5].includes(saved.clockMinutes)?saved.clockMinutes:30;for(const example of correctionNoseCases){if([-1,1].includes(saved.clockDirections?.[example.track]))correctionClockDirections[example.track]=saved.clockDirections[example.track];if(typeof saved.correctionRevealed?.[example.track]==='boolean')correctionRevealed[example.track]=saved.correctionRevealed[example.track];correctionRompShown[example.track]=Boolean(saved.correctionRompShown?.[example.track]||correctionRevealed[example.track]);correctionStages[example.track]=Number.isInteger(saved.correctionStages?.[example.track])&&saved.correctionStages[example.track]>=0&&saved.correctionStages[example.track]<=4?saved.correctionStages[example.track]:correctionRevealed[example.track]?4:correctionRompShown[example.track]?1:0;}correctionChoice.pattern=activeCourse;lesson=saved.lesson===5&&bibuExamples.some(example=>example.track===saved.track)?9:saved.lesson===2&&saved.overview?6:saved.lesson;index=lesson===14?Math.min(measurementTracks.length*4-1,saved.index):lesson===9?Math.max(0,bibuExamples.findIndex(example=>example.track===saved.track)):lesson===8?Math.min(karkasExamples.length-1,saved.index):lesson===6?(activeCourse==='VIJF'?(saved.vijfSouthSteps?Math.min(vijfSouthSteps.length-1,saved.index):0):Math.min(Math.max(0,southArrivals().length-1),saved.index)):lesson===7?Math.min(2,saved.index):lesson===5?(correctionChoice.mode==='fixed'?Math.min(1,saved.index):0):lesson===1?Math.min(3,saved.index):lesson===2?(saved.track?saved.overview?parallelTracks.length:briefPatterns.includes(saved.track)?parallelTracks.length+briefPatterns.indexOf(saved.track):Math.max(0,parallelTracks.indexOf(saved.track)):saved.index===4?parallelTracks.length:parallelTracks.indexOf(['VIJF-1','VIJF+1','VIJF+2','VIJF+3'][saved.index]||'VIJF')):lesson===3?Math.min(crossTracks.length-1,saved.index):Math.min(order.length-1,saved.index);parallelView=['whole','framework','arrivals'].includes(saved.parallelView)?saved.parallelView:'whole';checked=Boolean(saved.checked);startedCourse=true;progress=Number.isFinite(saved.fraction)?Math.max(0,Math.min(1,saved.fraction)):0;if(window.THREEB_PHONE_VIEW_APPLIED){saved.view='normal';localStorage.setItem(checkpointKey,JSON.stringify(saved));}restoreTable=saved.view==='table';bridgeVisible=restoreTable;}}catch(_){}checkpointReady=true;delete window.THREEB_PHONE_VIEW_APPLIED;setBridge();
  setMode('practice');delete window.THREEB_CHOOSE_USAGE_ON_START;
  correctionChoice.pattern=activeCourse;
  const directContents=new URLSearchParams(location.search).get('cursus')==='inhoud';
  const directNamedParams=new URLSearchParams(location.search),directNamed=directNamedParams.get('cursus')==='les',directIntro=directNamedParams.get('cursus')==='waaier';
  const directNames=directNamedParams.get('cursus')==='namen';
  const directClock=directNamedParams.get('cursus')==='klok';
  const directKarkas=new URLSearchParams(location.search).get('cursus')==='karkas';
  const directCorrection=new URLSearchParams(location.search).get('h3')==='correctie';
  const directH1=new URLSearchParams(location.search).get('h1')==='romp-kruis'||directCorrection||directKarkas||directNamed||directIntro||directClock||directNames;
  if(directH1){const openDirect=()=>{for(const dialog of [chooser,systemIntro?.dialog])dialog?.close?.();document.getElementById('meetsysteemIntro')?.close();if(directNames){namesDialog.showModal();namesDialog.scrollTop=0;return;}if(directClock){visitNamedScreen({section:'clockNamesTitle'});return;}if(directIntro){if(directNamedParams.has('stap'))systemIntro.open({at:Number(directNamedParams.get('stap'))||0,parallel:directNamedParams.get('parallelIntro')==='1'});else startCourse();return;}if(directNamed){if(!isReferenceLesson(Number(directNamedParams.get('les')))&&!courseAccess(openDirect))return;if(legacyBrief){openLesson(12);return;}const requestedSize=directNamedParams.get('maat');if(directNamedParams.get('kaart')?.startsWith('C')&&['klein','groot'].includes(requestedSize)&&adapter.tableTextSettings?.().courseTable!==requestedSize)window.ThreeBTableText.update({courseTable:requestedSize});let wanted=Number(directNamedParams.get('les'));const legacyStep=Number(directNamedParams.get('stap'));if(wanted===5&&[2,3,27,28].includes(legacyStep)){wanted=9;directNamedParams.set('stap',String(legacyStep===3||legacyStep===28?1:0));}if(Number.isInteger(wanted)&&wanted>=0&&wanted<lessons.length){if(!courseOrder.includes(wanted)&&!isReferenceLesson(wanted)&&!(wanted===4&&activeCourse==='VIJF')&&wanted!==12){location.assign(courseUrl(lessonCourse(wanted),wanted,{stap:directNamedParams.get('stap')||0}));return;}openLesson(wanted);if(wanted===5&&(directNamedParams.has('parallel')||directNamedParams.has('neus'))){const offset=Number(directNamedParams.get('parallel')||0),kind=directNamedParams.get('neus');if(Number.isInteger(offset)&&Math.abs(offset)<=3){correctionChoice.mode='custom';correctionChoice.offset=offset;}if(['kort','midden','lang'].includes(kind))correctionChoice.lengthKind=kind;index=0;resetCorrectionChoice();return;}const step=Number(directNamedParams.get('stap'));if(Number.isInteger(step)&&step>=0){index=Math.min(step,totalSteps()-1);data=readLessonData();render();}}else openCourseContents();return;}if(directKarkas){openLesson(8);return;}if(directCorrection){const params=new URLSearchParams(location.search),base=params.get('patroon')?.toUpperCase(),tip=params.get('tip')==='bibu';if(tip){openBibuExample(Math.max(0,bibuExamples.findIndex(example=>example.base===base)));return;}const maat=params.get('maat');if(params.get('kaart')?.startsWith('H3-')&&['klein','groot'].includes(maat)&&adapter.tableTextSettings?.().courseTable!==maat)window.ThreeBTableText.update({courseTable:maat});openLesson(5);correctionChoice.pattern=correctionPatternNames.includes(base)?base:activeCourse;delete d.dataset.targetTrack;const parallel=params.get('parallel'),length=params.get('neus');if(parallel!==null&&Number.isInteger(Number(parallel))&&Math.abs(Number(parallel))<=3){correctionChoice.mode='custom';correctionChoice.offset=Number(parallel);}if(['kort','midden','lang'].includes(length)){correctionChoice.mode='custom';correctionChoice.lengthKind=length;}if(correctionRedLines.includes(params.get('roodlijn')))correctionChoice.redLine=params.get('roodlijn');const redPercent=params.get('roodpositie');if(redPercent!==null&&Number.isFinite(Number(redPercent))&&Number(redPercent)>=0&&Number(redPercent)<=100)correctionChoice.redPosition=Number(redPercent)/100;index=0;resetCorrectionChoice();if(params.get('random')==='1')randomCorrection();return;}openLesson(3);if(directNamedParams.get('voorbeeld')==='meerdere'){openKzMultiple();return;}document.title=(window.THREEB_TEST_ENVIRONMENT?'TEST · ':'')+'kruis 0.1 · 3B';const wanted=new URLSearchParams(location.search).get('kruis')?.toUpperCase(),at=kzDefinitions.findIndex(d=>d.kruis===wanted);if(at>=0){index=at;data=readLessonData();render();}};requestAnimationFrame(openDirect);}
  if(directContents)requestAnimationFrame(openCourseContents);
  if(!directH1&&!directContents&&adapter.inputOwner?.()!=='kruin'&&!directTable){restoreTable=false;bridgeVisible=false;setBridge();if(new URLSearchParams(location.search).get('online')!=='1'&&!document.getElementById('spoorScreen')?.open)showDemoWelcome();}
  if(!directH1&&!directContents&&restoreTable&&(adapter.inputOwner?.()==='kruin'||window.THREEB_TEST_ENVIRONMENT||window.ThreeBCourseAccess?.allowed()))requestAnimationFrame(()=>{adapter.setCourseScope?.(true,courseScopeTracks());if(validSelection()){try{const fraction=progress;practiceActive=true;data=readLessonData();render();if(lesson===0){progress=fraction;position(progress);}dockCanvas();setBridge();}catch(_){practiceActive=false;setBridge();}}});
};

/* Desktop-only phone viewport; copied measurements, volatile storage, no owner credentials. */
window.installDesktopMobileTest=function(parent){
 if(!(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS)||window.THREEB_DESKTOP_MOBILE_PREVIEW||document.getElementById('desktopMobileTest'))return;
 const button=document.createElement('button');button.id='desktopMobileTest';button.type='button';button.textContent='Mobiele test op desktop';button.className='desktop-mobile-test-entry';document.body.append(button);
 const style=document.createElement('style');style.textContent='#desktopMobileDialog{box-sizing:border-box;padding:12px;border:1px solid #78988b;border-radius:10px;background:#faf8ef;color:#173b30;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);overflow:auto}#desktopMobileDialog::backdrop{background:#0008}#desktopMobileDialog header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;font:16px system-ui}#desktopMobileDialog button{min-width:44px;min-height:44px;padding:8px;font:inherit;border:1px solid #78988b;border-radius:6px;background:white;color:#173b30}#desktopMobileViewport{position:relative;margin:auto;overflow:hidden;background:#704725;border:1px solid #78988b}#desktopMobileViewport iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}#desktopMobileDialog p{margin:8px 0 0;font:13px system-ui}#desktopMobileTest{position:fixed;right:12px;bottom:12px;z-index:250;min-height:44px;padding:9px 14px;border:1px solid #78988b;border-radius:7px;background:#faf8ef;color:#173b30;font:700 15px system-ui}.desktop-mobile-test-entry{min-height:44px}body:has(#lklLesson1[open],#courseContentsDialog[open],#lklUseChoice[open])>#desktopMobileTest{visibility:hidden}@media(max-width:699px),(pointer:coarse){.desktop-mobile-test-entry{display:none!important}}';document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='desktopMobileDialog';dialog.setAttribute('aria-labelledby','desktopMobileTitle');dialog.innerHTML='<header><strong id="desktopMobileTitle">Mobiele test</strong><button id="rotateDesktopMobile" type="button">Liggend</button><button id="closeDesktopMobile" type="button" aria-label="Mobiele test sluiten">×</button></header><div id="desktopMobileViewport"></div><p>Tijdelijke testkopie. Wijzigingen worden niet bewaard. QR blijft de test op je echte telefoon.</p>';document.body.append(dialog);
 let frame=null,landscape=false,snapshot=null;
 window.ThreeBDesktopMobilePreview={get snapshot(){return snapshot;}};
 function fit(){if(!frame)return;const w=landscape?760:390,h=landscape?390:760,scale=Math.min(1,(innerWidth-50)/w,(innerHeight-140)/h);frame.style.width=w+'px';frame.style.height=h+'px';frame.style.transform='scale('+Math.max(.1,scale)+')';const box=document.getElementById('desktopMobileViewport');box.style.width=w*scale+'px';box.style.height=h*scale+'px';document.getElementById('desktopMobileTitle').textContent='Mobiele test · '+(landscape?'Liggend':'Staand');document.getElementById('rotateDesktopMobile').textContent=landscape?'Staand':'Liggend';}
 button.onclick=()=>{if(window.hasThreeBSpoorChanges?.()||window.ThreeBDatabaseWorkspace?.busy){alert('Bewaar eerst je spoorwijzigingen, of kies Herlaad in het Spoorscherm.');return;}snapshot=window.getThreeBMobileTestSnapshot();snapshot.courseProgress={};for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(/^3b-vijf-course-progress-v2(?::(?:VIJF|VIER|ZES|ZEVEN|ACHT))?$/.test(key))snapshot.courseProgress[key]=localStorage.getItem(key);}landscape=false;frame=document.createElement('iframe');frame.id='desktopMobileFrame';frame.title='Actuele tafel in telefoonformaat';const url=new URL('./',location.href);url.searchParams.set('entry','table');url.searchParams.set('mode','user');url.searchParams.set('desktopMobile','1');url.searchParams.set('_preview',Date.now());url.hash='owner=user';const course=document.getElementById('lklLesson1'),contents=document.getElementById('courseContentsDialog'),pattern=course?.dataset.coursePattern||new URLSearchParams(location.search).get('leerspoor')||'VIJF';if(course?.open){const progress=JSON.parse(snapshot.courseProgress['3b-vijf-course-progress-v2:'+pattern]||'null');if(progress){url.searchParams.set('cursus','les');url.searchParams.set('leerspoor',pattern);url.searchParams.set('les',String(progress.lesson));url.searchParams.set('stap',String(progress.index));}}else if(contents?.open){url.searchParams.set('cursus','inhoud');url.searchParams.set('leerspoor',pattern);}const profile=window.ThreeBMeasurementTables?.selected(snapshot.state.courseTable==='groot'?'groot':'klein');if(profile)url.searchParams.set('meetprofiel',profile);frame.src=url;document.getElementById('desktopMobileViewport').replaceChildren(frame);document.getElementById('cleanConfigDialog')?.close();dialog.showModal();fit();};
 for(const [id,target]of [['courseMobileTest','#lklLesson1>header'],['contentsMobileTest','#courseContentsDialog>header'],['choiceMobileTest','#lklUseChoice>header']]){const header=document.querySelector(target);if(!header)continue;const entry=document.createElement('button');entry.id=id;entry.type='button';entry.className='desktop-mobile-test-entry';entry.textContent='Telefoonweergave';entry.setAttribute('aria-label','Huidig scherm bekijken op telefoonformaat');entry.onclick=button.onclick;header.insertBefore(entry,header.lastElementChild);}
 document.getElementById('rotateDesktopMobile').onclick=()=>{landscape=!landscape;fit();};document.getElementById('closeDesktopMobile').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{frame?.remove();frame=null;snapshot=null;});window.addEventListener('resize',fit);
};

/* One entry point; reuse existing controls and their listeners. */
window.installThreeBCleanConfig=function(){
  if(document.getElementById('cleanConfigDialog'))return;
  const get=id=>document.getElementById(id),gear=get('bandMenu');if(!gear)return;
  if((window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS)&&new URLSearchParams(location.hash.slice(1)).get('owner')==='kruin'){
    const addPublication=()=>{const parent=get('databaseWorkspace');if(parent&&!get('openProductionPublication')){const a=document.createElement('a');a.id='openProductionPublication';a.href='publiceer.html#owner=kruin';a.textContent='Publiceer naar productie';a.style.cssText='display:block;padding:12px;margin-top:12px;min-height:44px;box-sizing:border-box;font-weight:700;color:#176f4f';parent.append(a);}};
    addPublication();window.addEventListener('threeb-database-state',addPublication);
  }
  const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch-track-choices',touch);
  const style=document.createElement('style');style.textContent=`
  body.table-only.clean-config.mobile-full-table .drawing{position:fixed!important;inset:auto!important;left:var(--mobile-table-left,0px)!important;top:var(--mobile-table-top,0px)!important;width:var(--mobile-table-width,100vw)!important;height:var(--mobile-table-height,100dvh)!important;min-width:0!important;min-height:0!important}body.clean-config.mobile-full-table #cleanConfigDialog{max-width:calc(var(--mobile-table-width,100vw) - 16px)!important;max-height:calc(var(--mobile-table-height,100dvh) - 16px)!important}body.clean-config.mobile-full-table #onscreenLayout{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important}
  body.clean-config #bandFamily{display:none!important}
  body.clean-config label:has(#trackFamilySelect),body.clean-config label:has(#lineOneMode){display:none!important}
  body.clean-config .band-side{transform:translate(-50%,-50%)!important;height:auto!important;min-height:36px;padding:6px 9px!important}body.clean-config #bandDock,body.clean-config #desktopWorkbench,body.clean-config #databaseMobileToggle{display:none!important}
  body.clean-config #onscreenLayout{padding-top:0!important}
  body.clean-config.test-desktop-workbench .drawing{inset:var(--threeb-test-banner-height,0px) 0 0!important}
  body.clean-config #bandMenu{position:fixed!important;left:var(--config-x,50%)!important;top:var(--config-y,50%)!important;transform:translate(-50%,-50%)!important;width:90px!important;height:44px!important;z-index:2300;font-size:16px;border-radius:22px;cursor:grab;touch-action:none;user-select:none;display:flex;align-items:center;justify-content:center;gap:5px}
  #cleanConfigDialog{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(224px,calc(100vw - 16px));height:fit-content;max-height:calc(100dvh - 16px);padding:6px;z-index:2400;box-shadow:0 3px 12px #0003;border:1px solid #b9b7a7;border-radius:14px;background:#faf9f2;color:#19392e;overflow:auto}
  #cleanConfigDialog:has(#cleanConfigMore[open]){width:min(440px,calc(100vw - 24px))}
  #cleanConfigDialog::backdrop{background:#132c2366}
  #cleanConfigDialog header{cursor:grab;touch-action:none;user-select:none;display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
  #cleanConfigDialog h2,#cleanConfigDialog h3{margin:0;font-size:18px}
  #cleanConfigDialog #cleanConfigCourse>h3{display:none}
  #cleanConfigDialog #cleanConfigTracks{display:grid;gap:6px;margin-bottom:8px}
  #cleanConfigDialog #bandTrack,#cleanConfigDialog #bandLine{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;background:#80582f;border-radius:8px;color:#fff4dd;min-width:0}
  #cleanConfigDialog #bandTrack small,#cleanConfigDialog #bandLine small{font:600 14px system-ui}
  #cleanConfigDialog #bandTrack>span,#cleanConfigDialog #bandLine>span{display:flex;align-items:center;gap:4px;min-width:0}
  #cleanConfigDialog #bandTrack output,#cleanConfigDialog #bandLine output{font:700 16px system-ui;text-align:center;min-width:68px}
  #cleanConfigDialog #bandTrack button,#cleanConfigDialog #bandLine button{width:36px;margin:0;padding:4px;background:#fff7e9;color:#442a13;border:1px solid #c6ab82;border-radius:6px}
  #cleanConfigDialog #levelLklCourse{margin:0;width:100%}
  #cleanConfigDialog #lklOutlineToggle{flex:0 0 100%;width:100%;min-height:28px;margin:0;padding:1px 2px;border:0;background:transparent;color:#173b30;font:12px system-ui;text-decoration:underline}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #lklOutlineToggle{color:white;background:#173b30d9;border-radius:4px}
  #cleanConfigDialog #lklLevelBar{gap:2px!important}
  @media(pointer:coarse){#cleanConfigDialog #lklOutlineToggle{min-height:44px}}
  #cleanConfigDialog #cleanConfigMore>summary{font-size:14px;padding:8px 0;min-height:28px}
  #cleanConfigDialog button,#cleanConfigDialog select{min-height:44px;cursor:pointer}
  #cleanConfigDialog #bandCore{position:static!important;inset:auto!important;transform:none!important;width:100%!important;max-width:none!important;box-sizing:border-box;display:grid!important;grid-template-columns:1fr!important;overflow:visible;gap:8px;margin:0 0 18px}
  #cleanConfigDialog .band-drag-handle,#cleanConfigDialog #bandCore:before,#cleanConfigDialog #bandCore:after{display:none!important}
  #cleanConfigDialog #bandCore .band-step{width:auto!important;min-width:0!important;display:flex!important;justify-content:space-between;align-items:center;padding:0 8px}
  #cleanConfigDialog #bandCore .band-step>span{display:flex;align-items:center;gap:8px}
  #cleanConfigDialog #bandCore select{max-width:240px;min-width:0;width:auto}
  #cleanConfigDialog .central-track-controls>.central-line-select:not(#parallelDisplayControl),#cleanConfigDialog #centralPatternControl,#cleanConfigDialog #centralParallelControl{display:none!important}
  #cleanConfigDialog #lklLevelBar{position:static!important;inset:auto!important;transform:none!important;display:flex!important;flex-wrap:wrap;gap:8px;width:auto!important;min-height:0!important;margin:0;padding:0;background:none;box-shadow:none;border:0}
  #cleanConfigDialog #lklLevelBar strong{display:none}
  #cleanConfigDialog #lklLevelBar button{flex:1}
  #cleanConfigDialog #lklUseStatus{margin:8px 0 16px}
  #cleanConfigDialog #cleanConfigMore>summary{padding:12px 0;font-weight:bold;cursor:pointer}
  #cleanConfigDialog .central-track-controls{position:static!important;inset:auto!important;transform:none!important;width:auto!important;max-height:none!important;display:block!important;pointer-events:auto}
  #cleanConfigDialog .central-track-controls>#lklUseModes,#cleanConfigDialog .selection-menu-header,#cleanConfigDialog #centralTrackControl,#cleanConfigDialog #centralTableControl,#cleanConfigDialog #parallelPartControl{display:none!important}
  #cleanConfigDialog #databaseWorkspace{display:block!important;transform:none!important;position:static!important;width:auto!important;max-height:none!important;box-sizing:border-box;overflow:visible}
  #cleanConfigDialog #menuSettings{margin:8px 0}
  #cleanConfigDialog #bandUndo,#cleanConfigDialog #bandReset,#cleanConfigDialog #bandSave,#cleanConfigDialog #thumbUp{position:static!important;inset:auto!important;transform:none!important;margin:4px}
  #cleanConfigDialog[open]:not(:has(#cleanConfigMore[open])){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 6px}
  #cleanConfigDialog>header{grid-column:1/-1;margin:0;min-height:28px;gap:4px}
  #cleanConfigDialog>header h2{font-size:12px}
  #cleanConfigDialog>header h2::before{content:'⋮⋮';margin-right:5px;font-size:15px}
  #cleanConfigDialog #closeCleanConfig{min-height:28px;height:28px;width:28px;padding:0;margin:0}
  #cleanConfigDialog #cleanConfigTracks{grid-column:1/-1;margin:0}
  #cleanConfigDialog #cleanConfigTracks #bandTrack{padding:0;gap:0;height:46px;min-height:46px;box-sizing:border-box}
  #cleanConfigDialog #cleanConfigTracks #bandTrack small{display:none}
  #cleanConfigDialog #cleanConfigTracks #bandTrack>span{height:44px;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:2px;width:100%}
  #cleanConfigDialog #cleanConfigTracks #bandTrack output{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #cleanConfigDialog #cleanConfigTracks #bandTrack button{width:44px}
  #cleanConfigDialog #cleanConfigCourse{grid-column:1;margin:0}
  #cleanConfigDialog #levelLklCourse{font-size:14px}
  #cleanConfigDialog #cleanConfigMore{grid-column:2;margin:0}
  #cleanConfigDialog #cleanConfigMore>summary{box-sizing:border-box;display:flex;align-items:center;justify-content:center;list-style:none;padding:0!important;min-height:44px;border:1px solid #78988b;border-radius:6px;font:600 13px system-ui;background:white}
  #cleanConfigDialog #cleanConfigMore>summary::-webkit-details-marker{display:none}
  #cleanConfigDialog:has(#cleanConfigMore[open]){padding:12px}
  #cleanConfigDialog:has(#cleanConfigMore[open])>header{margin-bottom:8px}
  #cleanConfigDialog:has(#cleanConfigMore[open]) #cleanConfigTracks{margin-bottom:8px}
  #cleanConfigDialog:has(#cleanConfigMore[open]) #cleanConfigMore>summary{margin:8px 0}
  @media(pointer:coarse){#cleanConfigDialog>header{min-height:44px}#cleanConfigDialog #closeCleanConfig{min-height:44px;height:44px;width:44px}}
  body.clean-config #bandMenu{width:44px!important;height:44px!important;font-size:22px;border-radius:50%;border:1px solid #ffffff55;background:#173b30f5;color:#fffaf0;box-shadow:0 2px 8px #0003}
  body.clean-config #bandMenu:focus-visible{outline:2px solid #f7df98;outline-offset:3px}
  #cleanConfigDialog[open]:not(:has(#cleanConfigMore[open])){display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:6px;box-sizing:border-box;width:208px;max-width:calc(100vw - 16px);padding:8px;border:1px solid #ffffff40;border-radius:12px;background:#173b30f5;color:#fffaf0;box-shadow:0 4px 16px #0003;overflow:hidden}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open]))>header{display:none}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #cleanConfigTracks{grid-column:1/-1;display:block!important;min-width:0;margin:0}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #bandTrack{padding:0;background:none;border-radius:6px;border:1px solid #ffffff35}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #bandTrack>span{grid-template-columns:44px minmax(0,1fr) 44px;gap:0;width:100%}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #bandTrack button{width:44px;min-height:44px;height:44px;padding:0;border:0;background:transparent;color:inherit;font-size:20px}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #bandTrack output{min-width:0;font-size:15px;color:inherit}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #cleanConfigCourse{grid-column:1;min-width:0;margin:0}
  #cleanConfigDialog #cleanConfigCourse #lklLevelBar{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px!important}
  #cleanConfigDialog #cleanConfigCourse #lklLevelBar>button{box-sizing:border-box;min-width:0;width:100%;height:44px;min-height:44px;margin:0;padding:4px;border:1px solid #78988b;border-radius:6px;background:transparent;font:14px system-ui;text-decoration:none;white-space:nowrap}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #cleanConfigCourse #lklLevelBar>button{color:#fffaf0;border-color:#ffffff35}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #cleanConfigMore{grid-column:2;min-width:0;width:44px;margin:0}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #cleanConfigMore>summary{box-sizing:border-box;height:44px;min-height:44px;margin:0;padding:0!important;border:1px solid #ffffff35;border-radius:6px;background:transparent;color:inherit;font-size:0}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #cleanConfigMore>summary::after{content:'⚙';font-size:21px}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) button:hover,#cleanConfigDialog:not(:has(#cleanConfigMore[open])) summary:hover{background:#ffffff18!important}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) button:focus-visible,#cleanConfigDialog:not(:has(#cleanConfigMore[open])) summary:focus-visible{outline:2px solid #f7df98;outline-offset:1px}
  #cleanConfigDialog:has(#cleanConfigMore[open]){background:#faf9f2;border:1px solid #b9b7a7;box-shadow:0 3px 12px #0003}
  #cleanConfigDialog #tableSystemGuide{grid-column:1/-1;min-height:44px;margin:0;padding:6px 10px;border:1px solid #78988b;border-radius:6px;background:transparent;font:14px system-ui;color:#173b30}
  #cleanConfigDialog:not(:has(#cleanConfigMore[open])) #tableSystemGuide{border-color:#ffffff35;color:#fffaf0}
  #cleanConfigDialog #cleanConfigMore[open]>summary{display:none}
  #cleanConfigDialog:has(#cleanConfigMore[open]) #cleanConfigTitle{font-size:18px}
  #cleanConfigDialog:has(#cleanConfigMore[open]) #closeCleanConfig{min-width:44px;width:44px;min-height:44px;font-size:22px}

  #cleanConfigDialog[open]{display:flex!important;flex-direction:column;gap:8px;overflow:auto!important}
  #cleanConfigDialog[open]:not(:has(#cleanConfigMore[open])){width:min(280px,calc(100vw - 16px))}
  #cleanConfigDialog[open]>header{display:flex!important;margin:0;min-height:32px}
  #cleanConfigDialog #cleanConfigCourse>h3{display:block;font-size:13px;margin:2px 0 6px}
  #cleanConfigDialog #cleanConfigCourse #lklLevelBar{display:flex!important;flex-direction:column;gap:6px!important}
  #cleanConfigDialog #cleanConfigWork{display:grid;gap:4px;padding-bottom:6px;border-bottom:1px solid #ffffff40}
  #cleanConfigDialog #cleanConfigWork[hidden]{display:none!important}
  #cleanConfigDialog #cleanConfigExplanation #tableSystemGuide{width:100%;margin:0;min-height:44px;text-align:center;font:600 15px system-ui}
  #cleanConfigDialog #cleanConfigMore{width:100%!important}
  #cleanConfigDialog #cleanConfigMore>summary{display:flex!important;width:100%;min-height:44px;font:600 15px system-ui!important;padding:8px!important;color:inherit;background:transparent}
  #cleanConfigDialog #cleanConfigMore>summary::after{content:none!important}
  #cleanConfigDialog #cleanConfigCourse #lklLevelBar>button{white-space:normal;height:auto;min-height:44px}
  `;document.head.append(style);
  const dialog=document.createElement('dialog');dialog.id='cleanConfigDialog';dialog.setAttribute('aria-label','Spoor en cursus');dialog.innerHTML='<header><h2 id="cleanConfigTitle" aria-label="Bediening verslepen">Tafel</h2><button type="button" id="closeCleanConfig" aria-label="Menu sluiten">×</button></header><section id="cleanConfigWork" aria-label="Huidige lijn bewerken"></section><section id="cleanConfigTracks" aria-label="Spoor"></section><section id="cleanConfigCourse" aria-label="Cursus"><h3>Cursus · lessen</h3></section><section id="cleanConfigExplanation" aria-label="Uitleg"><button type="button" id="tableSystemGuide">Uitleg · hoofdstukken</button></section><details id="cleanConfigMore"><summary>Instellingen</summary><div id="cleanConfigSettings"><details id="generalDisplayConfig"><summary>Tafel en weergave</summary><div id="generalDisplaySettings"></div></details><details id="generalMeasureConfig"><summary>Spelen en meten</summary><div id="generalMeasureSettings"></div></details><details id="generalAdminConfig"><summary>Test en beheer</summary><div id="generalAdminSettings"></div></details></div></details>';document.body.append(dialog);document.body.classList.add('clean-config');
  get('tableSystemGuide').onclick=()=>{dialog.close();window.openThreeBReferenceContents?.();};
  gear.textContent='☰';gear.setAttribute('aria-label','Spoor en cursus openen');gear.title='Spoor en cursus · klik om te openen, versleep naar een vrije plek';document.body.append(gear);
  const move=(node,parent)=>{if(node&&node.parentElement!==parent)parent.append(node);};
  function reconcile(){if(touch)get('centralLineSelect')?.closest('.central-track-stepper')?.style.setProperty('display','flex','important');move(get('bandTrack'),get('cleanConfigTracks'));move(get('bandLine'),get('bandCore'));move(get('lklLevelBar'),get('cleanConfigCourse'));get('levelLklCourse').textContent='Cursus · vanaf het begin';get('cleanConfigWork').hidden=false;get('openChapterTwo')?.remove();
    const settings=get('generalMeasureSettings');move(get('bandCore'),settings);move(get('levelLklPractice'),settings);move(get('lklUseStatus'),settings);move(document.querySelector('.central-track-controls'),settings);
    const db=get('databaseWorkspace');if(db&&!db.closest('#githubConnectionDialog'))move(db,get('generalAdminSettings'));
    move(get('mobilePreview'),get('generalAdminSettings'));move(get('userSettingsButton'),get('generalDisplaySettings'));move(get('toggleConfig'),settings);
    for(const id of ['bandUndo','bandReset','bandSave','thumbUp'])move(get(id),settings);
    document.body.append(gear);position();
  }
  const gearKey='3b-clean-config-free-position-v1',dialogKey='3b-clean-config-dialog-position-v1';let gearDrag=false,windowDrag=false,suppressGearClick=false,lastPattern=null;
  const read=key=>{try{const p=JSON.parse(localStorage.getItem(key));return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?p:null;}catch(_){return null;}};
  const write=(key,p)=>{try{localStorage.setItem(key,JSON.stringify(p));}catch(_){}};
  const erase=key=>{try{localStorage.removeItem(key);}catch(_){}};
  try{if(localStorage.getItem('3b-clean-config-neus-default-v1')!=='1'){localStorage.setItem('3b-clean-config-position-v1','central');erase(gearKey);localStorage.setItem('3b-clean-config-neus-default-v1','1');}}catch(_){}
  try{if(localStorage.getItem('3b-clean-strip-layout-v1')!=='1'){erase(dialogKey);localStorage.setItem('3b-clean-strip-layout-v1','1');}}catch(_){}
  try{if(localStorage.getItem('3b-menu-table-center-v1')!=='1'){erase(gearKey);erase(dialogKey);localStorage.setItem('3b-clean-config-position-v1','central');localStorage.setItem('3b-menu-table-center-v1','1');}}catch(_){}
  try{if(localStorage.getItem('3b-menu-upper-inside-v1')!=='1'){erase(gearKey);localStorage.setItem('3b-clean-config-position-v1','central');localStorage.setItem('3b-menu-upper-inside-v1','1');}}catch(_){}
  const clamp=(v,min,max)=>Math.max(min,Math.min(Math.max(min,max),v));
  const visibleScreen=()=>{const v=window.visualViewport,left=v?.offsetLeft||0,top=v?.offsetTop||0,width=v?.width||innerWidth,height=v?.height||innerHeight;return {left,top,width,height,right:left+width,bottom:top+height};};
  function placeGear(x,y){const r=gear.getBoundingClientRect(),v=visibleScreen();document.body.style.setProperty('--config-x',clamp(x,v.left+r.width/2+8,v.right-r.width/2-8)+'px');document.body.style.setProperty('--config-y',clamp(y,v.top+r.height/2+8,v.bottom-r.height/2-8)+'px');if(dialog.open&&!get('cleanConfigMore').open)fitDialog();}
  const select=get('menuButtonPositionSelect');if(select){select.closest('label').querySelector('span').textContent='Menuknop';select.querySelector('option[value=central]').textContent='Midden op tafel';const custom=new Option('Eigen plek · versleep','free');custom.disabled=true;select.add(custom);}
  function position(){if(gearDrag)return;const pattern=get('bandPatternSelect')?.value;
    if(lastPattern&&lastPattern!==pattern){erase(gearKey);try{localStorage.setItem('3b-clean-config-position-v1','central');}catch(_){}}lastPattern=pattern;
    const svg=document.querySelector('.table-svg[data-view-table="'+get('editTable')?.value+'"]')||document.querySelector('.table-svg');if(!svg)return;
    const b=svg.getBoundingClientRect(),matrix=svg.getScreenCTM(),mirrored=get('noseDirection')?.value==='oost',table=window.THREEB_START_CONFIG?.tables?.[get('editTable')?.value]||{widthCm:105,heightCm:210};const course=svg.id==='lklLessonTable';let anchor=matrix?new DOMPoint(course?table.widthCm/2:280,course?table.heightCm/2:90+170*table.heightCm/table.widthCm).matrixTransform(matrix):null;
    let saved=read(gearKey);if(saved?.pattern&&saved.pattern!==pattern){erase(gearKey);saved=null;}let corner=false;try{corner=localStorage.getItem('3b-clean-config-position-v1')==='corner';}catch(_){}
    const stored=saved&&Number.isFinite(saved.tableX)&&matrix?new DOMPoint(mirrored?560-saved.tableX:saved.tableX,saved.tableY).matrixTransform(matrix):null;placeGear(saved?stored?.x??saved.x*innerWidth:corner?b.right-53:anchor?.x??b.left+b.width/2,saved?stored?.y??saved.y*innerHeight:corner?b.top+30:anchor?.y??b.top+b.height/2);if(select)select.value=saved?'free':corner?'corner':'central';fitDialog();
  }
  function placeDialog(left,top){const r=dialog.getBoundingClientRect(),v=visibleScreen();Object.assign(dialog.style,{left:clamp(left,v.left+8,v.right-r.width-8)+'px',top:clamp(top,v.top+8,v.bottom-r.height-8)+'px',right:'auto',bottom:'auto',margin:'0'});}
  function fitDialog(){if(!dialog.open||windowDrag)return;const r=dialog.getBoundingClientRect(),v=visibleScreen();
    if(get('cleanConfigMore').open){const saved=read(dialogKey);placeDialog(saved?saved.x*innerWidth:v.left+(v.width-r.width)/2,saved?saved.y*innerHeight:v.top+(v.height-r.height)/2);return;}
    const anchor=gear.getBoundingClientRect(),above=anchor.top-r.height-10,below=anchor.bottom+10;
    if(above>=v.top+8){placeDialog(anchor.left+anchor.width/2-r.width/2,above);return;}
    if(below+r.height<=v.bottom-8){placeDialog(anchor.left+anchor.width/2-r.width/2,below);return;}
    const right=anchor.right+10,left=anchor.left-r.width-10;placeDialog(right+r.width<=v.right-8?right:left,anchor.top+anchor.height/2-r.height/2);
  }
  function bindDrag(node,key,isGear){node.addEventListener('pointerdown',event=>{if(!event.isPrimary||event.button!==0||!isGear&&event.target.closest('button,a,input,select,textarea'))return;event.stopPropagation();if(isGear)suppressGearClick=false;const box=(isGear?gear:dialog).getBoundingClientRect(),sx=event.clientX,sy=event.clientY,id=event.pointerId;let moved=false;
    const move=e=>{if(e.pointerId!==id)return;if(!moved&&Math.hypot(e.clientX-sx,e.clientY-sy)<6)return;if(!moved)node.setPointerCapture(e.pointerId);moved=true;e.preventDefault();if(isGear){gearDrag=true;placeGear(box.x+box.width/2+e.clientX-sx,box.y+box.height/2+e.clientY-sy);}else{windowDrag=true;placeDialog(box.x+e.clientX-sx,box.y+e.clientY-sy);}};
    const end=e=>{if(e.pointerId!==id)return;document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end);if(moved){if(e.type!=='pointercancel'){const r=(isGear?gear:dialog).getBoundingClientRect();const svg=document.querySelector('.table-svg[data-view-table="'+get('editTable')?.value+'"]')||document.querySelector('.table-svg'),matrix=svg?.getScreenCTM(),point=isGear&&matrix?new DOMPoint(r.x+r.width/2,r.y+r.height/2).matrixTransform(matrix.inverse()):null;write(key,isGear?{tableX:point?(get('noseDirection')?.value==='oost'?560-point.x:point.x):undefined,tableY:point?.y,x:(r.x+r.width/2)/innerWidth,y:(r.y+r.height/2)/innerHeight,pattern:get('bandPatternSelect')?.value}:{x:r.x/innerWidth,y:r.y/innerHeight});}if(e.type==='pointercancel'&&!isGear)placeDialog(box.x,box.y);if(isGear)suppressGearClick=true;}gearDrag=false;windowDrag=false;if(isGear&&!moved&&e.type==='pointerup'){e.preventDefault();suppressGearClick=true;openConfig();}position();};
    document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
  });}
  bindDrag(gear,gearKey,true);bindDrag(dialog.querySelector('header'),dialogKey,false);
  function syncMenu(){const admin=window.ThreeBParallelDisplay?.isKruin();for(const id of ['generalDisplayConfig','generalAdminConfig']){const section=get(id);section.dataset.kruinOnly='true';section.hidden=!admin;}get('cleanConfigMore').querySelector('summary').textContent=admin?'⚙ Algemene Config':'Spelen en meten';const open=dialog.open,more=get('cleanConfigMore').open;gear.textContent=open?'×':'☰';gear.setAttribute('aria-expanded',String(open));gear.setAttribute('aria-controls','cleanConfigDialog');gear.setAttribute('aria-label',open?'Menu sluiten':'Spoor en cursus openen');gear.title=open?'Menu sluiten · versleep naar een vrije plek':'Spoor en cursus · versleep naar een vrije plek';get('closeCleanConfig').textContent=more?'←':'×';get('closeCleanConfig').setAttribute('aria-label',more?'Terug naar menu':'Menu sluiten');get('cleanConfigTitle').textContent=more?(admin?'Instellingen':'Spelen en meten'):'⠿';}
  function openConfig(){if(dialog.open){dialog.close();syncMenu();return;}reconcile();get('cleanConfigMore').open=false;dialog.scrollTop=0;dialog.show();syncMenu();fitDialog();gear.focus({preventScroll:true});}
  window.ThreeBOpenGeneralConfig=()=>{
    if(dialog.open)dialog.close();
    reconcile();
    get('cleanConfigMore').open=true;
    dialog.scrollTop=0;
    dialog.showModal();
    syncMenu();
    fitDialog();
  };
  function backFromSettings(){if(dialog.matches(':modal')){dialog.close();return;}if(get('cleanConfigMore').open){get('cleanConfigMore').open=false;dialog.scrollTop=0;syncMenu();fitDialog();gear.focus({preventScroll:true});}else dialog.close();}
  dialog.addEventListener('close',()=>{syncMenu();gear.focus({preventScroll:true});});
  get('cleanConfigMore').addEventListener('toggle',()=>{syncMenu();fitDialog();if(dialog.open)get(get('cleanConfigMore').open?'closeCleanConfig':'bandMenu').focus({preventScroll:true});});syncMenu();
  document.addEventListener('pointerdown',()=>{suppressGearClick=false;},true);
  document.addEventListener('click',e=>{if(suppressGearClick&&e.detail!==0){suppressGearClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
  if(new URLSearchParams(location.search).get('instellingen')==='1')requestAnimationFrame(()=>window.ThreeBOpenGeneralConfig());
  gear.onclick=e=>{e.preventDefault();e.stopPropagation();suppressGearClick=false;openConfig();};get('closeCleanConfig').onclick=backFromSettings;get('closeSelectionMenu')?.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.open&&!document.querySelector('dialog:modal')){e.preventDefault();backFromSettings();}});
  dialog.addEventListener('toggle',()=>requestAnimationFrame(fitDialog),true);
  const halfSettings=document.createElement('a');
  halfSettings.href='doc/zuidband-halven.html#config';
  halfSettings.className='south-band-link';
  halfSettings.textContent='Config · halven op West en Zuid';
  get('cleanConfigSettings').prepend(halfSettings);
  const textConfig=document.createElement('fieldset');textConfig.id='tableTextConfig';textConfig.innerHTML='<legend>Tafel en teksten</legend><label>Schaalweergave <select id="tableScaleMode"><option value="tables">Tafels even groot</option><option value="balls">Ballen even groot</option><option value="tracks">Vergelijk sporen</option></select></label><p id="tableScaleHint"></p><label>Cursustafel <select id="courseTableSize"><option value="klein">Klein</option><option value="groot">Groot</option></select></label><label>Bandteksten (px) <input id="tableBandFontSize" type="number" min="12" max="28" step="1"></label><label><input id="showEndpointValues" type="checkbox"> Labels bij begin en eind van de lijn</label><label>Neus · aankomst <select id="neusArrivalLabelMode"><option value="number">Getal · 50</option><option value="name">Spoornaam · VIJF</option><option value="both">Beide · 50 · VIJF</option></select></label><label>Lijngetallen (px) <input id="tableEndpointFontSize" type="number" min="10" max="26" step="1"></label>';get('generalDisplaySettings').prepend(textConfig);
  const profileLabel=document.createElement('label');profileLabel.innerHTML='Meetgegevens <select id="measurementTableSelect" aria-label="Meetgegevens tafel"></select>';get('courseTableSize').closest('label').after(profileLabel);
  const generalParallel=window.ThreeBParallelDisplay?.controls('generalParallelSettings');if(generalParallel)textConfig.append(generalParallel);
  const patternInfo=document.createElement('details');patternInfo.id='felleAfstootInfo';patternInfo.innerHTML='<summary>Patroon · Felle afstoot</summary><p>Raedthuys · groot · VIER: bij een felle afstoot is de aankomst West 20 (sheet: 60). LKL met rollende afstoot gebruikt West 10 (sheet: 70). Het vertrek van deze Romp is nog niet gemeten; er wordt geen volledig spoor getekend.</p>';textConfig.append(patternInfo);const databaseDownload=document.createElement('a');databaseDownload.href='kruin-meetgegevens-v208.sqlite3';databaseDownload.download='Kruin-meetgegevens-v208.sqlite3';databaseDownload.textContent='Download Kruin-meetdatabase (SQLite)';databaseDownload.style.display='block';textConfig.append(databaseDownload);
  get('measurementTableSelect').onchange=e=>{try{window.ThreeBMeasurementTables.select(e.target.value);}catch(error){get('tableScaleHint').textContent=error.message;}};
  style.textContent+=`#cleanConfigSettings>details{margin:8px 0;border-top:1px solid #b6c7bd}#cleanConfigSettings>details>summary{cursor:pointer;padding:10px 0;min-height:24px;font-weight:700}#cleanConfigSettings>details>div{min-width:0;padding:4px 0 10px}#cleanConfigSettings fieldset{min-width:0}#cleanConfigSettings label{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#cleanConfigSettings select,#cleanConfigSettings input{max-width:100%;box-sizing:border-box}`;
  const textPrefs=window.ThreeBTableText.get();get('courseTableSize').value=textPrefs.courseTable;get('tableScaleMode').value=textPrefs.scaleMode;get('tableBandFontSize').value=textPrefs.bandSize;get('tableEndpointFontSize').value=textPrefs.endpointSize;get('showEndpointValues').checked=textPrefs.showEndpoints;get('neusArrivalLabelMode').value=textPrefs.neusArrivalLabelMode;
  textConfig.onchange=e=>{if(!e.target.checkValidity())return;const fields={neusArrivalLabelMode:['neusArrivalLabelMode',e.target.value],tableScaleMode:['scaleMode',e.target.value],courseTableSize:['courseTable',e.target.value],tableBandFontSize:['bandSize',Number(e.target.value)],tableEndpointFontSize:['endpointSize',Number(e.target.value)],showEndpointValues:['showEndpoints',e.target.checked]},field=fields[e.target.id];if(field)window.ThreeBTableText.update({[field[0]]:field[1]});};
  function syncScaleMode(){const prefs=window.ThreeBTableText.get(),mode=prefs.scaleMode,api=window.ThreeBMeasurementTables,profiles=(api?.options(prefs.courseTable)||[]).filter(p=>p.pattern==='lkl');get('measurementTableSelect').replaceChildren(...profiles.map(p=>new Option(p.label,p.id)));get('measurementTableSelect').value=api?.selected(prefs.courseTable)||'';profileLabel.hidden=profiles.length<2;get('tableScaleMode').value=mode;get('courseTableSize').value=prefs.courseTable;get('neusArrivalLabelMode').value=prefs.neusArrivalLabelMode;get('tableScaleHint').textContent=({tables:'Gelijke gele randen; de bal op Klein is naar verhouding groter.',balls:'Gelijke ballen; Klein wordt kleiner getekend dan Groot.',tracks:'Gelijke gele randen en ballen om lijnen te vergelijken.'})[mode];}window.addEventListener('threeb-spoor-state',syncScaleMode);syncScaleMode();
  window.installDesktopMobileTest?.(get('cleanConfigSettings'));
  const reset=document.createElement('button');reset.id='resetConfigPosition';reset.type='button';reset.textContent='Config naar standaardplek';reset.title='Menu midden op tafel';get('generalAdminSettings').append(reset);reset.onclick=()=>{erase(gearKey);erase(dialogKey);dialog.removeAttribute('style');if(select){select.value='central';select.dispatchEvent(new Event('change',{bubbles:true}));}position();};
  dialog.addEventListener('click',e=>{const id=e.target.closest('button,a')?.id;if(['levelLklCourse','levelLklPractice','openExplanation','openSpoorscherm','openLklFramework','desktopOpenSpoor','mobilePreview','desktopMobileTest','userSettingsButton','toggleConfig','thumbUp'].includes(id))dialog.close();},true);
  get('menuButtonPositionSelect')?.addEventListener('change',e=>{erase(gearKey);try{localStorage.setItem('3b-clean-config-position-v1',e.target.value);}catch(_){}requestAnimationFrame(position);});
  const mount=get('svgMount');if(mount&&window.ResizeObserver)new ResizeObserver(()=>requestAnimationFrame(position)).observe(mount);
  function resetMenu(){erase(gearKey);erase(dialogKey);try{localStorage.setItem('3b-clean-config-position-v1','central');}catch(_){}requestAnimationFrame(position);}
  window.addEventListener('pageshow',resetMenu);window.addEventListener('focus',resetMenu);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resetMenu();});
  document.addEventListener('close',resetMenu,true);window.addEventListener('threeb-table-return',resetMenu);resetMenu();
  window.addEventListener('threeb-table-layout',position);window.addEventListener('resize',()=>requestAnimationFrame(reconcile));window.addEventListener('threeb-spoor-state',()=>requestAnimationFrame(position));reconcile();requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
};

/* Symbols and compact values belong only to the spoor editor. */
const SpoorScreenFormat=(()=>{
  const doubles=['⇗','⇘','⇙','⇖'],singles=['↗','↘','↙','↖'];
  function format(value){
    if(value===null||value===undefined||!Number.isFinite(Number(value)))return '';
    const quarter=Math.round(Number(value)*4),base=Math.floor(quarter/4),rest=quarter-base*4;
    return rest===0?String(base):rest===1?base+'+':rest===2?base+'++':(base+1)+'−';
  }
  function parse(text){
    if(!text.trim())return null;
    const m=text.trim().replace(/−/g,'-').match(/^([+-]?\d+)(\+\+|\+|-)?$/);
    if(!m)throw Error('Gebruik bijvoorbeeld 30, 30+, 30++ of 31−.');
    return Number(m[1])+({'':0,'+':.25,'++':.5,'-':-.25}[m[2]||'']);
  }
  function arrow(v,a,geometry,direction='west',style='double'){
    try{
      const from=SpoorGeometry.point(v,geometry),to=SpoorGeometry.point(a,geometry);
      const dx=(to.x-from.x)*(direction==='oost'?-1:1),dy=to.y-from.y;
      if(Math.hypot(dx,dy)<1e-8)return '·';
      if(Math.abs(dx)<1e-8)return dy<0?(style==='double'?'⇑':'↑'):(style==='double'?'⇓':'↓');
      if(Math.abs(dy)<1e-8)return dx>0?(style==='double'?'⇒':'→'):(style==='double'?'⇐':'←');
      const index=dx>0?(dy<0?0:1):(dy>0?2:3);return (style==='double'?doubles:singles)[index];
    }catch(_){return '·';}
  }
  function contact(band,direction='west',style='bar'){
    if(direction==='oost')band={west:'oost',oost:'west'}[band]||band;
    return (style==='bar'?{west:'⇤',oost:'⇥',noord:'⤒',zuid:'⤓'}:{west:'←',oost:'→',noord:'↑',zuid:'↓'})[band]||'·';
  }
  function arrival(text,band,direction='west'){
    const match=text.trim().match(/^(west|oost|noord|zuid|[wonz])\s*[·:]?\s*(.*)$/i);
    if(!match)return {band,value:parse(text)};
    const names={w:'west',o:'oost',n:'noord',z:'zuid'},shown=names[match[1].toLowerCase()]||match[1].toLowerCase(),canonical=direction==='oost'?({west:'oost',oost:'west'}[shown]||shown):shown;
    if(!['west','zuid'].includes(canonical))throw Error('Romp: kies '+(direction==='oost'?'Oost':'West')+' of Zuid.');
    const value=parse(match[2]);if(value===null)throw Error('Vul ook de waarde in, bijvoorbeeld Zuid 19.');return {band:canonical,value};
  }
  return {format,parse,arrival,arrow,contact};
})();
if(typeof module!=='undefined')module.exports=SpoorScreenFormat;
if(typeof window!=='undefined')window.installThreeBSpoorScreen=adapter=>{
  window.studio3B?.bind(adapter);
  document.body.classList.add('spoor-editor-only');
  if(window.THREEB_TEST_ENVIRONMENT){
    document.body.classList.add('threeb-test-appearance');
    if(!document.getElementById('threebTestAppearance')){const style=document.createElement('style');style.id='threebTestAppearance';style.textContent=`
      body.threeb-test-appearance,.threeb-test-appearance .drawing{background:#eee9f7!important}
      .threeb-test-appearance #testEnvironmentBanner{position:sticky;top:0;z-index:900;background:#4e347a!important;color:#fff!important;border-bottom:3px solid #bba5df;font:600 14px system-ui!important;padding:10px!important}
      .threeb-test-appearance.course-open #testEnvironmentBanner{visibility:hidden}
      .threeb-test-appearance #testEnvironmentBanner a{color:#fff!important;text-decoration:underline}
      .threeb-test-appearance #spoorTestVersion{display:inline-block;background:#fff;color:#4e347a;padding:3px 8px;border-radius:5px;font-weight:800;margin-right:6px}
      .threeb-test-appearance #testTransfer{position:relative!important;top:auto!important;right:auto!important;z-index:1!important;margin:8px 8px 8px auto;background:#f4effc!important;border-color:#8064a6!important}
      .threeb-test-appearance #centralStartAcquitControl{background:#f4effc;border-color:#8064a6}
      .threeb-test-appearance #spoorScreen{background:#faf8ff;border:2px solid #8064a6}
      #desktopWorkbench{display:none}
      body.test-desktop-workbench{--test-workbench-width:360px;overflow:hidden}
      body.test-desktop-workbench #desktopWorkbench{display:flex;flex-direction:column;gap:12px;position:fixed;top:calc(var(--threeb-test-banner-height,48px) + 12px);right:12px;bottom:12px;width:var(--test-workbench-width);overflow:auto;box-sizing:border-box;z-index:950;padding:0 0 16px}
      body.test-desktop-workbench #desktopWorkbench #databaseWorkspace{position:static!important;margin:0!important;width:100%!important;max-width:none!important;font-size:15px!important;line-height:1.4}
      body.test-desktop-workbench #databaseWorkspace summary{font-size:16px}
      body.test-desktop-workbench #databaseWorkspace button{min-height:40px;margin-bottom:6px}
      body.test-desktop-workbench #desktopWorkbench #bandDock{position:relative!important;inset:auto!important;left:auto!important;top:auto!important;transform:none!important;width:100%!important;flex-shrink:0;box-sizing:border-box}
      body.test-desktop-workbench #desktopWorkbench #bandCore{width:100%;margin:0}
      body.test-desktop-workbench #desktopWorkbench #bandMenu{margin:0 0 6px auto}
      body.test-desktop-workbench #desktopWorkbench #mobilePreview{display:flex!important;align-items:center;justify-content:center;min-height:40px;width:100%;flex-shrink:0;font-size:15px}
      body.test-desktop-workbench #desktopWorkbench .onscreen-control-menuPanel{display:none!important;position:static!important;inset:auto!important;pointer-events:auto;width:100%;flex-shrink:0}
      body.test-desktop-workbench.table-menu-open #desktopWorkbench .onscreen-control-menuPanel{display:block!important}
      body.test-desktop-workbench #desktopWorkbench .central-track-controls{position:static!important;inset:auto!important;transform:none!important;width:100%!important;max-width:100%!important;max-height:none!important;margin:0!important;box-sizing:border-box}
      body.test-desktop-workbench #bandDock.workbench-menu-floating{position:fixed!important;width:340px!important;max-width:calc(100vw - 8px)!important;z-index:3900}
      body.threeb-test-appearance #bandDock{width:min(340px,calc(100vw - 16px));max-width:calc(100vw - 16px)}
      body.threeb-test-appearance #bandCore{display:grid!important;grid-template-columns:1fr!important;grid-auto-flow:row!important;gap:8px!important;width:100%!important;min-width:0!important;max-width:100%!important;padding:10px!important;box-sizing:border-box;overflow:visible!important;border-radius:10px;background:#80582f;box-shadow:0 3px 14px #0003}
      body.threeb-test-appearance #bandCore .band-drag-handle{grid-column:1/-1;min-height:32px;display:flex;align-items:center;justify-content:center;font:600 14px system-ui;color:#fff4dd;cursor:grab;touch-action:none}
      body.threeb-test-appearance #bandCore .band-step{display:grid!important;grid-template-columns:70px minmax(0,1fr)!important;align-items:center;gap:8px;min-width:0!important;width:100%!important;margin:0!important;padding:0!important;box-sizing:border-box}
      body.threeb-test-appearance #bandCore .band-step small{font:600 14px system-ui;color:#fff4dd;letter-spacing:0;text-transform:none;text-align:left}
      body.threeb-test-appearance #bandCore .band-step>span{display:grid!important;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:6px;min-width:0!important}
      body.threeb-test-appearance #bandCore button,body.threeb-test-appearance #bandCore select{min-height:44px!important;min-width:0!important;font:600 17px system-ui!important;box-sizing:border-box}
      body.threeb-test-appearance #bandCore button{width:44px!important;padding:4px!important;border-radius:6px;background:#fff7e9;color:#442a13;border:1px solid #c6ab82}
      body.threeb-test-appearance #bandCore select{width:100%!important;max-width:100%!important;padding:6px;border:1px solid #c6ab82;border-radius:6px;background:#fff7e9;color:#442a13}
      body.threeb-test-appearance #bandCore output{font:700 16px system-ui;color:white;text-align:center;min-width:0;overflow:hidden;text-overflow:ellipsis}
      body.threeb-test-appearance #bandMenu{width:44px;min-height:44px;font-size:22px}
      #testVersionRecall{grid-column:1/-1;font:600 14px system-ui;padding:8px 12px;min-height:44px;border:1px solid #8a9b91;border-radius:7px;color:#142e24;background:#fff7e9}
      #desktopOpenSpoor{min-height:44px;background:#176f4f;color:white;border:0;border-radius:7px;font:700 15px system-ui;flex-shrink:0}
      body.test-desktop-workbench .drawing{position:fixed!important;inset:var(--threeb-test-banner-height,48px) calc(var(--test-workbench-width) + 24px) 0 0!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;overflow:hidden}
      body.test-desktop-workbench .drawing>.drawing-heading{position:absolute!important;inset:0 0 auto!important}
      body.test-desktop-workbench #svgMount{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-height:100%!important}
      body.test-desktop-workbench .onscreen-layout{height:100%!important;max-height:100%!important}
      body.test-desktop-workbench.course-open #desktopWorkbench,body.customer-preview #desktopWorkbench,body.course-open #bandDock.workbench-menu-floating,body.customer-preview #bandDock.workbench-menu-floating{visibility:hidden;pointer-events:none}

    `;document.head.append(style);}
  }

  const releaseVersion=window.THREEB_RELEASE?.version||'onbekend';
  const userQr=adapter.inputOwner?.()==='user';window.installMobileTestQr?.({getView:()=>adapter.mobileTableView(),button:document.getElementById('mobilePreview'),imageUrl:new URL((userQr?'qr-user.png':'qr-test-neus.png')+'?v='+releaseVersion,location.href).href,testUrl:userQr?'https://kruin.github.io/3b/test3b/open.html?mode=user#owner=user':'https://kruin.github.io/3b/test3b/open.html#owner=kruin',qrPageUrl:new URL((userQr?'qr-user.html':'qr.html')+'?v='+releaseVersion,location.href).href});
  const compactVersionStyle=document.createElement('style');compactVersionStyle.textContent='body.test-status-hidden #testEnvironmentBanner{display:none!important}';document.head.append(compactVersionStyle);
  let statusTimer;
  function showVersionBriefly(){document.body.classList.remove('test-status-hidden');markTestVersion();clearTimeout(statusTimer);statusTimer=setTimeout(()=>{document.body.classList.add('test-status-hidden');document.documentElement.style.setProperty('--threeb-test-banner-height','0px');},7000);}
  const markTestVersion=()=>{
    const banner=document.querySelector('#testEnvironmentBanner');if(!banner)return;
    if(!document.getElementById('spoorTestVersion')){const version=document.createElement('span');version.id='spoorTestVersion';version.textContent='TEST '+releaseVersion;banner.prepend(version);}
    document.title=new URLSearchParams(location.search).get('h1')==='romp-kruis'?'TEST · kruis 0.1':'TEST · 3B '+releaseVersion;
    const description=[...banner.childNodes].find(n=>n.nodeType===3);
    if(description)description.textContent=window.ThreeBDatabaseWorkspace?.active?' · DB: '+window.ThreeBDatabaseWorkspace.sourceStatus+' · productie apart ':' · Kruin configureren · open een SQLite-werkbestand ';
    document.documentElement.style.setProperty('--threeb-test-banner-height',document.body.classList.contains('test-status-hidden')?'0px':banner.offsetHeight+'px');
  };
  markTestVersion();showVersionBriefly();const recall=document.createElement('button');recall.id='testVersionRecall';recall.hidden=userQr;recall.type='button';recall.textContent='Versie en status';recall.onclick=()=>{showVersionBriefly();const detail=document.getElementById('testStatusDetails');detail.hidden=!detail.hidden;detail.textContent='App: '+releaseVersion+'\nDatabase: '+(window.ThreeBDatabaseWorkspace?.sourceStatus||'U · JSON-tafel')+'\n'+(document.getElementById('databaseOriginDetail')?.textContent||'');};const selectionMenu=document.querySelector('.onscreen-control-menuPanel .central-track-controls')||document.querySelector('.onscreen-control-menuPanel');(selectionMenu||document.getElementById('bandDock')||document.body).append(recall);const statusDetail=document.createElement('p');statusDetail.id='testStatusDetails';statusDetail.hidden=true;statusDetail.style.cssText='grid-column:1/-1;white-space:pre-line;font:14px/1.5 system-ui;background:#fff7e9;color:#142e24;padding:10px;border-radius:6px';recall.after(statusDetail);window.addEventListener('DOMContentLoaded',markTestVersion,{once:true});window.addEventListener('resize',markTestVersion);window.addEventListener('threeb-database-state',markTestVersion);

  if(document.getElementById('openSpoorscherm'))return;
  const css=document.createElement('style');css.textContent=`
  body:has(#explanationCarousel:not([hidden])) #testTransfer,body:has(#spoorScreen[open]) #testTransfer{display:none}
  .spoor-origin-options [hidden]{display:none!important}
  .spoor-reference-diff{border-color:#a36b00!important;background:#fff3d4!important}.spoor-origin-options{display:flex;gap:4px;width:100%}.spoor-origin-options button{flex:1;min-height:44px;min-width:0;padding:5px 4px;border:1px solid #8a9b91;border-radius:5px;background:#f7f5ed;color:#142e24;font:600 13px system-ui;touch-action:manipulation}#spoorScreen .spoor-origin-options button{min-height:44px}.spoor-origin-options button.active{background:#176f4f!important;color:#fff!important;border-color:#0d4934}.spoor-start-setting{grid-column:1/-1;display:grid;gap:4px}#centralStartAcquit[hidden],#spoorStart[hidden]{display:none!important}
  [data-start-acquit="true"]{pointer-events:auto;cursor:pointer}#centralStartAcquitControl{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px;padding:5px 8px;background:#f7f5ed;color:#142e24;border:1px solid #8a9b91;border-radius:6px;font:600 13px system-ui}#spoorScreen .spoor-start-cycle{font:inherit;padding:0 3px;background:transparent;border:0;color:inherit;min-width:0;width:100%;touch-action:manipulation}#startAcquitCycle{font:800 16px system-ui;padding:2px 8px;min-height:32px;touch-action:manipulation}#startAcquitPatternStatus{flex-basis:100%;text-align:center;font-size:12px}#centralStartAcquitControl{flex-wrap:wrap}#centralStartAcquit{min-height:32px;max-width:65%;font:inherit} #spoorScreen{position:fixed;inset:auto;margin:0;z-index:4100;box-shadow:0 8px 30px #0005;width:min(96vw,620px);max-height:94dvh;overflow:auto;padding:12px;border:1px solid #8a9b91;border-radius:10px;background:#f7f5ed;color:#142e24;font:15px system-ui;box-sizing:border-box;--spoor-symbol-size:32px}
  body.spoor-editor-only #lineEditor,body.spoor-editor-only #ballNudgePanel,body.spoor-editor-only .workspace>.editor,body.spoor-editor-only .ball-value-window,body.spoor-editor-only #toggleConfig{display:none!important}#spoorScreen>header{position:sticky;top:0;z-index:5;background:inherit;padding-bottom:8px;border-bottom:1px solid #b6c7bd;cursor:grab;touch-action:none;user-select:none}#spoorScreen>header:active{cursor:grabbing}#spoorScreen header,#spoorScreen footer{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}#spoorScreen h2{font-size:18px;margin:0}
  #spoorScreen table{width:100%;table-layout:fixed;border-collapse:collapse;background:#fff}#spoorScreen th,#spoorScreen td{padding:6px 3px;border-bottom:1px solid #d8dfd8;text-align:left}#spoorScreen thead th{font-size:14px;text-align:center;background:#e4ece5}#spoorScreen th:first-child{width:14%;white-space:nowrap}#spoorScreen td{width:20%}#spoorScreen thead th:last-child{width:26%;font-size:12px}#spoorScreen tbody th{font-size:13px;text-transform:none;letter-spacing:0}#spoorScreen .spoor-point{position:relative;display:flex;align-items:center;white-space:nowrap;isolation:isolate}
  #spoorScreen .spoor-symbol{position:absolute;right:4px;top:50%;transform:translateY(-50%);z-index:0;opacity:.24;pointer-events:none;font-family:'Noto Sans Symbols 2','DejaVu Sans',sans-serif;font-size:var(--spoor-symbol-size);font-weight:800;line-height:1.25;min-width:1.1em;text-align:center;color:#123e2c;font-style:normal;-webkit-text-stroke:.25px currentColor}
  #spoorScreen .spoor-value{position:relative;z-index:1;background:transparent!important;width:100%;min-width:0;min-height:38px;padding:4px 2px;margin:0;font:400 16px system-ui;font-variant-numeric:tabular-nums;text-align:center;box-sizing:border-box}#spoorScreen .spoor-value:disabled{opacity:1;color:#655b40;background:#f4f1e8}#spoorScreen .spoor-unit{position:absolute;right:4px;bottom:1px;z-index:2;font-size:9px;pointer-events:none}#spoorScreen .selected-line{background:#fff2c7}#spoorScreen .automatic{color:#655b40}#spoorScreen footer{position:sticky;bottom:0;background:#f7f5ed;padding:8px 0 0}#spoorScreen button{min-height:38px}#spoorScreen .hint{font-size:12px;line-height:1.4;margin:8px 0}#spoorScreenStatus{flex-basis:100%;font-size:13px}#spoorScreenStatus.error{color:#a72222}#spoorScreen .spoor-tools{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0}#spoorScreen .spoor-tools label{display:flex;align-items:center;gap:6px}#spoorStyleConfig{margin:8px 0;font-size:13px}#spoorStyleConfig summary{cursor:pointer;font-weight:700;padding:10px;border:1px solid #8a9b91;border-radius:6px;background:#e4ece5}#spoorScreen #configSpoorScreen,#courseSpoorConfig{font-weight:700;background:#e4ece5;color:#142e24;border:1px solid #8a9b91;border-radius:6px;padding:6px 12px;min-height:38px}#spoorStyleConfig .styles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}#spoorStyleConfig label{display:grid;gap:3px}#spoorScreen select{min-height:36px;max-width:100%;font:inherit}#spoorScreen .start{font-size:13px}#spoorScreen .terminal{display:block;font-size:10px;white-space:normal}
  #svgMount .table-svg{overflow:visible}
  #svgMount .table-svg[data-desktop-angle] text{transform-box:fill-box;transform-origin:center;transform:rotate(calc(-1 * var(--desktop-table-angle,0deg)))}
  #svgMount .table-svg[data-desktop-angle] :is(.route-caption,.value-tag){transform-box:fill-box;transform-origin:center;transform:rotate(calc(-1 * var(--desktop-table-angle,0deg)))}
  #svgMount .table-svg[data-desktop-angle] :is(.route-caption,.value-tag) text{transform:none}
  #svgMount .segment-hit:focus{outline:none}#svgMount .segment-hit:focus-visible{stroke:#ffd35a;stroke-width:4}

  body.table-only.mobile-preview.mobile-preview-landscape .drawing{width:min(844px,96vw)!important;height:min(390px,90dvh)!important}
  @media(pointer:coarse){body.table-only .view-actions{display:none!important}}
  @media(max-width:999px),(pointer:coarse){body.database-workspace:not(.database-not-open) #databaseMobileToggle{top:calc(var(--threeb-test-banner-height,0px) + 76px)!important}}
  #spoorScreen tr[hidden]{display:none!important}#spoorScreen .lkl-karkas-anchor th{border-left:4px solid #176f4f;background:#e4eee6}#lklFramework [hidden],#lklFramework[hidden]{display:none!important}#lklFramework .lkl-transfer-table{font-size:12px;width:100%;border-collapse:collapse}#lklFramework .lkl-transfer-table td,#lklFramework .lkl-transfer-table th{padding:4px;text-align:left}
  .table-size-label{display:none;position:absolute;top:4px;left:50%;transform:translateX(-50%);z-index:5;box-sizing:border-box;max-width:calc(100% - 12px);padding:5px 12px;border-radius:7px;border:1px solid #efd09b;background:#fff8e9;color:#173d2c;font:800 clamp(16px,1.6vw,22px)/1.2 system-ui;text-align:center;white-space:nowrap;pointer-events:none;box-shadow:0 1px 5px #0003}
  body.compare-tables .table-size-label{display:block}
  /* Mobile preview is a container, not the desktop viewport. */
  body.table-only.mobile-preview .onscreen-layout{width:100%;height:100%;min-width:0;min-height:0}
  body.table-only.mobile-preview .drawing{padding:0;box-sizing:border-box}
  body.table-only.mobile-preview .svg-mount,body.table-only.mobile-preview .drawing-card{min-width:0;min-height:0;max-width:100%;max-height:100%}
  @media(min-width:761px){body.table-only .view-actions{left:8px;right:auto;z-index:2251}}
  @media(max-width:400px){#spoorScreen{padding:8px}#spoorScreen th,#spoorScreen td{padding:5px 1px}#spoorScreen .spoor-value{font-size:15px}#spoorScreen .spoor-symbol{min-width:1em}}
  `;document.head.append(css);
  const button=document.createElement('button');button.id='openSpoorscherm';button.type='button';button.textContent='Spoorscherm · V/R/A';document.querySelector('.selection-menu-header').after(button);
  const dialog=document.createElement('dialog');dialog.id='spoorScreen';
  dialog.innerHTML=`<header><h2 id="spoorScreenTitle">Spoorscherm</h2><div><button id="configSpoorScreen" hidden type="button" aria-expanded="false" aria-controls="spoorStyleConfig">⚙ Config</button><button id="positionSpoorScreen" type="button" title="Terug in beeld" aria-label="Spoorscherm terug in beeld">↺</button><button id="closeSpoorScreen" type="button" aria-label="Sluiten" title="Sluiten">×</button></div></header>
  <label id="editorTableControl">Tafel <select id="editorTableSelect" aria-label="Tafel kiezen in de editor"><option value="klein">Klein</option><option value="groot">Groot</option></select></label><label id="editorTrackControl">Spoor <select id="editorTrackSelect" aria-label="Spoor kiezen in de editor"></select></label><p class="hint spoor-origin-legend"><a href="doc/lkl-tempo.html?v=v208-r214" target="_blank" rel="noopener">LKL-tempo · hoogstens half Been</a>. Bij elke waarde staat de <a href="doc/waardeherkomst.html?v=doc-0.2" target="_blank" rel="noopener">herkomst</a>. Tik op het label voor de meetstatus.</p><p class="hint" id="neusDepartureHelp">Neus V: terugverlenging op de Zuid-stiplijn. Kwartstipnotatie: 3− = 2,75.</p><div class="spoor-tools"><span id="spoorDirectionLabel"></span></div><p id="spoorDirectionHint" class="hint"></p>
  <section id="lklFramework" hidden style="padding:10px;background:#e4eee6;border:1px solid #819d89;border-radius:8px;margin:8px 0"><strong>Eigen meetbasis LKL · Kruin is het uitgangspunt</strong><p class="hint"><a href="?cursus=les&amp;les=13&amp;stap=2">Uitleg: een lijn meten</a> · <a href="?cursus=les&amp;les=8">Karkas</a></p><p id="lklFrameworkStatus" role="status" style="margin:6px 0;font-weight:700"></p><p id="lklFrameworkUserRule" class="hint" hidden></p><p id="lklFrameworkChecks" class="hint"></p><button id="toggleFrameworkLines" type="button">Karkas tonen</button><details><summary style="padding:10px 0;cursor:pointer">Hoe meet ik LKL?</summary><p class="hint">Kies hieronder de lijn die je nu meet.</p><p id="lklNoseInstruction" class="hint"></p><p id="lklHeadInstruction" class="hint"></p><p id="lklBodyInstruction" class="hint"></p></details><section id="lklTransferOffer" hidden style="margin-top:10px;border-top:1px solid #8aa28f;padding-top:8px"><strong>Je basis staat · gebruik Kruins gemeten +/−-reeks</strong><p class="hint">Je basis + het gemeten verschil bij Kruin geeft een voorstel voor jouw +/−-sporen. Bekijk eerst de aankomsten; extra zelf testen is jouw keuze. Overgenomen waarden zijn afgeleid.</p><button id="reviewLklTransfer" type="button">Voorstel +/− bekijken</button><div id="lklTransferReview" hidden><div id="lklTransferRows" style="overflow:auto;margin-top:8px"></div><button id="acceptLklTransfer" type="button">Neem beschikbare voorstellen over</button><p id="lklTransferInfo" class="hint"></p></div></section></section>
  <table><thead><tr><th>Lijn</th><th>V</th><th>R</th><th>A</th><th aria-label="Opmerking">Opmerking</th></tr></thead><tbody></tbody></table>
  <details id="spoorStyleConfig"><summary>Config</summary><p id="spoorComparisonInfo" class="hint" hidden></p><div class="styles"><label><span>Oriëntatiekruisjes op tafel</span><input id="showTableAcquits" type="checkbox" style="width:24px;height:24px;min-height:24px"></label><label>Mobiel · staand / liggend<select id="mobileTableOrientation"><option value="auto">Automatisch</option><option value="upright">Staand</option><option value="right">Liggend ↻ rechtsom</option><option value="left">Liggend ↺ linksom</option></select></label><label>Desktop · Klein<select id="desktopOrientationKlein"><option value="upright">Rechtop</option><option value="right">↻ Kwartslag rechtsom</option><option value="left">↺ Kwartslag linksom</option></select></label><label>Desktop · Groot<select id="desktopOrientationGroot"><option value="upright">Rechtop</option><option value="right">↻ Kwartslag rechtsom</option><option value="left">↺ Kwartslag linksom</option></select></label><label>V en A<select id="spoorArrowStyle"><option value="double">⇖ Dubbele pijlen</option><option value="single">↖ Enkele pijlen</option></select></label><label>Raakpunt<select id="spoorContactStyle"><option value="bar">⇥ Pijl met bandstreep</option><option value="single">→ Enkele pijl</option></select></label><label>Symboolgrootte<select id="spoorSymbolSize"><option value="24">24</option><option value="28">28</option><option value="32" selected>32</option></select></label></div><p class="hint"><a href="?cursus=waaier">Waaier en Parallel</a> · <a href="?cursus=les&amp;les=13">Lijnen · V, R en A</a><br>30+ ≈ 30¼ · 30++ ≈ 30½ · 31− ≈ 30¾.</p></details>
  <p id="spoorMeasurementHint" class="hint"></p><footer><button id="saveSpoorScreen" type="button">Bewaar spoor</button><button id="connectGithubSpoor" type="button" hidden>GitHub verbinden</button><button id="reloadSpoorScreen" type="button">Herlaad</button><span id="spoorScreenStatus" role="status" aria-live="polite"></span></footer>`;
  const drawingControl=document.createElement('section');drawingControl.id='editorDrawingMode';dialog.querySelector('#editorTrackControl').after(drawingControl);
  const valueTable=dialog.querySelector(':scope>table');valueTable.id='editorValues';const more=document.createElement('details');more.id='editorMore';const moreTitle=document.createElement('summary');moreTitle.textContent='Meer · meetbasis, uitleg en instellingen';more.append(moreTitle);for(const selector of ['.spoor-origin-legend','#neusDepartureHelp','#spoorDirectionHint','#lklFramework','#spoorStyleConfig','#spoorMeasurementHint'])more.append(dialog.querySelector(selector));const direction=dialog.querySelector('#spoorDirectionLabel');dialog.querySelector('#editorTrackControl').after(direction,valueTable,more);dialog.querySelector('.spoor-tools').remove();dialog.querySelector('#spoorDirectionLabel').after(drawingControl);
  const editFirstStyle=document.createElement('style');editFirstStyle.textContent='#spoorScreen #spoorDirectionLabel{display:block;margin:4px 0 8px;font:13px/1.3 system-ui}#spoorScreen #editorValues{margin-top:4px}#spoorScreen #editorMore{margin:10px 0;border-top:1px solid #bac9bd}#spoorScreen #editorMore>summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font:600 14px/1.3 system-ui;color:#173b30}#spoorScreen #editorMore[open]{padding-bottom:8px}';document.head.append(editFirstStyle);
  document.body.append(dialog);const frameworkButton=document.createElement('button');frameworkButton.id='openLklFramework';frameworkButton.type='button';frameworkButton.textContent='LKL · eigen meetbasis';button.after(frameworkButton);frameworkButton.onclick=()=>open({framework:true,recenter:true});const syncFrameworkButton=()=>{frameworkButton.hidden=adapter.read().selectedPattern!=='LKL';};window.addEventListener('threeb-spoor-state',syncFrameworkButton);syncFrameworkButton();

  const $=id=>dialog.querySelector('#'+id),body=dialog.querySelector('tbody'),text=(message,error=false)=>{$('spoorScreenStatus').textContent=message;$('spoorScreenStatus').classList.toggle('error',error);};
  let original,working,dirty=false,saving=false,viewDirection,previewing=false,openNote=null,frameworkOnly=false,transferProposal=null,workflow=null;
  function syncConnectionControl(){const connected=Boolean(window.ThreeBGitHub?.connected);$('connectGithubSpoor').hidden=!window.ThreeBDatabaseWorkspace?.remote||connected;if(connected&&!saving&&/Verbind.*GitHub|GitHub-toegang.*verlopen/i.test($('spoorScreenStatus').textContent))text(dirty?'Wijzigingen nog niet bewaard.':'');}
  window.addEventListener('threeb-database-state',syncConnectionControl);
  document.addEventListener('pointerdown',e=>{if(openNote&&!e.target.closest('.spoor-note'))openNote.close();},true);
  $('reviewLklTransfer').onclick=()=>{if(dirty){text('Bewaar eerst je eigen basismetingen.',true);return;}try{transferProposal=adapter.transferProposal(original.direction);const target=$('lklTransferRows');target.replaceChildren();const table=document.createElement('table');table.className='lkl-transfer-table';const head=document.createElement('tr');for(const name of ['Spoor','Kop A','Romp A','Voorstel']){const th=document.createElement('th');th.textContent=name;head.append(th);}table.append(head);for(const item of transferProposal.items){const tr=document.createElement('tr');tr.dataset.transferTrack=item.track;const value=p=>{if(!p)return '—';const band=original.direction==='oost'?({west:'oost',oost:'west'}[p.band]||p.band):p.band;return ({west:'W',noord:'N',oost:'O',zuid:'Z'}[band]||'')+' '+SpoorScreenFormat.format(p.value);};for(const text of [item.track,item.available?value(item.route.kop.to):'—',item.available?value(item.route.romp.to):'—',item.available?'Afgeleid':item.reason]){const td=document.createElement('td');td.textContent=text;tr.append(td);}table.append(tr);}target.append(table);const count=transferProposal.items.filter(i=>i.available).length;$('acceptLklTransfer').disabled=!count;$('lklTransferInfo').textContent=count+' voorstellen beschikbaar. Eigen meetinvoer blijft behouden. Bij een andere basis beoordeel je de overdracht opnieuw.';$('lklTransferReview').hidden=false;}catch(error){text(error.message,true);}};
  $('acceptLklTransfer').onclick=()=>{if(dirty||!transferProposal)return;try{const n=adapter.acceptTransfer(transferProposal);load();text(n+' afgeleide +/−-sporen overgenomen. Je eigen basis en andere eigen meetinvoer zijn behouden.');}catch(error){text(error.message,true);}};
  $('toggleFrameworkLines').onclick=()=>{frameworkOnly=!frameworkOnly;updateFramework();};for(const [id,key] of [['lklNoseInstruction','neus'],['lklHeadInstruction','kop'],['lklBodyInstruction','romp']])$(id).textContent=ThreeBLklKarkas.instructions[key];
  $('connectGithubSpoor').onclick=()=>window.ThreeBDatabaseWorkspace?.showConnection();
  $('showTableAcquits').checked=adapter.showAcquits?.()!==false;$('showTableAcquits').onchange=()=>adapter.setShowAcquits($('showTableAcquits').checked);
  $('mobileTableOrientation').value=adapter.mobileOrientation?.()||'auto';$('mobileTableOrientation').onchange=()=>adapter.setMobileOrientation($('mobileTableOrientation').value);
  for(const table of ['klein','groot']){
    const field=$('desktopOrientation'+(table==='klein'?'Klein':'Groot'));field.value=adapter.desktopOrientations?.()[table]||'upright';
    field.onchange=()=>adapter.setDesktopOrientation(table,field.value);
  }
  const originStyle=document.createElement('style');originStyle.textContent='#spoorScreen .spoor-value-origin{margin-top:2px;text-align:center;font:12px/1.3 system-ui;color:#173b30}#spoorScreen .spoor-value-origin>summary{display:flex;align-items:center;justify-content:center;min-height:32px;padding:2px;list-style:none;cursor:pointer;text-decoration:underline;text-underline-offset:2px}#spoorScreen .spoor-value-origin>summary::-webkit-details-marker{display:none}#spoorScreen .spoor-origin-popover{position:fixed;left:50%;transform:translateX(-50%);bottom:var(--spoor-origin-bottom,126px);width:min(420px,calc(100vw - 32px));max-height:50dvh;overflow:auto;box-sizing:border-box;padding:12px;z-index:4400;background:#fffbed;border:1px solid #78988b;border-radius:8px;box-shadow:0 4px 18px #0004;text-align:left;font:14px/1.4 system-ui}#spoorScreen .spoor-origin-popover p{margin:0;overflow-wrap:anywhere}#spoorScreen .spoor-origin-popover button{float:right;min-width:44px;min-height:44px;margin:0 0 4px 8px}#spoorScreen .spoor-value-origin[data-value-owner=user]>summary{color:#16577a}#spoorScreen .spoor-value{font-weight:400!important}#spoorScreen .spoor-value[data-own-measurement=true]{font-weight:800!important}@media(pointer:coarse){#spoorScreen .spoor-value-origin>summary{min-height:44px}}';document.head.append(originStyle);
  document.addEventListener('pointerdown',event=>{if(!event.target.closest('.spoor-value-origin'))for(const item of dialog.querySelectorAll('.spoor-value-origin[open]'))item.open=false;});dialog.addEventListener('keydown',event=>{if(event.key==='Escape'&&dialog.querySelector('.spoor-value-origin[open]')){event.preventDefault();event.stopImmediatePropagation();for(const item of dialog.querySelectorAll('.spoor-value-origin[open]'))item.open=false;}},true);
  new ResizeObserver(()=>{for(const item of dialog.querySelectorAll('.spoor-value-origin[open]'))placeOriginPanel(item);}).observe(dialog.querySelector('footer'));
  const notesStyle=document.createElement('style');notesStyle.textContent='#spoorScreen .spoor-note-cell{width:26%;padding:2px}#spoorScreen .spoor-note-preview{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#spoorScreen .spoor-note-more{flex:none;margin-left:3px}#spoorScreen .spoor-note-button:has(.spoor-note-more:not([hidden])) .spoor-note-preview{text-overflow:clip}#spoorScreen .spoor-note-button{display:flex;align-items:center;width:100%;min-width:0;min-height:38px;padding:4px 6px;text-align:left;font:13px system-ui;background:#e4ece5;border:1px solid #8a9b91;border-radius:5px;color:#142e24}#spoorScreen .spoor-note-popup{position:fixed;z-index:4300;width:min(300px,calc(100vw - 16px));box-sizing:border-box;padding:10px;background:#fffbed;border:1px solid #8a9b91;border-radius:8px;box-shadow:0 4px 16px #0004;font:14px system-ui}#spoorScreen .spoor-note-popup[hidden]{display:none}#spoorScreen .spoor-note-popup textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;min-height:120px;font:16px/1.4 system-ui;resize:vertical}';document.head.append(notesStyle);
  const styleKey='3b-spoorscherm-stijlen-v1';
  try{const saved=JSON.parse(localStorage.getItem(styleKey)||'{}');for(const [id,value] of Object.entries(saved))if($(id)&&[...$(id).options].some(o=>o.value===value))$(id).value=value;}catch(_){}
  function symbols(tr,line){
    const row=working[line.key],arrow=SpoorScreenFormat.arrow(row.V,row.A,original.geometry,original.direction,$('spoorArrowStyle').value);
    for(const side of ['V','L','R','A']){const symbol=tr.querySelector('.spoor-symbol[data-side='+side+']');if(!symbol)continue;symbol.textContent=side==='L'?'↔':side==='R'?SpoorScreenFormat.contact(row.A?.band,original.direction,$('spoorContactStyle').value):arrow;const directions={'⇗':'noordoost','↗':'noordoost','⇘':'zuidoost','↘':'zuidoost','⇙':'zuidwest','↙':'zuidwest','⇖':'noordwest','↖':'noordwest','⇑':'noord','↑':'noord','⇓':'zuid','↓':'zuid','⇒':'oost','→':'oost','⇐':'west','←':'west'};const band=original.direction==='oost'?({west:'oost',oost:'west'}[row.A?.band]||row.A?.band):row.A?.band;
      const label=side==='L'?'Afstootlengte in centimeter':side==='R'?'Raakpunt met de '+band+'band':side+' · speelrichting '+(directions[arrow]||'onbekend');symbol.setAttribute('aria-label',label);symbol.title=label;}
  }
  function updateFramework(){
    if(!original)return;const lkl=original.selectedPattern==='LKL',section=$('lklFramework');section.hidden=!lkl;
    for(const tr of body.rows){const anchor=['neus','kop','romp'].includes(tr.dataset.line);tr.hidden=lkl&&frameworkOnly&&!anchor;tr.classList.toggle('lkl-karkas-anchor',lkl&&anchor);}
    if(!lkl)return;
    const lines=original.lines.map(line=>{const row=working[line.key],A={...row.A};let contactValid=true;try{SpoorGeometry.contact(row.V,A,original.geometry);}catch(_){contactValid=false;}if(A.inputMethod==='contact')try{const contact=SpoorGeometry.contact(row.V,A,original.geometry);A.contactCurrent=contact.band===A.manualContact?.band&&Math.abs(contact.value-A.manualContact.value)<1e-4;}catch(_){A.contactCurrent=false;}return {...line,V:row.V,A,contactValid};});
    const result=ThreeBLklKarkas.status(lines,original.userMustMeasure);section.dataset.complete=String(result.complete);$('lklFrameworkStatus').textContent=(result.complete?'Eigen meetbasis compleet':'Eigen meetbasis nog onvolledig')+' · '+result.count+'/3 meetlijnen ingebracht'+(dirty?' · nog niet bewaard':'');
    if(original.userMustMeasure){
      if(original.transferInfo){section.dataset.complete='true';$('lklFrameworkStatus').textContent='Afgeleid uit je gemeten '+original.transferInfo.baseTrack+' en Kruins meetserie'+(dirty?' · eigen aanvulling nog niet bewaard':'');}
      $('lklFrameworkStatus').textContent+=' · actief: '+original.activeSource;
      if(original.transferExpired)$('lklFrameworkStatus').textContent+=' · basis gewijzigd: bekijk de overdracht opnieuw';
    }
    $('lklTransferOffer').hidden=!original.canTransfer;$('reviewLklTransfer').disabled=dirty;

    $('lklFrameworkChecks').textContent=['neus','kop','romp'].map(key=>({neus:'Neus',kop:'Kop R of A',romp:'Rompmeting · met bekend kijkpunt A'}[key])+': '+(result.checks[key]?'ingebracht':'meting ontbreekt')).join(' · ');
    $('lklFrameworkUserRule').hidden=!original.userMustMeasure;if(original.userMustMeasure){$('lklFrameworkUserRule').textContent=original.transferExpired?'Je basis is gewijzigd. Open je basisspoor en beoordeel de overdracht opnieuw. Intussen blijft Kruin voor dit spoor actief.':original.transferInfo?'Dit spoor is afgeleid uit je eigen gemeten basis. Je kunt desgewenst extra eigen metingen toevoegen.':'Eerst je eigen metingen van alle drie. Tot die compleet zijn blijft de tafel Kruin tonen; je conceptmetingen worden apart bewaard.';if(original.transferInfo)$('lklFrameworkChecks').textContent='Eigen aanvullingen: '+result.count+'/3 meetlijnen. Aanvullen is optioneel.';}
    $('toggleFrameworkLines').textContent=frameworkOnly?'Alle lijnen tonen':'Alleen meetbasis tonen';
  }
  function placeOriginPanel(details){const footer=dialog.querySelector('footer').getBoundingClientRect();details.style.setProperty('--spoor-origin-bottom',Math.max(76,innerHeight-footer.top+12)+'px');}
  function provenance(tr,line){
    const row=working[line.key];
    function show(side,p){const input=tr.querySelector('.spoor-value[data-side='+side+']');if(!input)return;const displayed=line.calculatedOnly?{value:p?.value,status:'calculated',source:'automatic'}:p;ThreeBValueOrigin.decorate(input,displayed);const ownWeight=line.calculatedOnly?400:ThreeBValueOrigin.editorWeight(p,adapter.inputOwner?.()||'user');input.style.fontWeight=String(ownWeight);input.dataset.ownMeasurement=String(ownWeight===800);const source=ThreeBValueOrigin.editorOrigin(displayed,adapter.inputOwner?.()==='kruin'?'kruin':null),pending=row.changed.has(side)||(side==='R'&&row.A?.inputMethod==='contact'&&row.changed.has('A'));
      let details=tr.querySelector('[data-origin-side='+side+']');if(!details){details=document.createElement('details');details.className='spoor-value-origin';details.dataset.originSide=side;const summary=document.createElement('summary'),panel=document.createElement('div'),close=document.createElement('button');panel.className='spoor-origin-popover';close.type='button';close.textContent='×';close.setAttribute('aria-label','Meetstatus sluiten');close.onclick=()=>{details.open=false;summary.focus({preventScroll:true});};panel.append(close,document.createElement('p'));details.append(summary,panel);details.ontoggle=()=>{if(details.open){placeOriginPanel(details);for(const other of dialog.querySelectorAll('.spoor-value-origin[open]'))if(other!==details)other.open=false;}};input.closest('td').append(details);}
      const detail=pending?(source.kind==='calculated'?'Berekend · voorvertoning':(source.owner==='user'?'Eigen':source.owner==='kruin'?'Kruin':source.label)+' · ingevoerd')+' · nog niet bewaard':source.detail;
      input.dataset.valueOwner=source.owner||'unknown';input.title=detail;input.setAttribute('aria-description',detail);details.dataset.valueOwner=source.owner||'unknown';details.dataset.valueKind=source.kind;details.querySelector('summary').textContent=source.label;details.querySelector('summary').setAttribute('aria-label',line.label+' '+side+': '+source.label+'; toon meetstatus');details.querySelector('p').textContent=line.label+' '+side+' · '+detail;
    }
    for(const side of ['V','A'])show(side,row[side]);
    const r=tr.querySelector('.spoor-value[data-side=R]');if(r){let entered=row.A?.inputMethod==='contact'&&row.A.manualContact;try{const contact=SpoorGeometry.contact(row.V,row.A,original.geometry);if(entered&&(entered.band!==contact.band||Math.abs(entered.value-contact.value)>1e-4))entered=null;}catch(_){entered=null;}show('R',entered?{value:entered.value,source:'user',inputOwner:row.A.inputOwner,editOwner:row.A.editOwner}:{value:r.value===''?null:0,status:'calculated'});}
  }
  function refresh(tr,line){
    const band=working[line.key].A?.band,shown=original.direction==='oost'?({west:'oost',oost:'west'}[band]||band):band,label=tr.querySelector('.spoor-arrival-band-label');if(label)label.textContent=shown||'';
    provenance(tr,line);const input=tr.querySelector('.spoor-value[data-side=R]');
    if(!input){symbols(tr,line);return;}
    try{input.value=SpoorScreenFormat.format(SpoorGeometry.contact(working[line.key].V,working[line.key].A,original.geometry).value);input.setCustomValidity('');}
    catch(error){input.value='';input.title=error.message;input.setCustomValidity('');}
    provenance(tr,line);symbols(tr,line);
  }
  function controls(td,line,side){
    const row=working[line.key],p=side==='L'?{value:row.lengthCm}:side==='R'?null:row[side];
    if(p?.kind==='acquit'){td.textContent='S'+(Number(p.offset)?(Number(p.offset)>0?'+':'')+p.offset:'');td.className='start';return;}
    const wrap=document.createElement('div');wrap.className='spoor-point';const symbol=document.createElement('span');symbol.className='spoor-symbol';symbol.dataset.side=side;symbol.setAttribute('role','img');
    const input=document.createElement('input');input.type='text';input.className='spoor-value';input.dataset.side=side;input.value=SpoorScreenFormat.format(p?.value);input.placeholder='·';input.autocomplete='off';input.spellcheck=false;input.disabled=Boolean(window.ThreeBDatabaseWorkspace?.required&&!window.ThreeBDatabaseWorkspace.active)||line.terminal||side==='L'&&!original.strokeLimits||side==='V'&&line.editableV===false||side==='A'&&line.editableA===false||side==='R'&&line.editableA===false;input.setAttribute('aria-label',side==='L'?'Neus afstootlengte in cm':line.label+' '+side+' waarde');
    if(p?.inputReference&&(p.band!==p.inputReference.band||Math.abs(p.value-p.inputReference.value)>.125)){input.title='Afgeleid uit karkas; opgeslagen meting '+SpoorScreenFormat.format(p.inputReference.value);input.classList.add('spoor-reference-diff');}
    if(side==='A'){const label=document.createElement('small');label.className='spoor-arrival-band-label';const band=row.A?.band;label.textContent=original.direction==='oost'?({west:'oost',oost:'west'}[band]||band):band;label.style.cssText='display:block;text-align:center;font:11px system-ui';td.append(label);if(['been','romp'].includes(line.key)&&!line.terminal){input.title=line.key==='been'?'Onder 20: Oost · boven 20: Noord. 20 is niet eenduidig.':'Getal behoudt de getoonde band. Band wijzigen: '+(original.direction==='oost'?'Oost':'West')+' 10 of Zuid 40.';}}
    wrap.append(input,symbol);if(side==='L'){const unit=document.createElement('small');unit.className='spoor-unit';unit.textContent='cm';wrap.append(unit);}td.prepend(wrap);
    input.oninput=()=>{
      try{
        const parsed=line.key==='romp'&&(side==='A'||side==='R')?SpoorScreenFormat.arrival(input.value,row.A?.band,original.direction):{value:SpoorScreenFormat.parse(input.value),band:row.A?.band};
        const value=parsed.value;let arrivalBand=parsed.band;
        if(line.key==='been'&&!line.terminal&&(side==='A'||side==='R')){
          const longBand=line.key==='been'?'oost':'west',shortBand=line.key==='been'?'noord':'zuid',shown=original.direction==='oost'?({west:'oost',oost:'west'}[longBand]||longBand):longBand;
          if(value===null||value<0||value>40||value===20)throw Error(line.label+': onder 20 = '+shown+', boven 20 = '+shortBand+' (tot 40). 20 is niet eenduidig.');
          arrivalBand=value<20?longBand:shortBand;
        }
        if(side==='L'){
          const limits=original.strokeLimits;if(value===null||!limits||value<limits.min-1e-6||value>limits.max+1e-6)throw Error('Lengte buiten bereik ('+Math.ceil(limits?.min||0)+'–'+Math.floor(limits?.max||0)+' cm).');row.lengthCm=value;row.changed.add('L');
        }else if(side==='R'){
          if(value===null)throw Error('Vul het raakpunt in, of kies Herlaad.');
          const r={band:arrivalBand,value},a=line.editableV===false&&row.startBall?SpoorGeometry.arrivalFromBall(row.startBall,r,original.geometry):SpoorGeometry.arrival(row.V,r,original.geometry);row.A={...row.A,...a,inputMethod:'contact',inputOwner:adapter.inputOwner?.()||'user',manualContact:{band:r.band,value:r.value}};row.changed.add('A');
          td.parentElement.querySelector('.spoor-value[data-side=A]').value=SpoorScreenFormat.format(a.value);
        }else{row[side]={...row[side],...(side==='A'?{band:arrivalBand,manualContact:null}:{}),value,source:'user',status:'edited',userAdjusted:true,inputMethod:'value',inputOwner:adapter.inputOwner?.()||'user'};row.changed.add(side);}
        if(line.editableV===false&&row.startBall&&(side==='A'||side==='R')){row.V={...row.V,...SpoorGeometry.departureFromBall(row.startBall,row.A,row.V.band,original.geometry)};td.parentElement.querySelector('.spoor-value[data-side=V]').value=SpoorScreenFormat.format(row.V.value);}
        input.setCustomValidity('');dirty=true;preview();if(side!=='R')refresh(td.parentElement,line);else{provenance(td.parentElement,line);symbols(td.parentElement,line);}text('Wijzigingen nog niet bewaard.');workflow?.refresh();
      }catch(error){input.setCustomValidity(error.message);text(error.message,true);}
    };
    input.onblur=()=>{if(input.checkValidity()&&input.value!=='')input.value=SpoorScreenFormat.format(line.key==='romp'&&(side==='A'||side==='R')?SpoorScreenFormat.arrival(input.value,row.A?.band,original.direction).value:SpoorScreenFormat.parse(input.value));};
  }
  function changes(){const list=[];for(const [line,row] of Object.entries(working||{}))for(const side of row.changed)list.push({line,side,point:side==='N'?{value:row.note}:side==='L'?{value:row.lengthCm}:row[side]});return list;}
  function clearPreview(){previewing=true;try{adapter.clearPreview?.();}finally{previewing=false;}}
  function preview(){if(!adapter.preview)return;previewing=true;try{const updated=adapter.preview(original,changes());for(const line of updated.lines){const row=working[line.key],tr=[...body.rows].find(r=>r.dataset.line===line.key);row.startBall=line.startBall;for(const side of ['V','A']){if(!row.changed.has(side))row[side]=structuredClone(line[side]);const el=tr.querySelector('.spoor-value[data-side='+side+']');if(el&&document.activeElement!==el)el.value=SpoorScreenFormat.format(row[side]?.value);}refresh(tr,line);}updateFramework();}finally{previewing=false;}}
  function noteCell(tr,line){
    const td=document.createElement('td'),wrap=document.createElement('div'),button=document.createElement('button'),popup=document.createElement('div'),label=document.createElement('label'),input=document.createElement('textarea');td.className='spoor-note-cell';wrap.className='spoor-note';button.type='button';button.className='spoor-note-button';const first=document.createElement('span'),more=document.createElement('span');first.className='spoor-note-preview';more.className='spoor-note-more';more.textContent='…';more.setAttribute('aria-label','Meer regels');button.append(first,more);const updatePreview=value=>{first.textContent=value.split(/\r?\n/)[0]||'—';more.hidden=!/\r?\n/.test(value);button.title=value||'Opmerking toevoegen';};updatePreview(line.note||'');button.setAttribute('aria-label','Opmerking '+line.label);button.setAttribute('aria-expanded','false');popup.className='spoor-note-popup';popup.hidden=true;label.textContent='Opmerking · '+line.label;input.value=line.note||'';input.rows=5;input.setAttribute('aria-label','Opmerking bij '+line.label);label.append(input);popup.append(label);wrap.append(button,popup);td.append(wrap);tr.append(td);
    let pinned=false,skipFocus=false;
    const hide=(force=false)=>{if(!force&&(pinned||popup.contains(document.activeElement)))return;pinned=false;popup.hidden=true;button.setAttribute('aria-expanded','false');if(openNote?.popup===popup)openNote=null;if(force&&popup.contains(document.activeElement))document.activeElement.blur();};
    const show=()=>{if(openNote&&openNote.popup!==popup)openNote.close();openNote={popup,close:()=>hide(true)};popup.hidden=false;button.setAttribute('aria-expanded','true');const box=button.getBoundingClientRect();popup.style.left=Math.max(8,Math.min(innerWidth-316,box.right-300))+'px';popup.style.top=Math.max(8,Math.min(innerHeight-210,box.bottom+4))+'px';};
    wrap.onpointerenter=e=>{if(e.pointerType!=='touch')show();};wrap.onpointerleave=()=>hide();button.onfocus=()=>{if(!skipFocus)show();};button.onclick=()=>{pinned=!pinned;if(pinned){show();input.focus();}else{button.blur();input.blur();hide(true);}};input.onblur=()=>{if(!wrap.matches(':hover'))hide();};input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide(true);skipFocus=true;button.focus();skipFocus=false;}};input.oninput=()=>{working[line.key].note=input.value;working[line.key].changed.add('N');updatePreview(input.value);dirty=true;text('Opmerking nog niet bewaard.');workflow?.refresh();};
  }
  function load(direction=viewDirection){
    transferProposal=null;$('lklTransferReview').hidden=true;openNote?.close();openNote=null;clearPreview();syncConnectionControl();
    original=adapter.read(direction);viewDirection=original.direction;working={};dirty=false;body.replaceChildren();const trackControl=$('editorTrackControl'),trackSelect=$('editorTrackSelect');trackControl.hidden=false;$('editorTableControl').hidden=trackControl.hidden;$('editorTableSelect').value=original.table;if(!trackControl.hidden){trackSelect.replaceChildren(...(adapter.editorTracks?.()||[original.spoor]).map(track=>new Option(track.replace('-','−'),track)));trackSelect.value=original.spoor;}
    window.ThreeBLineBasis.control(drawingControl,original.table,()=>{workflow?.refresh();});
    const comparison=$('spoorComparisonInfo');comparison.hidden=!(window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS);comparison.textContent=adapter.comparisonInfo?.()||'';comparison.title='Vergelijk deze tafelcode op desktop en telefoon. Bij verschillende codes zijn de getoonde tafelgegevens of instellingen niet gelijk.';
    $('spoorScreenTitle').textContent='Mijn spoor · '+original.spoor;$('spoorDirectionLabel').textContent='Neus naar '+(original.direction==='oost'?'Oost':'West');$('spoorDirectionHint').textContent=original.userMustMeasure?'Eigen metingen worden voor West en Oost apart bewaard. Zonder complete eigen meetbasis voor deze richting blijft Kruin actief. Linksom en rechtsom kunnen anders lopen door je afstoot en door de tafel.':'West en Oost hebben afzonderlijke meetgegevens.';
    $('spoorMeasurementHint').textContent=(original.startError?original.startError+'. ':original.selectedPattern&&original.selectedPattern!=='LKL'?'Eerste drie banden: '+original.actualPattern+'. ':original.actualPattern!=='LKL'?'Dit spoor valt buiten LKL ('+original.actualPattern+'). ':'')+(original.direction==='oost'?'Eigen Oost-meting: apart bewaard; de West-meting blijft behouden.':'');
    const missing=original.lines.flatMap(line=>['V','A'].filter(side=>(side==='V'?line.editableV:line.editableA)&&!Number.isFinite(line[side]?.value)).map(side=>line.label+' '+side));if(missing.length)$('spoorMeasurementHint').textContent+=' Onvolledig: '+missing.join(', ')+'. Vul de ontbrekende meetwaarden hier in; een volledige tekening is niet vereist.';const head=original.lines.find(line=>line.key==='kop')?.A;if(!head||head.value===null)$('spoorMeasurementHint').textContent+=' Kop A is nog niet gemeten; de tussenroute is onvolledig.';else if(head.source==='estimate')$('spoorMeasurementHint').textContent+=' Kop A is een schatting, geen meting.';
    $('spoorMeasurementHint').textContent+=original.selectedPattern==='LKL'?' Karkas LKL: Neus, Kop en Romp meten en inbrengen. Kop V is altijd berekend; Kop R of A is een meting. Zonder alle drie is dit nog een voorvertoning.':' Neus en Romp zijn leidend; Kop A is het meetanker. De tussenwaarden zijn afgeleid.';
    const sourceConflict=original.lines.find(line=>line.A?.sourceConflict)?.A?.sourceConflict;if(sourceConflict)$('spoorMeasurementHint').textContent+=' ZES: de bron vermeldt Kruis A op Oost; LKL verwacht West. De getoonde West-aankomst is berekend. De oorspronkelijke bronwaarde is bewaard; Kruin moet deze bandtoewijzing controleren.';
    for(const line of original.lines){working[line.key]={V:structuredClone(line.V),A:structuredClone(line.A),note:line.note||'',lengthCm:line.key==='neus'?original.strokeLengthCm:null,startBall:line.startBall,changed:new Set()};const tr=document.createElement('tr');tr.dataset.line=line.key;
      const th=document.createElement('th');th.scope='row';th.textContent=line.label;if(line.calculatedOnly){const label=document.createElement('small');label.textContent=' · Berekend';th.append(label);}tr.append(th);
      if(line.terminal){const small=document.createElement('span');small.className='terminal';small.textContent='Auto'+(line.fraction===.45?' · 45%':line.fraction===.5?' · ½':line.fraction===.25?' · ¼':'');th.append(small);}
      for(const side of ['V','R','A']){const td=document.createElement('td');if(line.terminal)td.className='automatic';controls(td,line,side);tr.append(td);}noteCell(tr,line);body.append(tr);refresh(tr,line);
    }
    const refs=original.lines.flatMap(line=>['V','A'].filter(side=>line[side]?.inputReference&&Math.abs(line[side].value-line[side].inputReference.value)>.125).map(side=>line.label+' '+side+': opgeslagen '+SpoorScreenFormat.format(line[side].inputReference.value)+', uit karkas '+SpoorScreenFormat.format(line[side].value)));if(refs.length)$('spoorMeasurementHint').textContent+=' Tussenmetingen bewaard als referentie: '+refs.join('; ')+'.';
    updateFramework();workflow?.refresh();
    dialog.style.setProperty('--spoor-symbol-size',$('spoorSymbolSize').value+'px');text(window.ThreeBDatabaseWorkspace?.required?(window.ThreeBDatabaseWorkspace.active?(window.ThreeBDatabaseWorkspace.remote?(window.ThreeBGitHub.connected?'':'Verbind met GitHub om te bewaren.'):'Lokale back-up · nog niet met GitHub verbonden.'):'Open eerst een SQLite-werkdatabase om je spoor te bewaren.'):window.THREEB_TEST_ENVIRONMENT?'TEST · bewaren in aparte browseropslag.':'Bewaar spoor om je wijzigingen vast te leggen.');
    if(sourceConflict)text('ZES: bron Kruis A Oost '+SpoorScreenFormat.format(sourceConflict.recordedValue)+' botst met LKL naar West. De getoonde West-aankomst is berekend; de bron blijft bewaard.');
  }
  for(const id of ['spoorArrowStyle','spoorContactStyle','spoorSymbolSize'])$(id).onchange=()=>{localStorage.setItem(styleKey,JSON.stringify(Object.fromEntries(['spoorArrowStyle','spoorContactStyle','spoorSymbolSize'].map(id=>[id,$(id).value]))));dialog.style.setProperty('--spoor-symbol-size',$('spoorSymbolSize').value+'px');for(const tr of body.rows)symbols(tr,original.lines.find(l=>l.key===tr.dataset.line));};
  let position;
  function place(next){const box=dialog.getBoundingClientRect();const left=Math.max(48-box.width,Math.min(innerWidth-48,next.left)),top=Math.max(-18,Math.min(innerHeight-32,next.top));position={left,top};dialog.style.left=left+'px';dialog.style.top=top+'px';}
  function recenter(){const box=dialog.getBoundingClientRect();place({left:(innerWidth-box.width)/2,top:Math.max(8,(innerHeight-box.height)/2)});}
  function open(options={}){
    if(dialog.open&&dirty){text('Bewaar of herlaad voordat je een andere lijn kiest.',true);return;}
    if(options.own){adapter.setCourseScope?.(false);if(options.table)adapter.selectEditorTable(options.table);if(options.track&&(adapter.editorTracks?.()||[]).includes(options.track))adapter.selectEditorTrack(options.track);}
    $('editorMore').open=false;$('spoorStyleConfig').open=false;frameworkOnly=Boolean(options.framework||options.line==='romp');load();if(!dialog.open)dialog.show();dialog.scrollTop=0;
    if(options.recenter||!position)recenter();else place(position);
    if(options.line){workflow?.selectLine(options.line);const row=[...body.rows].find(row=>row.dataset.line===options.line);row?.classList.add('selected-line');}
    document.querySelector('#closeSelectionMenu')?.click();document.querySelector('#closeOwnerMenu')?.click();
  }
  $('editorTableSelect').onchange=()=>{if(dirty||saving){$('editorTableSelect').value=original.table;text('Bewaar of herlaad eerst je wijzigingen.',true);return;}try{adapter.selectEditorTable($('editorTableSelect').value);load();recenter();}catch(error){text(error.message,true);}};
  $('editorTrackSelect').onchange=()=>{if(dirty||saving){$('editorTrackSelect').value=original.spoor;text('Bewaar of herlaad eerst je wijzigingen.',true);return;}try{adapter.selectEditorTrack($('editorTrackSelect').value);load();recenter();}catch(error){text(error.message,true);}};
  window.openThreeBSpoorScreen=open;window.ThreeBEditorEntry?.ready();button.onclick=()=>open({recenter:true});
  $('positionSpoorScreen').onclick=recenter;
  function fitExpandedConfig(){requestAnimationFrame(()=>{if(!dialog.open)return;const box=dialog.getBoundingClientRect();if(box.top>=0&&box.bottom>innerHeight-8)place({left:box.left,top:Math.max(8,innerHeight-box.height-8)});});}
  function showConfig(){$('editorMore').open=true;const config=$('spoorStyleConfig');config.open=true;fitExpandedConfig();config.scrollIntoView({block:'nearest'});$('showTableAcquits').focus({preventScroll:true});}
  $('configSpoorScreen').onclick=showConfig;
  $('spoorStyleConfig').ontoggle=()=>{ $('configSpoorScreen').setAttribute('aria-expanded',String($('spoorStyleConfig').open));if($('spoorStyleConfig').open)fitExpandedConfig(); };
  const courseActions=document.querySelector('#explanationCarousel .course-header-actions');if(courseActions){const measure=document.createElement('button');measure.type='button';measure.id='courseLklFramework';measure.textContent='Latere meetles · mijn Kop A';measure.onclick=()=>{if(dirty){text('Bewaar of herlaad eerst je meetinvoer.',true);return;}document.getElementById('closeExplanation')?.click();adapter.prepareLklCourse?.();open({framework:true,recenter:true});};courseActions.prepend(measure);const config=document.createElement('button');config.type='button';config.id='courseSpoorConfig';config.textContent='⚙ Config';config.onclick=()=>{open({recenter:true});showConfig();};courseActions.prepend(config);}

  window.ThreeBDemo?.install({read:track=>adapter.lesson1Data(track,'klein')});
  window.ThreeBVijfBandstoot?.install({read:track=>adapter.lesson1Data(track,'klein'),owner:()=>adapter.inputOwner?.()});
  window.installThreeBLklLesson?.(adapter);
  const course=document.querySelector('#explanationCarousel');
  if(course&&!document.getElementById('courseAcquitMotivation')){
    const motivation=document.createElement('p');motivation.id='courseAcquitMotivation';
    motivation.innerHTML='<a href="?cursus=waaier">Uitleg: Waaier en Parallel</a> · <a href="?cursus=les&amp;les=8">Karkas</a>';
    motivation.style.cssText='margin:8px 12px;line-height:1.45;max-width:70ch';
    const assessment=document.getElementById('courseAssessment');
    if(assessment?.parentElement)assessment.before(motivation);else course.append(motivation);
  }

  const header=dialog.querySelector('header');header.onpointerdown=event=>{
    if(event.button!==0||event.target.closest('button,a,input,select,textarea'))return;
    event.preventDefault();const box=dialog.getBoundingClientRect(),x=event.clientX,y=event.clientY;header.setPointerCapture(event.pointerId);
    const move=e=>{if(e.pointerId===event.pointerId)place({left:box.left+e.clientX-x,top:box.top+e.clientY-y});};
    const end=e=>{if(e.pointerId!==event.pointerId)return;header.removeEventListener('pointermove',move);header.removeEventListener('pointerup',end);header.removeEventListener('pointercancel',end);};
    header.addEventListener('pointermove',move);header.addEventListener('pointerup',end);header.addEventListener('pointercancel',end);
  };
  window.addEventListener('resize',()=>{if(dialog.open&&position)place(position);});
  window.addEventListener('threeb-spoor-state',()=>{if(!dialog.open||saving||previewing)return;if(dirty){text('Tafel gewijzigd; bewaar of herlaad vóór verdere edits.',true);return;}load();});
  function close(){if(saving)return;if(dirty&&!confirm('Niet-bewaarde spoorwijzigingen verwerpen en sluiten?'))return;dirty=false;openNote?.close();dialog.close();clearPreview();}
  $('closeSpoorScreen').onclick=close;dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});dialog.addEventListener('cancel',e=>{e.preventDefault();close();});$('reloadSpoorScreen').onclick=()=>{if(!saving)load();};
  window.hasThreeBSpoorChanges=()=>dirty||saving;
  $('saveSpoorScreen').onclick=async()=>{
    if(saving)return;if(window.ThreeBDatabaseWorkspace?.required&&!window.ThreeBDatabaseWorkspace.active){text('Open eerst je SQLite-werkdatabase via Open werkdatabase. Daarna bewaart Bewaar spoor in die database.',true);return;}for(const input of dialog.querySelectorAll('.spoor-value'))if(!input.reportValidity())return;if(!dirty&&!window.ThreeBDatabaseWorkspace?.active){text('Geen gewijzigde waarden.');return;}
    const edits=changes();clearPreview();
    saving=true;for(const el of dialog.querySelectorAll('input,textarea,select,button'))el.disabled=true;text('Bewaren…');
    try{await adapter.save(original,edits);if(window.ThreeBWorkingCopy?.enabled&&!await window.ThreeBWorkingCopy.flush())throw Error("Nog niet op dit apparaat bewaard. Houd dit tabblad open en bewaar JSON of online.");load();text(adapter.lastSaveMessage?.()||(window.ThreeBDatabaseWorkspace?.active?(window.ThreeBDatabaseWorkspace.remote?window.ThreeBDatabaseWorkspace.saveMessage:'Spoor bewaard in SQLite · lokale back-up; niet op GitHub.'):original.direction==='oost'?'Oost-meting apart bewaard in deze browser.':window.THREEB_TEST_ENVIRONMENT?'Spoor bewaard in de testbrowser.':'Spoor bewaard.'));return true;}
    catch(error){preview();text(error.message,true);if(window.ThreeBDatabaseWorkspace?.remote&&!window.ThreeBGitHub.connected)window.ThreeBDatabaseWorkspace.showConnection();return false;}
    finally{saving=false;for(const el of dialog.querySelectorAll('button,textarea,select'))el.disabled=false;if(dirty)for(const tr of body.rows)if(!original.lines.find(l=>l.key===tr.dataset.line).terminal)for(const el of tr.querySelectorAll('input'))el.disabled=false;workflow?.refresh();}
  };
  workflow=window.installThreeBEditorWorkflow?.({adapter,dialog,read:()=>original&&({...original,strokeLengthCm:working.neus?.lengthCm??original.strokeLengthCm,lines:original.lines.map(line=>({...line,V:working[line.key]?.V||line.V,A:working[line.key]?.A||line.A,pendingSides:[...(working[line.key]?.changed||[])]}))}),isDirty:()=>dirty,isSaving:()=>saving,save:()=>$('saveSpoorScreen').onclick(),status:text});
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  if((window.THREEB_TEST_ENVIRONMENT||window.THREEB_PRODUCTION_TOOLS)&&document.getElementById('databaseWorkspace')){
    const sidebar=document.createElement('aside');sidebar.id='desktopWorkbench';sidebar.setAttribute('aria-label','Kruin configureren');
    const quick=document.createElement('button');quick.id='desktopOpenSpoor';quick.type='button';quick.textContent='Spoorscherm · V / R / A';quick.onclick=()=>open({recenter:true});
    document.body.append(sidebar);
    const nodes=[document.getElementById('databaseWorkspace'),document.getElementById('bandDock'),document.getElementById('mobilePreview'),document.querySelector('.onscreen-control-menuPanel')].filter(Boolean),anchors=nodes.map(node=>{const anchor=document.createComment('workbench-original-position');node.before(anchor);return anchor;});
    const dock=document.getElementById('bandDock');const grip=dock?.querySelector('.band-drag-handle');if(grip)grip.textContent='⋮⋮ Verplaats menu';
    dock?.addEventListener('pointerdown',event=>{
      if(!document.body.classList.contains('test-desktop-workbench')||event.button!==0||!event.target.closest('.band-drag-handle'))return;
      if(!dock.classList.contains('workbench-menu-floating')){const box=dock.getBoundingClientRect();dock.classList.add('workbench-menu-floating');document.body.append(dock);dock.style.left=box.left+'px';dock.style.top=box.top+'px';adapter.setDockPosition?.(box.left,box.top);adapter.floatDock?.();}
    },true);
    let previous=null;
    const layout=()=>{const desktop=innerWidth>=1000&&!matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('test-desktop-workbench',desktop);if(desktop===previous)return;previous=desktop;
      if(desktop){sidebar.append(nodes[0]);if(dock){if(adapter.dockFloating?.()){dock.classList.add('workbench-menu-floating');document.body.append(dock);const saved=adapter.dockPosition?.();if(saved)adapter.setDockPosition(saved.x*innerWidth,saved.y*innerHeight);}else{dock.classList.remove('workbench-menu-floating');sidebar.append(dock);}}sidebar.append(quick);for(const node of nodes.slice(2))sidebar.append(node);}else{nodes.forEach((node,i)=>{node.classList.remove('workbench-menu-floating');anchors[i].after(node);});quick.remove();}
      requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
    };
    window.addEventListener('resize',layout);layout();
  }

  window.installThreeBCleanConfig?.();
  window.ThreeBUCourseQr?.inMenu();
  window.ThreeBLklMeetcontrole?.install(adapter);
  window.ThreeBMijnSpoor?.install(adapter);
  window.ThreeBNextChoice?.install(adapter);

};
