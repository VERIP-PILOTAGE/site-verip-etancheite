/* Apparition des pages (02/01/2027) : textes, photos et boutons glissent de la droite vers la gauche, ligne par ligne.
   Chargé dans <head>. Sans JavaScript, ou si le visiteur a demandé moins d'animations, la page s'affiche normalement. */
(function(){
 var h=document.documentElement;
 if(!('IntersectionObserver' in window)||!h.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 h.classList.add('g-attente');
 var DUREE=800,PAS=95,TOTAL=1900,COURBE='cubic-bezier(.2,.7,.2,1)',MAX_MOTS=220;
 /* blocs qui glissent d'un seul tenant */
 var UNITES='.defile,figure,.btn,.ico,iframe,table,summary,#wiz,.etapes,.grille,img';
 /* encadrés : l'encadré glisse, puis son contenu ligne par ligne */
 var CADRES='.card,.mc,.svc>a,.diff>div,.stats>div';
 /* textes découpés en lignes */
 var TEXTES='h1,h2,h3,h4,p,li,dt,dd,.kicker,.crumb,.svc>a>b,.svc>a>span,.diff>div>b,.stats b,.stats span';
 var TOUT=UNITES+','+CADRES+','+TEXTES;
 function genre(e){return e.matches(UNITES)?'u':e.matches(CADRES)?'c':'t'}
 function marquer(zone){
  var l=[];
  [].forEach.call(zone.querySelectorAll(TOUT),function(e){
   var p=e.parentElement&&e.parentElement.closest(UNITES);if(p&&zone.contains(p))return;
   var g=genre(e);
   if(g==='t'){
    if(e.parentElement.closest(TEXTES)&&!e.parentElement.closest(TEXTES).querySelector(UNITES))return; /* déjà pris par le texte qui le contient */
    if(e.querySelector(UNITES))return; /* ses boutons ou images glissent séparément */
    if(!e.textContent.trim())return;
   }
   e.setAttribute('data-g',g);l.push(e)});
  return l}
 function mots(e){
  if(/flex|grid/.test(getComputedStyle(e).display))return null;
  var w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),n,t=[],s=[];while(n=w.nextNode())if(/\S/.test(n.data))t.push(n);
  var nb=0;t.forEach(function(x){nb+=x.data.split(/[ \n\t\r]+/).length});if(nb>MAX_MOTS)return null;
  var ht=e.offsetHeight;
  t.forEach(function(x){var f=document.createDocumentFragment();
   (x.data.match(/[ \n\t\r]+|[^ \n\t\r-]*-+|[^ \n\t\r-]+/g)||[]).forEach(function(m){
    if(/^[ \n\t\r]/.test(m)){f.appendChild(document.createTextNode(m));return}
    var b=document.createElement('span');b.className='g-mot';b.textContent=m;f.appendChild(b);s.push(b)});
   x.parentNode.replaceChild(f,x)});
  if(Math.abs(e.offsetHeight-ht)>2){recoller(e,s);return null}
  return s}
 function recoller(e,s){s.forEach(function(b){if(b.parentNode)b.parentNode.replaceChild(document.createTextNode(b.textContent),b)});e.normalize()}
 var suite=0; /* moment où commence la dernière ligne en cours : la suite attend son tour (0,6 s au plus) */
 function jouer(els){
  var items=[];
  els.forEach(function(e){var g=e.getAttribute('data-g');if(!g)return;
   var s=g==='t'?mots(e):null;
   if(!s){items.push({e:e,y:e.getBoundingClientRect().top,bloc:1});return}
   var y0=e.getBoundingClientRect().top;items.push({e:e,y:y0,fondu:1,mots:s});
   s.forEach(function(b){items.push({e:b,y:b.getBoundingClientRect().top,mot:1})})});
  if(!items.length)return;
  items.sort(function(a,b){return a.y-b.y});
  var rang=0,ref=items[0].y;items.forEach(function(i){if(i.y-ref>10){rang++;ref=i.y}i.r=rang});
  var pas=Math.min(PAS,TOTAL/(rang+1)),dx=Math.round(Math.min(260,Math.max(130,innerWidth*.35))),
   t0=performance.now(),base=Math.min(600,Math.max(0,suite-t0));suite=t0+base+(rang+1)*pas;
  items.forEach(function(i){
   var k=i.fondu?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateX('+dx+'px)'},{opacity:1,transform:'none'}];
   var a=i.e.animate(k,{duration:i.fondu?250:DUREE,delay:base+i.r*pas,easing:COURBE,fill:'backwards'});
   if(i.mots){var fin=base+rang*pas+DUREE+60;setTimeout(function(){recoller(i.e,i.mots)},fin)}
   i.e.removeAttribute('data-g')})}
 function glisse(zone){
  var l=marquer(zone);if(!l.length)return;
  var io=new IntersectionObserver(function(es){var v=[];es.forEach(function(x){if(x.isIntersecting){io.unobserve(x.target);v.push(x.target)}});if(v.length)jouer(v)},{rootMargin:'0px 40% -6% 40%'});
  l.forEach(function(e){io.observe(e)})}
 function tout(){try{document.querySelectorAll('main,footer').forEach(glisse)}catch(e){document.querySelectorAll('[data-g]').forEach(function(x){x.removeAttribute('data-g')})}h.classList.remove('g-attente')}
 window.glissePage=glisse;
 /* on attend les polices (0,7 s au plus) pour que les lignes soient à leur vraie place */
 function depart(){var fait=0;function go(){if(!fait){fait=1;tout()}}setTimeout(go,700);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(go);else go()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',depart);else depart();
 /* l'effet se rejoue à chaque retour : bouton retour, retour sur l'onglet ou l'application, lien vers un endroit de la même page */
 var dernier=0;
 function rejouer(){var t=performance.now(),x=document.activeElement;
  if(t-dernier<1200||h.classList.contains('g-attente')||h.classList.contains('diapo-ouvert')||(x&&/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)))return;
  dernier=t;suite=0;tout()}
 addEventListener('pageshow',function(e){if(e.persisted)rejouer()});
 document.addEventListener('visibilitychange',function(){if(!document.hidden)rejouer()});
 addEventListener('hashchange',rejouer);
 setTimeout(function(){h.classList.remove('g-attente')},2500);
})();
