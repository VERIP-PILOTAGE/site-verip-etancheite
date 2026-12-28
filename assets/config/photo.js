/* Moteur « Ma photo » : pose de textures réelles en perspective sur la photo du client.
   Tout le calcul se fait dans le navigateur ; la photo ne quitte pas l'appareil. */
(function(){
  var TEX_MAP={auto:'auto',grav:'grav_roule',veg:'veg_vert',plots:'plots_clair',sable:'sable',bois:'bois_teck',compo:'composite',carre:'carre_terre'};
  var META={"grav":{"px":600,"pm":[1.0,1.0]},"veg":{"px":480,"pm":[1.0,1.0]},"auto":{"px":400,"pm":[1.0,1.0]},"plots":{"px":300,"pm":[1.2,1.2]},"sable":{"px":300,"pm":[1.0,1.0]},"composite":{"px":300,"pm":[0.5867,2.4]},"bois":{"px":300,"pm":[0.6,2.4]},"plots_beige":{"px":500,"pm":[1.8,1.8]},"plots_gris":{"px":400,"pm":[1.2,1.2]},"carre_terre":{"px":600,"pm":[0.66,0.66]},"bois_teck":{"px":500,"pm":[0.864,3.0]},"auto_ardoise":{"px":1200,"pm":[1.0,0.5]},"grav_gris":{"px":1200,"pm":[0.5,0.5]},"grav_plage":{"px":1200,"pm":[0.4,0.4]},"bois_padouk":{"px":500,"pm":[0.864,3.0]},"auto_vert":{"px":1200,"pm":[1.0,0.5]},"auto_rouge":{"px":1200,"pm":[1.0,0.5]},"veg_vert":{"px":500,"pm":[1.0,1.0]},"grav_roule":{"px":1200,"pm":[0.5,0.5]},"plots_clair":{"px":500,"pm":[1.2,1.2]},"auto_clair":{"px":1200,"pm":[1.0,0.5]}};
  var EXEMPLE={src:'assets/config/exemple-terrasse.jpg',w:1400,h:1050,quad:[[505,233],[722,238],[1193,420],[49,420]],ext:true,wm:10,lm:20};
  var MAXPIX=1000000;

  var cv=document.getElementById('cv'), ctx=cv.getContext('2d');
  var work=document.createElement('canvas'), wctx=work.getContext('2d',{willReadFrequently:true});
  var W=0,H=0, orig=null, lum=null, meanL=1, mask=null, out=null;
  var quad=[], ext=true, wm=10, lm=14, fin='auto', coloris=null, split=0.55, ombres=0.7, gomme=false, tGomme=26;
  var textures={}, pret=false, enAttente=false;

  // ---------- textures + niveaux de détail (mip) ----------
  var enCours={};
  function chargerTexture(nom){
    if(enCours[nom]) return enCours[nom];
    return enCours[nom]=new Promise(function(res){
      var im=new Image();
      im.onerror=function(){ textures[nom]=null; res(); };   // fichier absent : on n'empêche jamais le rendu
      im.onload=function(){ try{
        var niveaux=[], c=document.createElement('canvas'), cw=im.width, ch=im.height;
        c.width=cw; c.height=ch; var x=c.getContext('2d'); x.drawImage(im,0,0);
        var src=c;
        while(true){
          var d=src.getContext('2d').getImageData(0,0,cw,ch).data;
          niveaux.push({w:cw,h:ch,d:d});
          if(cw<=4||ch<=4) break;
          var nw=Math.max(2,cw>>1), nh=Math.max(2,ch>>1), n=document.createElement('canvas'); n.width=nw; n.height=nh;
          var nx=n.getContext('2d'); nx.imageSmoothingQuality='high'; nx.drawImage(src,0,0,nw,nh); if(src!==c){src.width=0;src.height=0;} src=n; cw=nw; ch=nh;
        }
        src.width=0; src.height=0; c.width=0; c.height=0;            // libère la mémoire des canevas (Safari iPhone)
        textures[nom]={niv:niveaux,pm:(META[nom]||{pm:[1,1]}).pm};
        }catch(e){ textures[nom]=null; }
        res();
      };
      im.src='assets/config/textures/'+nom+'.jpg';
    });
  }

  // ---------- homographie ----------
  function homographie(q){ // carré unité -> quadrilatère
    var x0=q[0][0],y0=q[0][1],x1=q[1][0],y1=q[1][1],x2=q[2][0],y2=q[2][1],x3=q[3][0],y3=q[3][1];
    var dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3;
    var g,h,den=dx1*dy2-dx2*dy1;
    if(Math.abs(sx)<1e-9&&Math.abs(sy)<1e-9){g=0;h=0;} else {g=(sx*dy2-dx2*sy)/den; h=(dx1*sy-sx*dy1)/den;}
    var a=x1-x0+g*x1, b=x3-x0+h*x3, c=x0, d=y1-y0+g*y1, e=y3-y0+h*y3, f=y0;
    return [a,b,c,d,e,f,g,h,1];
  }
  function inverse(m){
    var a=m[0],b=m[1],c=m[2],d=m[3],e=m[4],f=m[5],g=m[6],h=m[7],i=m[8];
    var A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,D=-(b*i-c*h),E=a*i-c*g,F=-(a*h-b*g),G=b*f-c*e,Hh=-(a*f-c*d),I=a*e-b*d;
    var det=a*A+b*B+c*C; return [A/det,D/det,G/det,B/det,E/det,Hh/det,C/det,F/det,I/det];
  }

  // ---------- photo ----------
  // Capture d'écran : on ne garde que la photo (on retire barre d'état, menus, bandes unies autour)
  function cadrePhoto(im){
    var ratio=im.width/im.height; if(ratio>0.5&&ratio<2) return {sx:0,sy:0,sw:im.width,sh:im.height}; // format photo : on ne touche à rien (seules les captures d'écran sont très allongées)
    var aw=240, ah=Math.max(1,Math.round(im.height*aw/im.width)), c=document.createElement('canvas'); c.width=aw; c.height=ah;
    var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,aw,ah); var d=x.getImageData(0,0,aw,ah).data; c.width=c.height=0;
    function uni(i0,n,pas,stride){ // une ligne (ou colonne) est « unie » si presque tous ses pixels ont la couleur dominante
      var r=d[i0],g=d[i0+1],b=d[i0+2],ok=0; var mr=0,mg=0,mb=0;
      for(var k=0;k<n;k++){var j=i0+k*stride; mr+=d[j];mg+=d[j+1];mb+=d[j+2];} mr/=n;mg/=n;mb/=n;
      for(k=0;k<n;k++){var j2=i0+k*stride; if(Math.abs(d[j2]-mr)+Math.abs(d[j2+1]-mg)+Math.abs(d[j2+2]-mb)<24) ok++;}
      return ok/n>0.95 ? [mr,mg,mb] : null;
    }
    function fonds(list){ // couleur du fond de l'écran = celle des bandes unies situées aux bords
      var bg=[]; for(var i=0;i<list.length&&bg.length<1;i++) if(list[i]) bg.push(list[i]);
      for(i=list.length-1;i>=0&&bg.length<2;i--) if(list[i]) {bg.push(list[i]);break;}
      return list.map(function(c){ if(!c) return false; return bg.some(function(b){return Math.abs(c[0]-b[0])+Math.abs(c[1]-b[1])+Math.abs(c[2]-b[2])<45;}); });
    }
    function plusLongueZone(flags,gap){ var best=[0,0],s=-1,trou=0;
      for(var i=0;i<=flags.length;i++){ var plein=i<flags.length&&!flags[i];
        if(plein){ if(s<0) s=i; trou=0; } else if(s>=0){ trou++; if(trou>gap||i===flags.length){ var e=i-trou+1; if(e-s>best[1]-best[0]) best=[s,e]; s=-1; trou=0; } } }
      return best; }
    var rows=[]; for(var y=0;y<ah;y++) rows.push(uni(y*aw*4,aw,1,4)); rows=fonds(rows);
    var zr=plusLongueZone(rows,Math.round(ah*0.012));
    var cols=[]; for(var xx=0;xx<aw;xx++) cols.push(uni((zr[0]*aw+xx)*4,zr[1]-zr[0],1,aw*4)); cols=fonds(cols);
    var zc=plusLongueZone(cols,Math.round(aw*0.012));
    var y0=zr[0],y1=zr[1],x0=zc[0],x1=zc[1];
    if((y1-y0)<ah*0.25||(x1-x0)<aw*0.4) return {sx:0,sy:0,sw:im.width,sh:im.height};
    if((y1-y0)>ah*0.95&&(x1-x0)>aw*0.95) return {sx:0,sy:0,sw:im.width,sh:im.height};
    var k=im.width/aw, m=2;
    return {sx:Math.round((x0+m)*k),sy:Math.round((y0+m)*k),sw:Math.round((x1-x0-2*m)*k),sh:Math.round((y1-y0-2*m)*k)};
  }
  function chargerPhoto(src,preset,cb){
    var im=new Image(); if(/^https?:/.test(src)&&src.indexOf(location.origin)!==0) im.crossOrigin='anonymous';
    im.onerror=function(){ if(cb) cb(false); };
    im.onload=function(){ try{
      var R=preset?{sx:0,sy:0,sw:im.width,sh:im.height}:cadrePhoto(im);
      var s=Math.min(1,Math.sqrt(MAXPIX/(R.sw*R.sh)), 1400/R.sw);
      W=Math.round(R.sw*s); H=Math.round(R.sh*s);
      work.width=W; work.height=H; cv.width=W; cv.height=H;
      wctx.drawImage(im,R.sx,R.sy,R.sw,R.sh,0,0,W,H);
      orig=wctx.getImageData(0,0,W,H); out=wctx.createImageData(W,H);
      lum=new Float32Array(W*H); var o=orig.data;
      for(var i=0,j=0;i<W*H;i++,j+=4) lum[i]=0.299*o[j]+0.587*o[j+1]+0.114*o[j+2];
      lum=fermer(lum,W,H,Math.max(4,Math.round(W/110))); // gomme les traits sombres fins (joints et bandes de l'étanchéité existante)
      lum=flou(lum,W,H,Math.max(4,Math.round(W/160)));
      mask=new Uint8Array(W*H);
      if(preset){ var k=W/preset.w; quad=preset.quad.map(function(p){return [p[0]*k,p[1]*k];}); ext=preset.ext; wm=preset.wm; lm=preset.lm; }
      else { quad=[[W*.3,H*.48],[W*.7,H*.48],[W*.92,H*.95],[W*.08,H*.95]]; ext=false; wm=5; lm=5; }
      document.getElementById('ext').checked=ext; document.getElementById('wm').value=wm; profondeurAuto(); document.getElementById('lm').value=lm;
      calculerMoyenne(); rendu(false); if(cb) cb(true);
      }catch(err){ if(cb) cb(false); }
    };
    im.src=src;
  }
  function filtre1D(a,w,h,r,horiz,max){ // min ou max glissant sur une ligne ou une colonne
    var b=new Float32Array(a.length), n=horiz?w:h, m=horiz?h:w;
    for(var l=0;l<m;l++){ for(var k=0;k<n;k++){ var v=max?-1:1e9;
      for(var t=Math.max(0,k-r);t<=Math.min(n-1,k+r);t++){ var x=horiz?a[l*w+t]:a[t*w+l]; if(max?x>v:x<v) v=x; }
      if(horiz) b[l*w+k]=v; else b[k*w+l]=v; } }
    return b;
  }
  function fermer(a,w,h,r){ // fermeture : dilatation puis érosion -> les lignes sombres plus fines que 2r disparaissent
    a=filtre1D(a,w,h,r,true,true); a=filtre1D(a,w,h,r,false,true);
    a=filtre1D(a,w,h,r,true,false); return filtre1D(a,w,h,r,false,false);
  }
  function flou(a,w,h,r){ // flou rapide (3 passes de moyenne glissante) : on ne garde que les ombres et la lumière, pas les détails
    var t=new Float32Array(a.length), s=a;
    for(var pass=0;pass<3;pass++){
      for(var y=0;y<h;y++){var acc=0,o=y*w;for(var x=-r;x<=r;x++)acc+=s[o+Math.min(w-1,Math.max(0,x))];for(var x=0;x<w;x++){t[o+x]=acc/(2*r+1);acc+=s[o+Math.min(w-1,x+r+1)]-s[o+Math.max(0,x-r)];}}
      var u=new Float32Array(a.length);
      for(var x=0;x<w;x++){var acc=0;for(var y=-r;y<=r;y++)acc+=t[Math.min(h-1,Math.max(0,y))*w+x];for(var y=0;y<h;y++){u[y*w+x]=acc/(2*r+1);acc+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x];}}
      s=u;
    }
    return s;
  }
  function calculerMoyenne(){
    var Hi=inverse(homographie(quad)), s=0,n=0;
    for(var y=0;y<H;y+=4)for(var x=0;x<W;x+=4){
      var z=Hi[6]*x+Hi[7]*y+Hi[8]; if(z<=0) continue;
      var u=(Hi[0]*x+Hi[1]*y+Hi[2])/z, v=(Hi[3]*x+Hi[4]*y+Hi[5])/z;
      if(u>=0&&u<=1&&v>=0&&(ext||v<=1)){s+=lum[y*W+x];n++;}
    }
    meanL=n?s/n:128;
  }

  // ---------- rendu ----------
  // échantillonnage trilinéaire : bilinéaire dans un niveau + fondu entre deux niveaux (pas d'escaliers ni de bandes)
  var RGB=[0,0,0];
  function bili(L,fx,fy,poids,acc){
    var x=fx*L.w-0.5, y=fy*L.h-0.5, x0=Math.floor(x), y0=Math.floor(y), ax=x-x0, ay=y-y0;
    var w=L.w,h=L.h,d=L.d;
    var xa=((x0%w)+w)%w, xb=(xa+1)%w, ya=((y0%h)+h)%h, yb=(ya+1)%h;
    var k00=(ya*w+xa)*4,k10=(ya*w+xb)*4,k01=(yb*w+xa)*4,k11=(yb*w+xb)*4;
    var w00=(1-ax)*(1-ay)*poids,w10=ax*(1-ay)*poids,w01=(1-ax)*ay*poids,w11=ax*ay*poids;
    acc[0]+=d[k00]*w00+d[k10]*w10+d[k01]*w01+d[k11]*w11;
    acc[1]+=d[k00+1]*w00+d[k10+1]*w10+d[k01+1]*w01+d[k11+1]*w11;
    acc[2]+=d[k00+2]*w00+d[k10+2]*w10+d[k01+2]*w01+d[k11+2]*w11;
  }
  function echant(t,mu,mv,s){
    var pmx=t.pm[0],pmy=t.pm[1], n0=t.niv[0], pxm=Math.max(n0.w/pmx,n0.h/pmy), nl=t.niv.length;
    var lf=Math.log2(Math.max(1,s*pxm)); if(lf>nl-1) lf=nl-1;
    var l0=Math.floor(lf), a=lf-l0, fx=mu/pmx, fy=mv/pmy; fx-=Math.floor(fx); fy-=Math.floor(fy);
    RGB[0]=RGB[1]=RGB[2]=0;
    bili(t.niv[l0],fx,fy,1-a,RGB); if(a>0.001&&l0+1<nl) bili(t.niv[l0+1],fx,fy,a,RGB);
    return RGB;
  }
  function rendu(rapide){
    if(!orig) return;
    var nomT=coloris||TEX_MAP[fin], besoin=[nomT]; if(fin==='veg') besoin.push('grav_roule');
    var manque=besoin.filter(function(n){return !(n in textures);});
    if(manque.length){ ctx.putImageData(orig,0,0); dessinerPoignees();
      Promise.all(manque.map(chargerTexture)).then(function(){planifier(false);}); return; }
    var t=textures[nomT]||textures[TEX_MAP[fin]], tg=textures.grav_roule||textures.grav;
    if(!t){ chargerTexture(TEX_MAP[fin]).then(function(){ if(textures[TEX_MAP[fin]]) planifier(false); }); ctx.putImageData(orig,0,0); dessinerPoignees(); return; }
    var step=rapide?2:1, o=orig.data, d=out.data;
    var Hi=inverse(homographie(quad));
    var sx=Math.round(split*W), bord=0.5;
    for(var y=0;y<H;y+=step){
      for(var x=0;x<W;x+=step){
        var i=y*W+x, j=i*4, r=o[j],g=o[j+1],b=o[j+2];
        if(x<sx && !mask[i]){
          var z=Hi[6]*x+Hi[7]*y+Hi[8];
          if(z>0){
            var u=(Hi[0]*x+Hi[1]*y+Hi[2])/z, v=(Hi[3]*x+Hi[4]*y+Hi[5])/z;
            if(u>=0&&u<=1&&v>=0&&(ext||v<=1)){
              var z1=Hi[6]*(x+1)+Hi[7]*y+Hi[8], u1=(Hi[0]*(x+1)+Hi[1]*y+Hi[2])/z1, v1=(Hi[3]*(x+1)+Hi[4]*y+Hi[5])/z1;
              var z2=Hi[6]*x+Hi[7]*(y+1)+Hi[8], u2=(Hi[0]*x+Hi[1]*(y+1)+Hi[2])/z2, v2=(Hi[3]*x+Hi[4]*(y+1)+Hi[5])/z2;
              var s=Math.max(Math.hypot((u1-u)*wm,(v1-v)*lm),Math.hypot((u2-u)*wm,(v2-v)*lm));
              var mu=u*wm, mv=v*lm, tt=t;
              var dB=fin==='veg'?Math.min(mu,wm-mu,mv,ext?1e9:lm-mv):1e9;
              if(dB<bord && tg) tt=tg;
              var c=echant(tt,mu,mv,s);
              var f=1+ombres*(lum[i]/meanL-1); if(f<0.3)f=0.3; if(f>1.6)f=1.6;
              r=c[0]*f; g=c[1]*f; b=c[2]*f;
              if(Math.abs(dB-bord)<Math.max(0.015,s*0.6)){r=196*f; g=200*f; b=203*f;} // bordure métallique entre sedum et bande stérile
            }
          }
        }
        d[j]=r; d[j+1]=g; d[j+2]=b; d[j+3]=255;
        if(step===2){
          if(x+1<W){d[j+4]=r;d[j+5]=g;d[j+6]=b;d[j+7]=255;}
          if(y+1<H){var jj=j+W*4; d[jj]=r;d[jj+1]=g;d[jj+2]=b;d[jj+3]=255; if(x+1<W){d[jj+4]=r;d[jj+5]=g;d[jj+6]=b;d[jj+7]=255;}}
        }
      }
    }
    ctx.putImageData(out,0,0);
    dessinerPoignees();
  }
  function dessinerPoignees(){
    var sc=W/cv.getBoundingClientRect().width||1;
    // ligne de comparaison
    var sx=Math.round(split*W);
    if(split>0&&split<1){ctx.save();ctx.fillStyle='#fff';ctx.fillRect(sx-1.5*sc,0,3*sc,H);
      ctx.font='bold '+Math.round(13*sc)+'px system-ui, Arial';ctx.textBaseline='top';
      [['APRÈS',sx-8*sc,'right'],['AVANT',sx+8*sc,'left']].forEach(function(e){ctx.textAlign=e[2];var tw=ctx.measureText(e[0]).width;var bx=e[2]==='right'?e[1]-tw-8*sc:e[1]-2*sc;ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(bx,10*sc,tw+10*sc,20*sc);ctx.fillStyle='#24382A';ctx.fillText(e[0],e[2]==='right'?e[1]-3*sc:e[1]+3*sc,13*sc);});
      ctx.restore();}
    if(gomme) return;
    ctx.save(); ctx.lineWidth=2*sc; ctx.strokeStyle='rgba(255,255,255,.95)'; ctx.setLineDash([8*sc,6*sc]);
    ctx.beginPath(); quad.forEach(function(p,i){i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    quad.forEach(function(p,i){ctx.beginPath();ctx.arc(p[0],p[1],11*sc,0,7);ctx.fillStyle='#F7B27A';ctx.fill();ctx.lineWidth=3*sc;ctx.strokeStyle='#fff';ctx.stroke();
      ctx.fillStyle='#24382A';ctx.font='bold '+Math.round(12*sc)+'px system-ui, Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),p[0],p[1]+0.5);});
    ctx.restore();
  }

  // ---------- interactions ----------
  // Profondeur réelle déduite de la perspective (dalles bien carrées) : focale estimée par les points de fuite, sinon focale type smartphone
  function profondeurAuto(){
    if(quad.length<4) return;
    var c=[W/2,H/2], fd=0.72*Math.max(W,H), f=fd;
    function inter(a,b,cc,d){var x1=a[0],y1=a[1],x2=b[0],y2=b[1],x3=cc[0],y3=cc[1],x4=d[0],y4=d[1],den=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4); if(Math.abs(den)<1e-6) return null; var t=((x1-x3)*(y3-y4)-(y1-y3)*(x3-x4))/den; return [x1+t*(x2-x1),y1+t*(y2-y1)];}
    var v1=inter(quad[0],quad[1],quad[3],quad[2]), v2=inter(quad[0],quad[3],quad[1],quad[2]);
    if(v1&&v2){var f2=-((v1[0]-c[0])*(v2[0]-c[0])+(v1[1]-c[1])*(v2[1]-c[1])); if(f2>0){var fv=Math.sqrt(f2); if(fv>0.45*fd&&fv<2.2*fd) f=fv;}}
    var M=homographie(quad);
    function n(hx,hy,hz){var a=(hx-c[0]*hz)/f,b=(hy-c[1]*hz)/f; return Math.sqrt(a*a+b*b+hz*hz);}
    var r=n(M[1],M[4],M[7])/n(M[0],M[3],M[6]); if(!(r>0)||!isFinite(r)) return;
    lm=Math.max(0.5,Math.min(200,Math.round(wm*r*10)/10)); document.getElementById('lm').value=lm;
  }
  var drag=-1, peint=false, raf=0;
  // Navigation au clavier : touches 1 à 4 pour choisir un point, flèches pour le déplacer (Maj = plus vite)
  var pointClavier=0; cv.tabIndex=0;
  cv.setAttribute('aria-label','Photo de la terrasse. Clavier : touches 1 à 4 pour choisir un coin, flèches pour le déplacer, Maj pour aller plus vite.');
  cv.addEventListener('keydown',function(e){
    if(/^[1-4]$/.test(e.key)){ pointClavier=+e.key-1; e.preventDefault(); return; }
    var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]; if(!d||quad.length<4) return;
    e.preventDefault(); var pas=Math.max(2,Math.round(W*(e.shiftKey?0.04:0.01))), q=quad[pointClavier];
    quad[pointClavier]=[Math.max(0,Math.min(W,q[0]+d[0]*pas)),Math.max(0,Math.min(H,q[1]+d[1]*pas))];
    profondeurAuto(); planifier(true); clearTimeout(cv._t); cv._t=setTimeout(function(){planifier(false);},250);
  });
  function pos(e){var r=cv.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];}
  function planifier(rapide){cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){rendu(rapide);});}
  function peindre(p){var R=tGomme*W/cv.getBoundingClientRect().width;for(var y=Math.max(0,p[1]-R|0);y<Math.min(H,p[1]+R);y++)for(var x=Math.max(0,p[0]-R|0);x<Math.min(W,p[0]+R);x++){if((x-p[0])*(x-p[0])+(y-p[1])*(y-p[1])<=R*R)mask[y*W+x]=1;}}
  cv.addEventListener('pointerdown',function(e){
    if(!orig) return; var p=pos(e); cv.setPointerCapture(e.pointerId);
    if(gomme){peint=true;peindre(p);planifier(true);return;}
    var sc=W/cv.getBoundingClientRect().width, best=-1, bd=1e9;
    quad.forEach(function(q,i){var dd=Math.hypot(q[0]-p[0],q[1]-p[1]);if(dd<bd){bd=dd;best=i;}});
    if(bd<34*sc) drag=best;
  });
  cv.addEventListener('pointermove',function(e){
    if(drag<0&&!peint) return; var p=pos(e);
    if(peint){peindre(p);planifier(true);return;}
    quad[drag]=[Math.max(0,Math.min(W,p[0])),Math.max(0,Math.min(H,p[1]))]; profondeurAuto(); planifier(true);
  });
  function fin_(){ if(drag>=0){drag=-1;profondeurAuto();calculerMoyenne();} if(peint) peint=false; planifier(false); }
  cv.addEventListener('pointerup',fin_); cv.addEventListener('pointercancel',fin_);

  var zoneC=document.getElementById('zoneColler'), LIB='📋 Coller une photo';
  function etat(t,ok){ var e=document.getElementById('etatColler'); if(!e) return; e.hidden=!t; e.textContent=t||''; e.className='etat-coller'+(ok===true?' ok':ok===false?' ko':''); }
  var srcActuelle=null, srcPrecedente=null;
  function nouvellePhotoOk(src){
    var e=document.getElementById('etatColler');
    if(e){ e.hidden=false; e.className='etat-coller ok'; e.innerHTML='';
      var im=document.createElement('img'); im.src=src; im.alt='Photo reçue'; im.className='mini-photo';
      var t=document.createElement('span'); t.innerHTML='<b>✔ Photo reçue</b> (ci-contre). Si ce n\'est pas la bonne, copiez la bonne photo et recollez-la.';
      e.appendChild(im); e.appendChild(t);
      if(srcPrecedente){ var bt=document.createElement('button'); bt.type='button'; bt.className='btn-retour'; bt.textContent='↩ Revenir à la photo précédente';
        bt.onclick=function(){ var s=srcPrecedente; srcPrecedente=null; chargerPhoto(s.src,s.preset,function(){ srcActuelle=s; etat('Photo précédente remise.',true); }); };
        e.appendChild(bt); }
    }
    document.getElementById('consigne').innerHTML='Placez les <b>4 points ronds</b> sur les coins du sol de votre terrasse (1-2 au fond, 3-4 devant). Gomme : effacez ce qui ne doit pas être recouvert (lanterneaux, mobilier…).';
    try{ cv.scrollIntoView({behavior:'smooth',block:'center'}); }catch(e){}
  }
  var ECHEC='Le collage d\'image n\'a pas fonctionné sur cet appareil. Utilisez le bouton « 📷 Ma photo de terrasse » (il ouvre directement vos photos et vos captures d\'écran).';
  function chargerSource(src){ chargerPhoto(src,null,function(ok){ if(ok){ srcPrecedente=srcActuelle; srcActuelle={src:src,preset:null}; nouvellePhotoOk(src); } else etat(ECHEC,false); }); }
  function chargerFichier(f){
    if(!f||(f.type&&!/^image\//.test(f.type))){ etat('Ce fichier n\'est pas une photo.',false); return false; }
    etat('Chargement de la photo…'); chargerSource(URL.createObjectURL(f)); return true;
  }
  if(zoneC) zoneC.textContent=LIB;
  function apresInsertion(){ // l'iPhone a parfois inséré l'image dans le bouton au lieu de la donner au site
    if(!zoneC) return;
    var img=zoneC.querySelector('img'), src=img&&img.getAttribute('src'); zoneC.textContent=LIB;
    if(!src){ etat('Ce qui a été collé n\'est pas une photo. Copiez d\'abord une photo (appui long sur la photo → « Copier »).',false); return; }
    if(/^data:image\//.test(src)||/^blob:/.test(src)){ etat('Chargement de la photo…'); fetch(src).then(function(r){return r.blob();}).then(function(b){chargerFichier(b);}).catch(function(){chargerSource(src);}); return; }
    if(/^https?:/.test(src)){ etat('Chargement de la photo…'); chargerSource(src); return; }
    etat(ECHEC,false);   // ex. « webkit-fake-url » : image protégée par le système
  }
  document.addEventListener('paste',function(e){
    var cd=e.clipboardData; if(!cd) return;
    var fs=cd.files||[]; for(var i=0;i<fs.length;i++){ if(/^image\//.test(fs[i].type)){ e.preventDefault(); zoneC&&(zoneC.textContent=LIB); chargerFichier(fs[i]); return; } }
    var it=cd.items||[]; for(var k=0;k<it.length;k++){ if(it[k].kind==='file'&&/^image\//.test(it[k].type)){ var fi=it[k].getAsFile(); if(fi){ e.preventDefault(); zoneC&&(zoneC.textContent=LIB); chargerFichier(fi); return; } } }
    var html=cd.getData&&cd.getData('text/html'), m=html&&html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if(m){ e.preventDefault(); zoneC&&(zoneC.textContent=LIB); if(/^data:image\//.test(m[1])){ fetch(m[1]).then(function(r){return r.blob();}).then(chargerFichier); } else { etat('Chargement de la photo…'); chargerSource(m[1]); } return; }
    var txt=cd.getData&&cd.getData('text/plain');
    if(txt&&/^https?:\/\/\S+\.(jpe?g|png|webp|gif|heic)(\?\S*)?$/i.test(txt.trim())){ e.preventDefault(); etat('Chargement de la photo…'); chargerSource(txt.trim()); return; }
    if(zoneC&&(e.target===zoneC||zoneC.contains(e.target))) setTimeout(apresInsertion,150);
    else if(txt) etat('Ce qui a été collé est du texte, pas une photo.',false);
  });
  if(zoneC){
    zoneC.addEventListener('input',function(){ setTimeout(apresInsertion,120); });
    zoneC.addEventListener('keydown',function(e){ if(!(e.ctrlKey||e.metaKey)) e.preventDefault(); });
    zoneC.addEventListener('drop',function(e){ var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]; if(f){ e.preventDefault(); chargerFichier(f); } });
    zoneC.addEventListener('click',function(){
      etat('Appui long sur ce bouton puis « Coller ». Sur ordinateur : Ctrl + V.');
      if(navigator.clipboard&&navigator.clipboard.read){ try{ navigator.clipboard.read().then(function(items){
        for(var i=0;i<items.length;i++){ var t=items[i].types.filter(function(x){return /^image\//.test(x);})[0];
          if(t){ return items[i].getType(t).then(function(b){ chargerFichier(new File([b],'photo-collee',{type:t})); }); } }
        etat('Le presse-papiers ne contient pas de photo. Copiez d\'abord une photo (appui long sur la photo → « Copier »).',false);
      }).catch(function(){}); }catch(err){} }
    });
  }
  document.getElementById('fichier').addEventListener('change',function(e){
    var f=e.target.files&&e.target.files[0]; if(!f) return;
    chargerFichier(f); e.target.value='';
    document.getElementById('consigne').innerHTML='Placez les <b>4 points ronds</b> sur les coins du sol de votre terrasse (1-2 au fond, 3-4 devant). Gomme : effacez ce qui ne doit pas être recouvert (lanterneaux, mobilier…).';
  });
  document.getElementById('bExemple').onclick=function(){srcPrecedente=srcActuelle; srcActuelle={src:EXEMPLE.src,preset:EXEMPLE}; chargerPhoto(EXEMPLE.src,EXEMPLE); etat('');};
  document.getElementById('split').addEventListener('input',function(e){split=e.target.value/100;planifier(true);});
  document.getElementById('split').addEventListener('change',function(){planifier(false);});
  document.getElementById('ext').addEventListener('change',function(e){ext=e.target.checked;calculerMoyenne();planifier(false);});
  document.getElementById('wm').addEventListener('input',function(e){var v=parseFloat(e.target.value);if(v>0){wm=v;profondeurAuto();planifier(false);}});
  document.getElementById('lm').addEventListener('input',function(e){var v=parseFloat(e.target.value);if(v>0){lm=v;planifier(false);}});
  document.getElementById('ombres').addEventListener('input',function(e){ombres=e.target.value/100;planifier(false);});
  document.getElementById('tGomme').addEventListener('input',function(e){tGomme=+e.target.value;});
  document.getElementById('bGomme').onclick=function(){gomme=!gomme;this.setAttribute('aria-pressed',gomme?'true':'false');cv.style.cursor=gomme?'cell':'crosshair';planifier(false);};
  document.getElementById('bEffGomme').onclick=function(){if(mask){mask.fill(0);planifier(false);}};
  document.getElementById('bTelecharger').onclick=function(){
    var g=gomme; gomme=true; rendu(false); // image sans poignées
    var a=document.createElement('a'); a.download='ma-terrasse-VERIP.jpg'; a.href=cv.toDataURL('image/jpeg',0.9); a.click();
    gomme=g; rendu(false);
  };
  window.addEventListener('resize',function(){planifier(false);});

  window.PHOTO={setFinition:function(k,c){fin=k;coloris=c||null;planifier(false);},image:function(){var g=gomme;gomme=true;rendu(false);var u=cv.toDataURL('image/jpeg',0.85);gomme=g;rendu(false);return u;}};
  chargerPhoto(EXEMPLE.src,EXEMPLE); srcActuelle={src:EXEMPLE.src,preset:EXEMPLE};
})();
