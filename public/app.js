'use strict';
if(document.body.classList.contains('gis')){
'use strict';
(() => {
 const $ = (selector, scope = document) => scope.querySelector(selector);
 const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
 const query = $('#query'), rail = $('.bench aside'), menu = all('[data-key]');
 const panels = all('.project'), filters = all('[data-filter]');
 let active = 'trafficflow', filter = 'all';
 const params = new URLSearchParams(location.search);
 const detail = panels.find(panel=>panel.id===params.get('project'));
 const focused = panels.find(panel=>panel.id===params.get('focus'));
 if(detail || focused) active=(detail || focused).id;
 if(detail){
   document.body.classList.add('reading');
   document.title=$('h2',detail).textContent+' · GS Lee Lab';
   $('link[rel=canonical]').href='https://gsleelab.com/?project='+detail.id;
   $('meta[name=description]').content=$('.desc',detail).textContent;
   $('#lead h1').textContent=$('h2',detail).textContent;
   $('#lead').prepend($('.return-link',detail));
   $('.tools').hidden=true;
   rail.hidden=true;
   $('.detail-link',detail).hidden=true;
   $('.study',detail).hidden=false;
   query.value='';
 }else{
   // Remember the list state when returning through browser history.
   const state=history.state;
   if(state && state.gis && panels.some(p=>p.id===state.gis)){
     active=state.gis;filter=state.filter;query.value=state.search;
   }
   all('.detail-link').forEach(link=>link.addEventListener('click',()=>{
     history.replaceState({gis:active,filter,search:query.value},'');
   }));
 }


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
 // Zoom the preview around the midpoint of the gesture. Leave normal page scrolling at 1x.
 function installViewer(panel){
   const pan=$('.pan',panel), surface=$('.surface',panel), bar=$('.zoom',panel);
   let scale=1, x=0, y=0, start, lastTap, down, drag;
   const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
   const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
   function paint(){
     const w=pan.clientWidth,h=pan.clientHeight;
     x=clamp(x,w*(scale-1)/2);
     y=clamp(y,h*(scale-1)/2);
     surface.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
     pan.classList.toggle('magnified',scale>1);
     $('[data-zoom="0"]',bar).textContent=Math.round(scale*100)+'%';
     all('[data-zoom="-1"]',panel).forEach(b=>b.disabled=scale<=1);
     all('[data-zoom="1"]',panel).forEach(b=>b.disabled=scale>=5);
   }
   function point(a,b=a){
     const rect=pan.getBoundingClientRect();
     return {x:(a.clientX+b.clientX)/2-rect.x-rect.width/2,
             y:(a.clientY+b.clientY)/2-rect.y-rect.height/2};
   }
   function set(next,origin={x:0,y:0},target=origin,base={x,y,scale}){
     scale=Math.max(1,Math.min(5,next));
     x=target.x+(base.x-origin.x)*scale/base.scale;
     y=target.y+(base.y-origin.y)*scale/base.scale;
     paint();
   }
   const toggle=p=>set(scale>1?1:2.5,p);
   function restart(touches){
     const [a,b]=touches;
     start=a?{x,y,scale,center:point(a,b),span:b?Math.max(1,distance(a,b)):0}:null;
   }
   pan.addEventListener('touchstart',e=>{
     restart(e.touches);
     if(e.touches.length>1){down=lastTap=null;if(e.cancelable)e.preventDefault()}
     else down={time:performance.now(),at:e.touches[0]};
   },{passive:false});
   pan.addEventListener('touchmove',e=>{
     const [a,b]=e.touches;
     if(!start||!a)return;
     if(down&&distance(a,down.at)>8)down=null;
     if(!b&&scale===1)return;
     if(e.cancelable)e.preventDefault();
     if(b&&!start.span)restart(e.touches);
     const next=b?start.scale*distance(a,b)/start.span:scale;
     set(next,start.center,point(a,b),start);
   },{passive:false});
   pan.addEventListener('touchend',e=>{
     const now=performance.now(),a=e.changedTouches[0];
     if(down && !e.touches.length && now-down.time<300 && distance(down.at,a)<8){
       if(lastTap&&now-lastTap.time<350&&distance(lastTap.at,a)<32){
         if(e.cancelable)e.preventDefault();
         toggle(point(a));lastTap=null;
       }else lastTap={at:a,time:now};
     }
     down=null;
     restart(e.touches);
   },{passive:false});
   pan.addEventListener('touchcancel',()=>{down=start=lastTap=null});
   pan.addEventListener('dblclick',e=>{if(!e.sourceCapabilities?.firesTouchEvents)toggle(point(e))});
   pan.addEventListener('pointerdown',e=>{
     if(e.pointerType==='touch'||scale===1||e.button!==0)return;
     pan.setPointerCapture(e.pointerId);
     drag={x:x-e.clientX,y:y-e.clientY};
   });
   pan.addEventListener('pointermove',e=>{
     if(!drag||!pan.hasPointerCapture(e.pointerId))return;
     x=drag.x+e.clientX;y=drag.y+e.clientY;paint();
   });
   pan.addEventListener('lostpointercapture',()=>{drag=null});
   pan.addEventListener('keydown',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey)return;
     if(['+','=','-','0'].includes(e.key))set(e.key==='0'?1:scale+(e.key==='-'?-.5:.5));
     else if(scale>1&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
       x+=e.key==='ArrowLeft'?48:e.key==='ArrowRight'?-48:0;
       y+=e.key==='ArrowUp'?48:e.key==='ArrowDown'?-48:0;paint();
     }else return;
     e.preventDefault();
   });
   new ResizeObserver(paint).observe(pan);
   paint();
   return delta=>set(delta?scale+delta*.5:1);
 }
 const viewers=new Map(panels.map(panel=>[panel,installViewer(panel)]));
 function zoom(panel,delta){viewers.get(panel)(delta)}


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
   if(!detail && event.key==='/' && event.target!==query && !event.ctrlKey && !event.altKey && !event.metaKey){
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
