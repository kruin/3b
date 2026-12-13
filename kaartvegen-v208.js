/* Touch navigation for the demo and the course cards. */
(() => {
  'use strict';
  const cards=[
    {
      root:'#courseExplanation',next:'#courseExplanationNext',previous:'#closeCourseExplanation',
      zones:'#courseExplanation > header,#courseExplanationBody',
      navigation:'nav',allowed:'#courseExplanation[open]'
    },
    {
      root:'#guidedDemo',next:'#demoNext',previous:'#demoPrevious',
      zones:'#demoTitleRow,#demoFigure,#demoText',navigation:'footer',
      allowed:'#guidedDemo'
    },
    {
      root:'#lklLesson1',next:'#nextLklExercise',previous:'#previousLklExercise',
      zones:'#lklLesson1 > header,#lklLesson1 .lkl-course-info,#lklLesson1:not([data-lesson="5"],[data-lesson="7"],[data-line="zelf-meten"]) .lkl-course-stage',
      navigation:'#lklStepNavigation',allowed:'#lklLesson1[open]:not([data-line="zelf-meten"])'
    },
    {
      root:'#meetsysteemIntro',next:'#nextMeetIntro',previous:'#previousMeetIntro',
      zones:'#meetsysteemIntro > header,#meetsysteemIntro .meet-intro-stage,#meetsysteemIntro .meet-intro-info',
      navigation:'.meet-intro-navigation',allowed:'#meetsysteemIntro[open]'
    },
    {
      root:'#meetbasisIntro',next:'#foundationNext',previous:'#foundationPrevious',
      zones:'#meetbasisIntro > header,#meetbasisIntro .foundation-table,#meetbasisIntro .foundation-info',
      navigation:'nav:has(> #foundationNext)',allowed:'#meetbasisIntro[open]'
    }
  ];
  const eligibleNext=':enabled:not([hidden],[data-course="true"])';
  const interactive='a,button,input,select,textarea,label,summary,[contenteditable],[role="button"],[role="slider"]';
  const style=document.createElement('style');
  style.textContent=`
    .card-swipe-hint{display:none}
    @media (hover:none) and (pointer:coarse){
      ${cards.map(({zones})=>zones).join(',')},.card-swipe-hint{touch-action:pan-y pinch-zoom}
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

    let start=null;
    root.addEventListener('touchstart',event=>{
      start=null;
      if(event.touches.length!==1||!root.matches(card.allowed)||
        !event.target.closest(card.zones+',.card-swipe-hint')||event.target.closest(interactive))return;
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
      if(Math.abs(x)<42||Math.abs(x)<1.5*Math.abs(y))return;
      const button=root.querySelector(x<0?card.next:card.previous);
      if(button&&(x<0?button.matches(eligibleNext):button.matches(':enabled:not([hidden])')))button.click();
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
