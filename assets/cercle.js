/* Accueil, « Nos prestations » (02/01/2027) : les prestations tournent en petits rectangles (deux fois plus larges que hauts) autour d'un cercle invisible.
   Le doigt ou la souris sur un carré arrête le cercle et ouvre la fenêtre de la prestation (assets/diapo.js). Sans JavaScript : cartes classiques. */
(function(){
 var z=document.querySelector('.svc');if(!z||!CSS.supports('translate','1px 1px'))return;
 var c=[].slice.call(z.querySelectorAll('a')),n=c.length;if(n<4)return;
 var TOUR=48000,ATTENTE=280,calme=matchMedia('(prefers-reduced-motion: reduce)').matches,h=document.documentElement;
 z.classList.add('rond');
 var m=document.createElement('div');m.className='rond-centre';m.setAttribute('aria-hidden','true');m.innerHTML='<span>Choisissez<br>votre prestation</span>';z.insertBefore(m,z.firstChild);
 c.forEach(function(a){a.setAttribute('aria-label',a.querySelector('b').textContent);a.draggable=false});
 var R=0,angle=-Math.PI/2,avant=0,stop=false,visible=true,pauseJusqua=0,minuteur=null,bloque=null,vit=1;
 function placer(){for(var i=0;i<n;i++){var t=angle+i*2*Math.PI/n;c[i].style.translate=(R*Math.cos(t)).toFixed(2)+'px '+(R*Math.sin(t)).toFixed(2)+'px'}}
 function taille(){/* rectangles L x L/2 : la plus grande largeur sans qu'ils se touchent, où qu'ils soient */
  var W=Math.min(620,z.clientWidth),k=2/Math.sqrt(5)*2*Math.sin(Math.PI/n)*.95,s;R=W/(2+k);s=Math.floor(R*k);
  z.style.setProperty('--c',s+'px');z.style.height=Math.ceil(2*R+s/2)+'px';z.style.setProperty('--d',Math.round(2*R)+'px');
  /* même taille de titre pour tous : la plus grande qui laisse le mot le plus long tenir dans le rectangle */
  var x=document.createElement('canvas').getContext('2d'),L=0;x.font="700 100px 'Barlow Condensed',Archivo,sans-serif";
  c.forEach(function(a){a.querySelector('b').textContent.split(' ').forEach(function(w){L=Math.max(L,x.measureText(w).width)})});
  var f=Math.min(24,Math.floor((s-(s<100?7:13))/L*1000)/10);c.forEach(function(a){a.querySelector('b').style.fontSize=f+'px'});placer()}
 function boucle(t){requestAnimationFrame(boucle);var dt=Math.min(60,t-avant);avant=t;if(!visible||calme)return;
  var arret=stop||h.classList.contains('diapo-ouvert')||t<pauseJusqua;
  vit=arret?0:Math.min(1,vit+dt/900);if(vit){angle+=vit*dt*2*Math.PI/TOUR;placer()}}
 function actif(a){c.forEach(function(x){x.classList.toggle('vise',x===a)})}
 function ouvrir(a){clearTimeout(minuteur);bloque=a;pauseJusqua=performance.now()+1500;a.click()}
 c.forEach(function(a){
  /* souris : il faut un vrai mouvement sur le carré, pour qu'un carré qui passe sous une souris immobile n'ouvre rien */
  a.addEventListener('pointermove',function(e){if(e.pointerType==='touch'||(!e.movementX&&!e.movementY)||h.classList.contains('diapo-ouvert'))return;
   stop=true;actif(a);if(bloque===a||minuteur)return;minuteur=setTimeout(function(){minuteur=null;if(stop)ouvrir(a)},ATTENTE)});
  a.addEventListener('pointerleave',function(){clearTimeout(minuteur);minuteur=null;stop=false;actif(null);if(bloque===a&&!h.classList.contains('diapo-ouvert'))bloque=null});
  a.addEventListener('pointerdown',function(){actif(a);pauseJusqua=performance.now()+2500});
  a.addEventListener('click',function(){clearTimeout(minuteur);minuteur=null;stop=false;bloque=a});
  a.addEventListener('focus',function(){if(a.matches(':focus-visible'))pauseJusqua=performance.now()+8000});
 });
 z.addEventListener('pointerdown',function(){pauseJusqua=Math.max(pauseJusqua,performance.now()+2500)});
 new MutationObserver(function(){if(!h.classList.contains('diapo-ouvert')){actif(null);stop=false;pauseJusqua=performance.now()+1200}}).observe(h,{attributes:true,attributeFilter:['class']});
 new IntersectionObserver(function(e){visible=e[0].isIntersecting}).observe(z);
 new ResizeObserver(taille).observe(z.parentElement);taille();
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(taille);
 requestAnimationFrame(boucle);
})();
