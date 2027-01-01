'use strict';
if(document.body.classList.contains('gis')){
'use strict';
(() => {
 const $ = (selector, scope = document) => scope.querySelector(selector);
 const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
 const query = $('#query'), rail = $('.bench aside'), menu = all('[data-key]');
 const panels = all('.project'), filters = all('[data-filter]');
 let active = 'trafficflow', filter = 'all';
 const pressed = (el, value) => el.setAttribute('aria-pressed',String(value));
 function centerSelection(){
   const selected = $('[aria-pressed=true]',rail);
   if (!selected || rail.clientWidth >= rail.scrollWidth) return;
   rail.scrollLeft += selected.getBoundingClientRect().left - rail.getBoundingClientRect().left
      - (rail.clientWidth-selected.clientWidth)/2;
 }
 function render(){
   const terms = query.value.toLowerCase().trim().split(/\s+/);
   const matches = menu.filter(button => {
     const inGroup = filter === 'all' || button.dataset.types.split(' ').includes(filter);
     button.hidden = !inGroup || !terms.every(term=>button.dataset.search.includes(term));
     return !button.hidden;
   });
   if(matches.length && !matches.some(el=>el.dataset.key === active)) active = matches[0].dataset.key;
   filters.forEach(button=>pressed(button,button.dataset.filter === filter));
   menu.forEach(button=>pressed(button,button.dataset.key === active && !button.hidden));
   panels.forEach(panel=>panel.hidden = !matches.length || panel.id !== active);
   $('.bench').hidden = !matches.length;
   $('.empty').hidden = !!matches.length;
   $('#count').textContent = matches.length+'개';
   centerSelection();
 }
 function switchLayer(panel,diagram){
   const img = $('img',panel), caption = $('figcaption span',panel);
   if (!img) return;
   img.hidden = diagram;
   $('.diagram',panel).hidden = !diagram;
   caption.textContent = img.dataset.failed ? '캡처를 불러오지 못해 개념도를 표시합니다.' : diagram ? '원본 개념도' : caption.dataset.original;
   all('[data-mode]',panel).forEach(b=>pressed(b,b.dataset.mode===(diagram?'diagram':'photo')));
   zoom(panel,0);
 }
 function zoom(panel,delta){
   const pan = $('.pan',panel), surface = $('.surface',panel);
   const factor = delta ? Math.max(1,Math.min(3,Number(surface.dataset.scale || 1)+delta*.5)) : 1;
   surface.dataset.scale = factor;
   surface.style.width = factor*100+'%';
   $('[data-zoom="0"]',panel).textContent = factor*100+'%';
   $('[data-zoom="-1"]',panel).disabled = factor===1;
   $('[data-zoom="1"]',panel).disabled = factor===3;
   pan.scrollLeft = (pan.scrollWidth-pan.clientWidth)/2;
   pan.scrollTop = factor===1 ? 0 : (pan.scrollHeight-pan.clientHeight)/2;
 }
 all('.surface img').forEach(img=>{
   const fallback = () => {
     const panel = img.closest('.project');
     img.dataset.failed = 'true';
     switchLayer(panel,true);
     $('.layers',panel).hidden = true;
   };
   img.addEventListener('error',fallback);
   if(img.complete && !img.naturalWidth) fallback();
 });
 query.addEventListener('input',render);
 window.addEventListener('resize',centerSelection);
 document.addEventListener('keydown',event=>{
   if(event.key==='/' && event.target!==query && !event.ctrlKey && !event.altKey && !event.metaKey){
     event.preventDefault();
     query.focus();
   }
 });
 document.addEventListener('click', event=>{
   const button = event.target.closest('button');
   if(!button)return;
   const d = button.dataset;
   if ('mode' in d) return switchLayer(button.closest('.project'), d.mode==='diagram');
   if ('zoom' in d){
     const panel = button.closest('.project');
     zoom(panel, Number(d.zoom));
     if(button.disabled)$('[data-zoom="0"]',panel).focus({preventScroll:true});
     return;
   }
   if ('filter' in d) filter = d.filter;
   if ('key' in d) active = d.key;
   if ('reset' in d){query.value=''; filter='all'; active='trafficflow';query.focus()}
   render();
 });
 render();
 document.body.classList.add('ready');
 centerSelection();
})();

} else if(document.querySelector('#search') && document.querySelector('#no-results')){
// Older cached homepage
'use strict';const buttons=[...document.querySelectorAll('[data-filter]')],cards=[...document.querySelectorAll('.card')],search=document.querySelector('#search'),count=document.querySelector('#count'),empty=document.querySelector('#no-results');let active='all';function apply(){const q=search.value.trim().toLowerCase();let n=0;for(const card of cards){const ok=(active==='all'||card.dataset.category.split(' ').includes(active))&&(!q||q.split(/\s+/).every(word=>card.dataset.search.includes(word)));card.hidden=!ok;if(ok)n++;}count.textContent=String(n).padStart(2,'0')+' PROJECTS';empty.hidden=n!==0;}for(const b of buttons){b.addEventListener('click',()=>{active=b.dataset.filter;for(const x of buttons){const selected=x===b;x.classList.toggle('active',selected);x.setAttribute('aria-pressed',String(selected));}apply();});}search.addEventListener('input',apply);apply();


}
