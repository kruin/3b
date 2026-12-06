/* Read-only diagram controls. There is no measurement storage or calculation of a user's shot. */
(() => {
 'use strict';
 for(const button of document.querySelectorAll('[data-toggle-arrival]')){
  const card=document.getElementById(button.dataset.toggleArrival),group=card.querySelector('[data-arrival-directions]'),show=button.textContent;
  button.addEventListener('click',()=>{const visible=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(visible));group.toggleAttribute('hidden',!visible);button.textContent=visible?'Verberg de aankomstlabels':show;});
 }
})();
