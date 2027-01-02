/* Accueil : un appui sur une carte de prestation ouvre la page complète de la prestation, qui défile toute seule */
(function(){
 var cartes=document.querySelectorAll('.svc a[href*=".html"]');if(!cartes.length||!window.fetch||!window.DOMParser)return;
 var calme=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,VITESSE=70,cache={};
 var d=document.createElement('div');d.className='diapo lecteur';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','diapoT');
 d.innerHTML='<div class="diapo-fond" data-fermer></div><div class="diapo-boite"><div class="lect-tete"><h3 id="diapoT"></h3><button class="diapo-x" type="button" aria-label="Fermer" data-fermer>×</button></div>'+
 '<div class="lect-page" tabindex="0"></div><div class="diapo-barre"><i></i></div>'+
 '<div class="diapo-act"><a class="btn gold diapo-lien" href="#">Voir la page</a><button class="diapo-pause" type="button">Pause</button></div></div>';
 document.body.appendChild(d);
 var page=d.querySelector('.lect-page'),barre=d.querySelector('.diapo-barre i'),btnP=d.querySelector('.diapo-pause'),
     pause=calme,raf=null,dernier=0,attente=null,reprise=null,pos=0,retour=null;
 function maj(){var max=page.scrollHeight-page.clientHeight;barre.style.width=(max>0?Math.min(100,page.scrollTop/max*100):0)+'%'}
 function boucle(t){raf=requestAnimationFrame(boucle);if(pause||attente){dernier=t;return}
  var dt=dernier?Math.min(.1,(t-dernier)/1000):0;dernier=t;var max=page.scrollHeight-page.clientHeight;if(max<=0)return;
  pos=Math.min(max,pos+VITESSE*dt);page.scrollTop=pos;maj();
  if(pos>=max-1){attente=setTimeout(function(){page.classList.add('fondu');setTimeout(function(){pos=0;page.scrollTop=0;maj();page.classList.remove('fondu');setTimeout(function(){attente=null},1200)},600)},2500)}}
 function lancer(){cancelAnimationFrame(raf);dernier=0;raf=requestAnimationFrame(boucle)}
 function geste(){/* le client fait défiler lui-même : on suspend, puis on reprend là où il s'est arrêté */
  if(pause)return;clearTimeout(reprise);attente=attente||1;reprise=setTimeout(function(){if(attente===1)attente=null;pos=page.scrollTop},4000)}
 ['wheel','touchstart','keydown','mousedown'].forEach(function(e){page.addEventListener(e,geste,{passive:true})});
 page.addEventListener('scroll',function(){if(attente)pos=page.scrollTop;maj()},{passive:true});
 function contenu(url,ancre){if(cache[url])return Promise.resolve(cache[url]);
  return fetch(url).then(function(r){return r.text()}).then(function(h){return cache[url]=new DOMParser().parseFromString(h,'text/html')})}
 function ouvrir(a){if(getComputedStyle(d).position!=='fixed'){location.href=a.getAttribute('href');return}retour=a;var href=a.getAttribute('href'),url=href.split('#')[0],ancre=href.split('#')[1];
  d.querySelector('#diapoT').textContent=a.querySelector('b').textContent;d.querySelector('.diapo-lien').href=href;
  page.innerHTML='<p class="lect-charge">Chargement…</p>';pos=0;page.scrollTop=0;maj();d.hidden=false;document.documentElement.classList.add('diapo-ouvert');
  btnP.textContent=pause?'Lecture':'Pause';d.querySelector('.diapo-x').focus();
  contenu(url).then(function(doc){var m=doc.querySelector('main');if(!m){location.href=href;return}
   var bloc=ancre?doc.getElementById(ancre):null,html=bloc?bloc.outerHTML:m.innerHTML;
   page.innerHTML=html;page.querySelectorAll('img[loading]').forEach(function(i){i.removeAttribute('loading')});
   /* on arrive directement sur les textes et les photos : le grand titre est deja dans la fenetre */page.querySelectorAll('.band.ph,.voir-aussi,script,#coupe-3d').forEach(function(x){x.remove()});
   pos=0;page.scrollTop=0;clearTimeout(attente);attente=setTimeout(function(){attente=null},3000);maj();if(window.glissePage)glissePage(page);lancer()}).catch(function(){location.href=href})}
 function fermer(){cancelAnimationFrame(raf);clearTimeout(attente);clearTimeout(reprise);attente=null;d.hidden=true;document.documentElement.classList.remove('diapo-ouvert');if(retour)retour.focus()}
 cartes.forEach(function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();ouvrir(a)})});
 d.addEventListener('click',function(e){if(e.target.hasAttribute('data-fermer'))fermer()});
 btnP.onclick=function(){pause=!pause;btnP.textContent=pause?'Lecture':'Pause';if(!pause){pos=page.scrollTop;attente=null}};
 document.addEventListener('keydown',function(e){if(!d.hidden&&e.key==='Escape')fermer()});
})();
