/* Photos qui glissent toutes seules l'une derrière l'autre (blocs .defile) */
(function(){
 var calme=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,PAS=4500;
 document.querySelectorAll('.defile').forEach(function(bloc){
  var figs=[].slice.call(bloc.querySelectorAll('figure'));if(figs.length<2)return;
  bloc.classList.add('defile-on');var k=0,t=null,visible=false;
  var pts=document.createElement('div');pts.className='defile-pts';pts.setAttribute('aria-hidden','true');
  figs.forEach(function(){pts.appendChild(document.createElement('i'))});bloc.appendChild(pts);
  function montrer(n){var a=k;k=(n+figs.length)%figs.length;
   figs.forEach(function(f,i){f.classList.remove('avant','actif');if(i===a&&a!==k)f.classList.add('avant')});
   figs[k].classList.add('actif');var im=figs[k].querySelector('img');function r(){if(im.naturalWidth)bloc.style.setProperty('--r',(im.naturalWidth/im.naturalHeight).toFixed(3))}if(im.complete)r();else im.addEventListener('load',r);[].forEach.call(pts.children,function(p,i){p.classList.toggle('on',i===k)})}
  function boucle(){clearTimeout(t);if(calme||!visible)return;t=setTimeout(function(){montrer(k+1);boucle()},PAS)}
  montrer(0);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){visible=e[0].isIntersecting;boucle()},{threshold:.3}).observe(bloc);
  else{visible=true;boucle()}
 });
})();
