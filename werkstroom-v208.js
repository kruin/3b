/* One current line, explicit review marks, and resume within the current track. */
(() => {
  'use strict';
  window.installThreeBEditorWorkflow=({adapter,dialog,read,isDirty,isSaving,save,status})=>{
    if(window.THREEB_DESKTOP_MOBILE_PREVIEW)return {refresh(){},selectLine(){}};
    const $=s=>dialog.querySelector(s),table=$('#editorValues');
    const panel=document.createElement('section');panel.id='editorTask';panel.innerHTML='<p id="editorTaskContext"></p><label>Lijn <select id="editorLineSelect" aria-label="Huidige lijn"></select></label><p id="editorTaskInstruction"></p><section id="editorLineBasis"></section><a id="editorKopExplanation" href="doc/kop-a.html?v=v208-r147" target="_blank" rel="noopener">Waarom Kop A nodig is</a><p id="editorTaskProgress" role="status"></p><label class="task-check"><input id="editorLineDone" type="checkbox"> Lijn afgerond</label><button id="editorAllLines" type="button" aria-pressed="false">Alle lijnen</button><button id="editorObserve" type="button" hidden>Meetwaarneming vastleggen</button>';
    table.before(panel);
    const nav=document.createElement('div');nav.id='editorTaskNav';nav.innerHTML='<button id="editorPreviousLine" type="button">← Vorige lijn</button><button id="editorContinueLine" type="button">Bewaar & verder →</button>';
    $('#saveSpoorScreen').before(nav);
    const style=document.createElement('style');style.textContent='#spoorScreen #editorTask{border-top:1px solid #bac9bd;padding-top:6px}#editorTaskContext,#editorTaskProgress,#editorTaskInstruction{font:14px/1.35 system-ui;margin:4px 0}#editorLineBasis{font:14px/1.35 system-ui;margin:6px 0}#editorLineBasis p{margin:4px 0}#editorLineBasis summary{cursor:pointer;min-height:36px;display:flex;align-items:center}#editorLineBasis ul{padding-left:20px}#editorTask label{display:flex;align-items:center;gap:8px}#editorTask select{min-width:0;max-width:100%;min-height:44px;font:inherit}#editorTask .task-check{display:inline-flex;margin-right:8px;min-height:44px;font:14px system-ui}#editorLineDone{width:22px;height:22px;min-height:22px}#editorAllLines{float:right;font:13px system-ui;min-height:36px}#editorValues tr[hidden]{display:none!important}#editorTaskNav{display:flex;gap:6px;width:100%;flex-wrap:wrap}#editorTaskNav button{flex:1;min-height:44px}#editorContinueLine{background:#176f4f;color:white;font-weight:700}#editorTaskTables{box-sizing:border-box;max-width:calc(100vw - 24px);width:420px;max-height:90dvh;overflow:auto;background:#faf8ef;color:#173b30;border:2px solid #176f4f;border-radius:12px;padding:16px;font:16px system-ui}#editorTaskTables button{min-height:44px;font:inherit;margin:4px;padding:8px}#editorTaskTables::backdrop{background:#0007}#openKruinTables{min-height:48px;font:700 16px system-ui;padding:10px;border-radius:8px;background:#faf8ef;color:#173b30}#ownTableDock{position:fixed;left:12px;bottom:12px;z-index:2300;display:flex;gap:6px;flex-wrap:wrap;max-width:calc(100vw - 24px)}#ownTableDock>#openSpoorEditorMain{position:static}body:has(dialog[open])>#ownTableDock{display:none!important}';document.head.append(style);
    let current=null,all=false,scope=null,done={},lock=false;
    const point=p=>p?[p.band,Number.isFinite(p.value)?Math.round(p.value*1e6)/1e6:null,p.kind||null,p.source||null,p.inputOwner||p.editOwner||null,p.inputMethod||null,p.measurement===true]:null;
    const fingerprint=(line,o=read())=>JSON.stringify([o.geometry,line.key==='neus'?o.strokeLengthCm:null,line.startBall,point(line.V),point(line.A)]);
    const ordered=o=>o?.selectedPattern==='LKL'?[...['romp','kop','neus','nek','kruis','been'].map(key=>o.lines.find(l=>l.key===key)).filter(Boolean),...o.lines.filter(l=>!['romp','kop','neus','nek','kruis','been'].includes(l.key))]:o?.lines||[];
    function progress(){return adapter.workProgress?.()||{};}
    window.ThreeBWorkflowMarks=()=>{const o=dialog.open?read():adapter.read(),marks=dialog.open?done:progress().done||{};return {table:o.table,track:o.spoor,direction:o.direction,lines:o.lines.map(line=>({label:line.label,checked:!isDirty()&&marks[line.key]===fingerprint(line,o)}))};};
    function store(){adapter.saveWorkProgress?.({mode:'lkl-romp-kop-v1',currentLine:current,done:{...done}});}
    function guard(){if(lock||isSaving())return false;if(isDirty()){status('Bewaar of herlaad eerst deze lijn.',true);return false;}return true;}
    function context(){const o=dialog.open?read():adapter.read(),key=dialog.open?current:progress().currentLine,line=o?.lines.find(l=>l.key===key)||ordered(o)[0];return {table:o?.table,track:o?.spoor,line:line?.key,label:line?.label||'Neus',name:adapter.workTableName?.()||'Mijn tafel',doneCount:(o?.lines||[]).filter(l=>(dialog.open?done:progress().done)?.[l.key]===fingerprint(l,o)).length,lineCount:o?.lines.length||0};}
    function refresh(){
      const o=read();if(!o?.lines)return;
      const nextScope=[o.table,o.spoor,o.direction,adapter.workTableName?.()].join(':');
      if(scope!==nextScope){scope=nextScope;const p=progress();current=p.mode==='lkl-romp-kop-v1'?p.currentLine:null;done=p.mode==='lkl-romp-kop-v1'?{...p.done}:{};all=false;}
      if(!o.lines.some(l=>l.key===current))current=ordered(o)[0]?.key;
      for(const line of o.lines)if(done[line.key]&&done[line.key]!==fingerprint(line))delete done[line.key];
      if(!isDirty()&&!isSaving()&&JSON.stringify(progress().done||{})!==JSON.stringify(done))store();
      const select=$('#editorLineSelect');select.replaceChildren(...ordered(o).map(line=>new Option((done[line.key]?'✓ ':'')+line.label,line.key)));select.value=current;
      for(const row of table.tBodies[0].rows)row.hidden=!all&&row.dataset.line!==current;
      const index=ordered(o).findIndex(l=>l.key===current),count=o.lines.filter(l=>done[l.key]).length,complete=count===o.lines.length;
      $('#editorTaskContext').textContent=(adapter.workTableName?.()||'Mijn tafel');
      $('#editorTaskInstruction').textContent=o.lines.find(line=>line.key===current)?.calculatedOnly?(adapter.inputOwner?.()==='kruin'?'Berekende lijn · meetwaarneming apart vastleggen.':'Berekende lijn · bekijk het resultaat.'):o.selectedPattern!=='LKL'?'':current==='romp'?'Speel '+o.spoor+' tot hoogstens half Been. Noteer Romp V en A.':current==='kop'?'Meet Kop A fysiek: de aankomstrichting vlak vóór Noord, na herstel vanaf West.':current==='neus'?'Controleer de afstoot van dezelfde gespeelde '+o.spoor+'.':'';
      $('#editorLineBasis').hidden=o.selectedPattern!=='LKL';
      const basisRoute=Object.fromEntries(o.lines.map(line=>[line.key,{from:line.V,to:line.A}]));const basisLines=o.lines.map(line=>({...line,hiddenByMode:window.ThreeBDrawingMode?.get(o.table)!=='model'&&window.ThreeBLineBasis.drawing(basisRoute,line.key).enough&&window.ThreeBLineBasis.drawing(basisRoute,line.key).model}));
      window.ThreeBLineBasis.panel($('#editorLineBasis'),basisLines,current,{owner:adapter.inputOwner?.()||'user'});
      $('#editorKopExplanation').hidden=o.selectedPattern!=='LKL'||current!=='kop';
      $('#editorTaskProgress').textContent=(complete?'✓ Spoor afgerond':count+'/'+o.lines.length+' lijnen afgerond')+' · lijn '+(index+1)+'/'+o.lines.length;
      $('#editorLineDone').checked=Boolean(done[current]);$('#editorLineDone').disabled=isDirty()||isSaving()||lock;
      $('#editorPreviousLine').disabled=index<=0||isSaving()||lock;
      $('#editorContinueLine').disabled=isSaving()||lock;$('#editorContinueLine').textContent=isDirty()?'Bewaar & verder →':index===o.lines.length-1?'✓ Rond lijn af':'✓ Lijn klaar · verder →';
      $('#editorAllLines').setAttribute('aria-pressed',String(all));$('#editorAllLines').textContent=all?'Alleen huidige lijn':'Alle lijnen';
      $('#editorObserve').hidden=adapter.inputOwner?.()!=='kruin'||!window.ThreeBDatabaseWorkspace?.active||o.selectedPattern!=='LKL'||o.direction!=='west';$('#editorObserve').textContent='Meting bij '+(o.lines.find(l=>l.key===current)?.label||'deze lijn')+' vastleggen';window.dispatchEvent(new CustomEvent('threeb-editor-task',{detail:context()}));
    }
    function selectLine(key){if(!guard()){refresh();return;}current=key;all=false;store();adapter.focusWorkLine?.(current);refresh();}
    $('#editorLineSelect').onchange=()=>selectLine($('#editorLineSelect').value);
    $('#editorPreviousLine').onclick=()=>{const lines=ordered(read()),i=lines.findIndex(l=>l.key===current);if(i>0)selectLine(lines[i-1].key);};
    $('#editorObserve').onclick=()=>{if(!guard())return;const o=read();window.ThreeBMijnSpoor?.open?.({table:o.table,track:o.spoor,line:current,edit:true});};$('#editorAllLines').onclick=()=>{all=!all;refresh();};
    function mark(checked){
      const line=read().lines.find(l=>l.key===current);
      if(checked&&dialog.querySelector('.spoor-value:invalid'))throw Error('Corrigeer eerst de ongeldige invoer.');
      if(checked&&(!line||![line.V,line.A].every(p=>Number.isFinite(p?.value))))throw Error('Deze lijn mist nog waarden. Bewaar een concept met Bewaar spoor.');
      if(checked&&read().selectedPattern==='LKL'){const own=p=>window.ThreeBValueOrigin.editorWeight(p,adapter.inputOwner?.()||'user')===800;const contact=p=>p?.inputMethod==='contact'&&Number.isFinite(p.manualContact?.value)&&window.ThreeBValueOrigin.editorOrigin(p,adapter.inputOwner?.()==='kruin'?'kruin':null).owner===(adapter.inputOwner?.()||'user');if(current==='romp'&&![line.V,line.A].some(own)&&!contact(line.A))throw Error('Noteer eerst je eigen Romp V en A van de gespeelde '+read().spoor+'.');if(current==='kop'&&!own(line.A)&&!contact(line.A))throw Error('Meet Kop A fysiek met pionnen of profielmal en voer die waarde in. Een referentie of schatting volstaat niet.');}
      if(checked)done[current]=fingerprint(line);else delete done[current];store();refresh();
    }
    $('#editorLineDone').onchange=()=>{if(!guard()){refresh();return;}try{mark($('#editorLineDone').checked);}catch(e){status(e.message,true);refresh();}};
    $('#editorContinueLine').onclick=async()=>{
      if(lock||isSaving())return;lock=true;
      try{if(isDirty()&&!await save())return;mark(true);const lines=ordered(read()),i=lines.findIndex(l=>l.key===current);if(i<lines.length-1){current=lines[i+1].key;all=false;store();adapter.focusWorkLine?.(current);}status(i===lines.length-1?'Lijn gecontroleerd. Je blijft in '+read().spoor+'.':'Verder met '+lines[i+1].label+' · '+read().spoor+'.');}
      catch(e){status(e.message,true);}finally{lock=false;refresh();}
    };
    window.ThreeBEditorTask={context,resume:()=>{const c=context();window.ThreeBEditorEntry?.open({track:c.track,table:c.table,line:c.line});},refresh};
    if(adapter.inputOwner?.()==='kruin'){
      const hub=document.createElement('dialog');hub.id='editorTaskTables';hub.innerHTML='<h2>Mijn tafels · Kruin</h2><p>Meetwaarden: DB. Werkvoortgang: dit apparaat.</p><p data-kruin-current></p><button data-kruin-resume type="button">Verder met mijn spoor</button><div><button data-kruin-table="klein" type="button">Klein</button><button data-kruin-table="groot" type="button">Groot</button></div><button data-kruin-close type="button">Sluiten</button>';document.body.append(hub);
      const show=()=>{if(!guard())return;hub.querySelector('[data-kruin-current]').textContent=context().track+' · '+context().label+' · '+context().doneCount+'/'+context().lineCount+' afgerond';hub.showModal();};
      const b=document.createElement('button');b.id='openKruinTables';b.textContent='Mijn tafels';b.type='button';b.onclick=show;
      let dock=document.getElementById('ownTableDock');if(!dock){dock=document.createElement('div');dock.id='ownTableDock';document.body.append(dock);}const mountEntry=()=>{const entry=document.getElementById('openSpoorEditorMain');if(entry)dock.prepend(entry);};mountEntry();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountEntry,{once:true});dock.append(b);
      const inside=b.cloneNode(true);inside.removeAttribute('id');inside.onclick=show;dialog.querySelector('header>div').prepend(inside);
      hub.querySelector('[data-kruin-close]').onclick=()=>hub.close();hub.querySelector('[data-kruin-resume]').onclick=()=>{hub.close();window.ThreeBEditorTask.resume();};
      for(const button of hub.querySelectorAll('[data-kruin-table]'))button.onclick=()=>{hub.close();window.ThreeBEditorEntry?.open({table:button.dataset.kruinTable});};
    }
    return {refresh,selectLine};
  };
})();
