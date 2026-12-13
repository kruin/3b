/* Touch navigation for the demo and the course cards. */
(() => {
  'use strict';
  const cards=[
    {
      root:'#guidedDemo',next:'#demoNext',previous:'#demoPrevious',
      zones:'#demoTitleRow,#demoFigure,#demoText',navigation:'footer',
      allowed:'#guidedDemo'
    },
    {
      root:'#lklLesson1',next:'#nextLklExercise',previous:'#previousLklExercise',
      zones:'#lklLessonTitle,#lklExerciseTitle,#lklExerciseText',navigation:'#lklStepNavigation',
      allowed:'#lklLesson1[open]:not([data-line="zelf-meten"])'
    }
  ];
  const eligibleNext=':enabled:not([data-course="true"])';
  const interactive='a,button,input,select,textarea,label,summary,[contenteditable],[role="button"],[role="slider"]';
  const style=document.createElement('style');
  style.textContent=`
    .card-swipe-hint{display:none}
    @media (hover:none) and (pointer:coarse){
      [data-card-swipe-zone]{touch-action:pan-y pinch-zoom}
      ${cards.map(({allowed,next})=>allowed+':has('+next+eligibleNext+') .card-swipe-hint').join(',')}{
        display:block;grid-column:1/-1;margin:0;padding:10px 4px;font-size:.9rem;
      }
      ${cards.map(({allowed,next})=>allowed+' '+next+eligibleNext+':not(:focus)').join(',')}{
        position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;
        min-height:0!important;padding:0!important;overflow:hidden;clip-path:inset(50%);
      }
    }`;
  document.head.append(style);

  function mount(root,card){
    const navigation=root.querySelector(card.navigation);
    if(!navigation||navigation.querySelector('.card-swipe-hint'))return;
    const hint=document.createElement('span');
    hint.className='card-swipe-hint';
    hint.textContent='Veeg naar links voor de volgende kaart';
    navigation.prepend(hint);
    for(const zone of [...root.querySelectorAll(card.zones),hint])zone.dataset.cardSwipeZone='';

    let start=null;
    root.addEventListener('touchstart',event=>{
      start=null;
      if(event.touches.length!==1||!root.matches(card.allowed)||
        !event.target.closest('[data-card-swipe-zone]')||event.target.closest(interactive))return;
      const touch=event.touches[0];
      if(touch.clientX<24||touch.clientX>window.innerWidth-24)return;
      start={id:touch.identifier,x:touch.clientX,y:touch.clientY};
    },{passive:true});
    root.addEventListener('touchcancel',()=>{start=null;},{passive:true});
    root.addEventListener('touchend',event=>{
      const origin=start;
      start=null;
      if(!origin||event.touches.length||!root.matches(card.allowed))return;
      const touch=Array.from(event.changedTouches).find(t=>t.identifier===origin.id);
      if(!touch)return;
      const x=touch.clientX-origin.x,y=touch.clientY-origin.y;
      if(Math.abs(x)<60||Math.abs(x)<2*Math.abs(y))return;
      const button=root.querySelector(x<0?card.next:card.previous);
      if(button&&(x<0?button.matches(eligibleNext):!button.disabled))button.click();
    },{passive:true});
  }

  function initialize(){
    const scan=()=>{for(const card of cards){
      const root=document.querySelector(card.root);
      if(root)mount(root,card);
    }};
    scan();
    new MutationObserver(scan).observe(document.body,{childList:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else initialize();
})();
