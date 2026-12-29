{
const $=s=>document.querySelector(s);
const b=$('#burger'),m=$('#menu');
if(b){b.addEventListener('click',()=>{const o=m.classList.toggle('open');b.setAttribute('aria-expanded',o)})}
document.querySelectorAll('.ddb').forEach(x=>x.addEventListener('click',e=>{const d=x.parentElement;const o=d.classList.toggle('open');x.setAttribute('aria-expanded',o);e.stopPropagation()}));
document.addEventListener('click',()=>document.querySelectorAll('.dd.open').forEach(d=>{if(window.innerWidth>1180){d.classList.remove('open');d.querySelector('.ddb').setAttribute('aria-expanded','false')}}));
document.querySelectorAll('.yr').forEach(e=>e.textContent=new Date().getFullYear());

/* Formulaire de devis.
   Par défaut : prépare un e-mail vers administratif@verip06-etancheite.fr (lu automatiquement par VERIP PILOTAGE).
   Pour un envoi direct : créez un formulaire Formspree et collez son adresse dans ACTION. */
const ACTION="";
const MAIL="administratif@verip06-etancheite.fr",TEL="04 96 17 60 32";
const f=$('#devisForm');
if(f){
 const st={besoin:'',ouvrage:'',urgence:''};let cur=1;const N=4;
 const steps=[...f.querySelectorAll('.wz-step')];
 const msgs=['Étape 1 sur 4','Étape 2 sur 4 · plus que 2 questions','Étape 3 sur 4 · dernière question','Étape 4 sur 4 · c\'est presque fini'];
 const go=n=>{cur=n;steps.forEach(s=>s.classList.toggle('on',+s.dataset.step===n));$('#wzBar').style.width=(n/N*100)+'%';$('#wzCount').textContent=msgs[n-1];$('#wzBack').hidden=n===1;
  if(n===4){$('#wzRecap').innerHTML='';[['Besoin',st.besoin],['Ouvrage',st.ouvrage],['Délai',st.urgence]].forEach(([k,v])=>{const c=document.createElement('span');c.textContent=v;c.title=k;$('#wzRecap').append(c)});setTimeout(()=>$('#f-nom').focus({preventScroll:true}),250)}
  const w=$('#wiz').getBoundingClientRect();if(w.top<0||w.top>innerHeight*.5)$('#wiz').scrollIntoView({behavior:'smooth',block:'start'})};
 f.querySelectorAll('.tile').forEach(t=>t.addEventListener('click',()=>{
  t.parentElement.querySelectorAll('.tile').forEach(x=>{x.classList.remove('sel');x.setAttribute('aria-checked','false')});
  t.classList.add('sel');t.setAttribute('aria-checked','true');st[t.dataset.name]=t.dataset.val;
  if(t.dataset.name==='besoin'&&t.dataset.val==='Fuite / infiltration'){const u=f.querySelector('.tile[data-val="Infiltration en cours"]');if(u)u.classList.add('pulse')}
  setTimeout(()=>go(cur+1),260)}));
 $('#wzBack').addEventListener('click',()=>go(Math.max(1,cur-1)));
 const p=new URLSearchParams(location.search);
 if(p.get('besoin')){const t=f.querySelector(`.tile[data-name="besoin"][data-val="${CSS.escape(p.get('besoin'))}"]`);if(t){t.classList.add('sel');st.besoin=t.dataset.val;go(2)}}
 f.addEventListener('submit',e=>{
  e.preventDefault();
  const v=id=>($('#'+id)?.value||'').trim();
  const err=$('#wzErr');err.textContent='';
  if(!v('f-nom')||!v('f-tel')){err.textContent='Il nous faut juste votre nom et votre téléphone pour vous rappeler.';return}
  if(!$('#f-rgpd').checked){err.textContent='Merci de cocher la case relative à la politique de confidentialité.';return}
  const txt=`Demande de devis – site Internet VERIP ETANCHEITE
Nom : ${v('f-nom')}
Société / syndic : ${v('f-soc')}
Téléphone : ${v('f-tel')}
E-mail : ${v('f-mail')}
Adresse du chantier : ${v('f-adr')}
Profil : ${v('f-qui')}
Besoin : ${st.besoin}
Ouvrage : ${st.ouvrage}
Surface approximative : ${v('f-surf')} m²
Urgence : ${st.urgence}
Message : ${v('f-msg')}`;
  const box=$('#sent');box.style.display='block';box.textContent='';
  const h=document.createElement('b');h.textContent='Merci ! Votre demande est prête.';
  const t=document.createElement('p');t.style.margin='6px 0 0';t.textContent=`Appuyez sur « Envoyer » pour nous l'adresser (vous pouvez joindre des photos à l'e-mail), ou appelez-nous au ${TEL}.`;
  const a=document.createElement('a');a.className='btn gold';a.textContent='Envoyer ma demande';
  a.href=`mailto:${MAIL}?subject=${encodeURIComponent('Demande de devis – '+(st.besoin||'site Internet'))}&body=${encodeURIComponent(txt)}`;
  const c=document.createElement('a');c.className='btn line';c.style.marginLeft='8px';c.href='tel:+33496176032';c.textContent='Appeler';
  box.append(h,t,a,c);f.hidden=true;$('.wz-top').hidden=true;$('.wz-bar').hidden=true;
  if(ACTION&&!(f.site_web&&f.site_web.value)){const fd=new FormData(f);Object.entries(st).forEach(([k,x])=>fd.set(k,x));fetch(ACTION,{method:'POST',headers:{Accept:'application/json'},body:fd}).then(r=>{if(r.ok){h.textContent='Merci ! Votre demande nous a bien été transmise.';t.textContent=`Nous vous rappelons rapidement. Urgence ? ${TEL}.`;a.remove()}}).catch(()=>{})}
  box.scrollIntoView({behavior:'smooth',block:'center'});
 });
}
}

// hauteur automatique de la coupe 3D (page Étanchéité)
addEventListener('message',function(e){if(e.origin!==location.origin)return;if(e.data&&e.data.coupe3d){var f=document.querySelector('iframe.coupe3d');if(f)f.style.height=Math.ceil(e.data.coupe3d)+'px'}});
