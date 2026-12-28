
(function(){
  var NS='http://www.w3.org/2000/svg';
  function el(n,a,parent){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(parent||null)&&parent.appendChild(e);return e;}
  function iso(x,y,z){return [420+0.8*x-0.8*y, 150+0.4*x+0.4*y-(z||0)];}
  function pts(arr){return arr.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ');}
  // Données métier
  var F={
    auto:{nom:'Autoprotégée',acces:'non',motif:'url(#pAuto)',vign:'#AEB4B8',court:'Membrane à paillettes d’ardoise',
      pts:['Membrane bitumineuse finie par des paillettes d’ardoise','La plus légère : aucune protection rapportée','Entretien : visite annuelle et nettoyage des évacuations'],
      alerte:'Non accessible : circulation réservée à l’entretien.',coupe:[['Membrane autoprotégée (paillettes d’ardoise)','#A6ABAE']]},
    grav:{nom:'Gravillons',acces:'non',motif:'url(#pGrav)',vign:'#CFC7B8',court:'Protection lourde en gravillons roulés',
      pts:['Couche de gravillons roulés sur l’étanchéité','Protège la membrane des UV, du vent et des chocs','Entretien : désherbage et dégagement des évacuations'],
      alerte:'Ajoute une charge importante : la structure est vérifiée lors de la visite.',coupe:[['Gravillons roulés','#CFC7B8'],['Écran de protection','#E8E2D6']]},
    veg:{nom:'Végétalisée',acces:'non',motif:'url(#pGrav)',vign:'#7FAE52',court:'Tapis de sedum sur substrat',
      pts:['Plantes grasses (sedum) sur un substrat léger','Retient une partie de l’eau de pluie, améliore le confort d’été','Bande stérile en gravillons de 50 cm de large en périphérie de la toiture et autour des évacuations','Entretien : 1 à 2 passages par an'],
      alerte:'Faisabilité selon la charge admissible de la structure, vérifiée lors de la visite.',coupe:[['Sedum','#7FAE52'],['Substrat','#9C7B5B'],['Filtre + couche drainante','#B8C6CF'],['Membrane anti-racines','#9DA1A3']]},
    plots:{nom:'Dalles sur plots',acces:'oui',motif:'url(#pDalles)',vign:'#D9DCDD',court:'Dalles posées sur plots réglables',
      pts:['Dalles (béton ou grès) sur plots réglables','Surface plane, l’eau s’écoule sous les dalles','Dalles démontables pour accéder à l’étanchéité'],
      alerte:'Prévoir un garde-corps si l’acrotère est trop bas (vérifié lors de la visite).',coupe:[['Dalles','#D9DCDD'],['Plots réglables','#8E969B']],reel:['Voir nos aménagements de toiture','https://www.verip06-etancheite.fr/amenagements.html']},
    sable:{nom:'Dalles béton sur sable',acces:'oui',motif:'url(#pSable)',vign:'#DCD3C3',court:'Dalles béton 50 × 50 sur lit de sable',
      pts:['Dalles béton posées sur un lit de sable','Protection lourde robuste et durable','Adaptée aux terrasses et locaux techniques enterrés'],
      alerte:'Ajoute une charge importante : la structure est vérifiée lors de la visite.',coupe:[['Dalles béton','#DCD3C3'],['Lit de sable','#E9D9B4'],['Écran de protection','#E8E2D6']],reel:['Voir notre chantier en dalles béton sur sable','https://www.verip06-etancheite.fr/amenagements.html']},
    carre:{nom:'Carrelage sur chape',acces:'oui',motif:'',vign:'#C46A4E',court:'Carreaux collés sur chape béton',
      pts:['Carreaux collés sur une chape béton coulée sur l’étanchéité','Surface continue et facile à entretenir','Pente et joints de fractionnement réalisés selon les règles de l’art'],
      alerte:'Ajoute une charge importante : la structure est vérifiée lors de la visite. Prévoir un garde-corps si l’acrotère est trop bas.',coupe:[['Carrelage collé','#C46A4E'],['Chape béton','#C9C4BC'],['Couche de désolidarisation','#E8E2D6']]},
    compo:{nom:'Lames composite',acces:'oui',motif:'',vign:'#B9B2A8',court:'Platelage composite sur lambourdes',
      pts:['Lames composite sur lambourdes et plots','Aspect bois, sans lasure ni ponçage','Entretien : simple nettoyage'],
      alerte:'Prévoir un garde-corps si l’acrotère est trop bas (vérifié lors de la visite).',coupe:[['Lames composite','#B9B2A8'],['Lambourdes sur plots','#B5A495']]},
    bois:{nom:'Lames bois',acces:'oui',motif:'url(#pBois)',vign:'#B07E55',court:'Platelage sur lambourdes',
      pts:['Lames bois sur lambourdes et plots','Aspect chaleureux, pose surélevée au-dessus de l’étanchéité','Entretien selon l’essence choisie (saturateur)'],
      alerte:'Prévoir un garde-corps si l’acrotère est trop bas (vérifié lors de la visite).',coupe:[['Lames bois','#B07E55'],['Lambourdes sur plots','#B5A495']]}
  };
  // Coloris : textures tirées des photos de finitions de VERIP ETANCHEITE
  var COL={
    auto:[['auto_ardoise','Gris ardoise',''],['auto_clair','Gris clair',''],['auto_vert','Vert',''],['auto_rouge','Rouge','']],
    grav:[['grav_roule','Gravillons roulés','16/22'],['grav_gris','Galets gris','16/22'],['grav_plage','Galets de plage','16/22']],
    plots:[['plots_clair','Gris clair','60 × 60'],['plots_beige','Beige pierre','60 × 60'],['plots_gris','Gris marbre','60 × 60']],
    carre:[['carre_terre','Damier terre cuite et crème','33 × 33']],
    bois:[['bois_teck','Teck','lames 14,5 cm'],['bois_padouk','Padouk','lames 14,5 cm']]
  };
  var etatCol={};
  function colCourant(){var c=COL[etat.fin]; if(!c) return null; var id=etatCol[etat.fin]||c[0][0]; return c.filter(function(x){return x[0]===id;})[0]||c[0];}
  function construireColoris(){
    var c=COL[etat.fin], bloc=document.getElementById('blocColoris'), l=document.getElementById('listeColoris');
    bloc.hidden=!c; l.innerHTML=''; if(!c) return;
    var cur=colCourant()[0];
    c.forEach(function(x){
      var lab=document.createElement('label');
      lab.innerHTML='<input type="radio" name="col" value="'+x[0]+'"'+(x[0]===cur?' checked':'')+'><span class="pastille" style="background-image:url(assets/config/textures/'+x[0]+'.jpg)"></span>'+x[1]+(x[2]?'<em>'+x[2]+'</em>':'');
      lab.querySelector('input').addEventListener('change',function(){etatCol[etat.fin]=x[0];maj();});
      l.appendChild(lab);
    });
  }
  function nomFin(){var c=colCourant(); return F[etat.fin].nom+(c?' – '+c[1]+(c[2]&&c[2]!=='chantier'&&c[2]!=='teinte approchée'?' '+c[2]:''):'');}
  var etat={usage:'non',type:'Toit-terrasse',fin:'auto',iso:false,evac:true,gc:false,etape:1};

  // Finitions filtrées
  var liste=document.getElementById('listeFinitions');
  function construireFinitions(){
    liste.innerHTML='';
    var ok=Object.keys(F).filter(function(k){return F[k].acces===etat.usage;});
    if(ok.indexOf(etat.fin)<0) etat.fin=ok[0];
    ok.forEach(function(k){
      var f=F[k], lab=document.createElement('label'); lab.className='carte';
      lab.innerHTML='<input type="radio" name="fin" value="'+k+'"'+(k===etat.fin?' checked':'')+'><span class="vign" style="background:'+f.vign+' url(assets/config/textures/'+({auto:'auto_ardoise',grav:'grav_roule',veg:'veg_vert',plots:'plots_clair',sable:'sable',carre:'carre_terre',compo:'composite',bois:'bois_teck'}[k])+'.jpg) center/cover"></span><span><b>'+f.nom+'</b><small>'+f.court+'</small></span>';
      lab.querySelector('input').addEventListener('change',function(){etat.fin=k;construireColoris();maj();});
      liste.appendChild(lab);
    });
    construireColoris();
    document.getElementById('sousFinition').textContent='Finitions possibles pour une terrasse '+(etat.usage==='oui'?'accessible':'non accessible')+'.';
  }

  function majInfos(){
    var f=F[etat.fin], h='<h3>'+f.nom+'</h3><ul>'+f.pts.map(function(p){return '<li>'+p+'</li>';}).join('')+'</ul><p class="alerte">'+f.alerte+'</p>';
    if(f.reel) h+='<p style="margin:8px 0 0"><a href="'+f.reel[1]+'">'+f.reel[0]+' →</a></p>';
    document.getElementById('infosFinition').innerHTML=h;
  }

  function majScene(){
    document.getElementById('badge').textContent=nomFin();
    var c=colCourant(); if(window.PHOTO) PHOTO.setFinition(etat.fin,c?c[0]:null);
  }

  function majCoupe(){
    var svg=document.getElementById('svgCoupe'); svg.innerHTML='';
    var couches=F[etat.fin].coupe.slice();
    if(etat.fin!=='auto') couches.push(['Étanchéité bitumineuse bicouche','#939597']); else couches.push(['Première couche d’étanchéité','#939597']);
    if(etat.iso) couches.push(['Isolant thermique','#F2D46B']);
    couches.push(['Pare-vapeur','#8FA8B8']); couches.push(['Support béton','#BDB6AA']);
    var y=8, hTot=194, hC=Math.min(28,(hTot)/couches.length);
    couches.forEach(function(c,i){
      var hh=(i===couches.length-1)?hC+6:hC;
      el('rect',{x:10,y:y,width:200,height:hh-3,rx:4,fill:c[1],stroke:'rgba(0,0,0,.15)'},svg);
      var t=el('text',{x:222,y:y+hh/2+2,'font-size':13,fill:'#24382A','dominant-baseline':'middle','font-family':'system-ui, Segoe UI, Arial'},svg); t.textContent=c[0];
      y+=hh;
    });
    svg.setAttribute('viewBox','0 0 520 '+(y+8));
  }

  function majGC(){
    var a=etat.usage==='oui';
    document.getElementById('gcTitre').textContent=a?'Garde-corps':'Sécurité : garde-corps';
    document.getElementById('gcTexte').textContent=a?'À prévoir si l’acrotère est trop bas pour une terrasse accessible.':'Pour intervenir en sécurité lors de l’entretien.';
  }

  function texteProjet(){
    var f=F[etat.fin], s=document.getElementById('surface').value;
    var opts=[]; if(etat.iso)opts.push('isolation thermique'); if(etat.evac)opts.push('évacuations neuves'); if(etat.gc)opts.push('garde-corps');
    return {lignes:[['Terrasse',(etat.usage==='oui'?'Accessible':'Non accessible')+' · '+etat.type],['Surface',s?s+' m² (environ)':'Non précisée'],['Finition',nomFin()],['Options',opts.length?opts.join(', '):'Aucune'],['Compris','Relevés refaits, contrôle final']],
      msg:'Bonjour,\nJe souhaite un devis pour ma terrasse :\n- '+(etat.usage==='oui'?'Terrasse accessible':'Terrasse non accessible')+' ('+etat.type+')\n- Surface : '+(s?s+' m² environ':'à préciser')+'\n- Finition souhaitée : '+nomFin()+'\n- Options : '+(opts.length?opts.join(', '):'aucune')+'\nMerci de me recontacter pour fixer une visite.'};
  }
  function majRecap(){
    var t=texteProjet();
    document.getElementById('recap').innerHTML=t.lignes.map(function(l){return '<li><span>'+l[0]+'</span><span>'+l[1]+'</span></li>';}).join('');
    document.getElementById('message').value=t.msg;
  }

  function maj(){majInfos();majScene();majCoupe();majGC();}

  // Événements étape 1 / 3
  document.querySelectorAll('input[name=usage]').forEach(function(r){r.addEventListener('change',function(){etat.usage=r.value;construireFinitions();maj();});});
  document.querySelectorAll('input[name=type]').forEach(function(r){r.addEventListener('change',function(){etat.type=r.value;});});
  document.getElementById('optIso').addEventListener('change',function(e){etat.iso=e.target.checked;maj();});
  document.getElementById('optEvac').addEventListener('change',function(e){etat.evac=e.target.checked;maj();});
  document.getElementById('optGC').addEventListener('change',function(e){etat.gc=e.target.checked;maj();});

  // Navigation
  var bP=document.getElementById('bPrec'),bS=document.getElementById('bSuiv');
  function aller(n){
    etat.etape=n;
    document.querySelectorAll('[data-etape]').forEach(function(s){s.hidden=(+s.getAttribute('data-etape')!==n);});
    document.querySelectorAll('[data-aller]').forEach(function(b){if(+b.getAttribute('data-aller')===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    bP.hidden=(n===1); bS.hidden=(n===4);
    if(n===4){ majRecap(); try{var vg=document.getElementById('vignette'); vg.src=window.PHOTO.image(); vg.hidden=false;}catch(e){} }
  }
  bP.onclick=function(){aller(etat.etape-1);};
  bS.onclick=function(){aller(etat.etape+1);};
  document.querySelectorAll('[data-aller]').forEach(function(b){b.onclick=function(){aller(+b.getAttribute('data-aller'));};});
  document.getElementById('formDevis').addEventListener('submit',function(e){e.preventDefault();
    var f=e.target, v=function(n){return (f.elements[n]&&f.elements[n].value||'').trim();};
    var txt=v('message')+'\n\nNom : '+v('nom')+'\nTéléphone : '+v('tel')+'\nE-mail : '+v('email')+'\nAdresse du chantier : '+v('adresse')+'\n\n(Demande envoyée depuis « Composez votre terrasse » sur verip06-etancheite.fr)';
    location.href='mailto:administratif@verip06-etancheite.fr?subject='+encodeURIComponent('Demande de devis – Composez votre terrasse')+'&body='+encodeURIComponent(txt);
    document.getElementById('ok').style.display='block';});

  construireFinitions(); maj();
})();
