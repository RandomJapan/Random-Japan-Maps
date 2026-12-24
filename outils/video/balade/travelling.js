// Exécuté par travelling.py en mode démo dans un contexte local jetable. Aucun chargement côté visiteurs.
({ lieu, plan, editeur }) => {
  const B = window.balade, M = B.monde(), monde = M.lieu.monde;
  const { chemin } = { /*CHEMIN*/ };
  const presets = {
    nagoro: [[0,[1.5,2.1,5.6],[-20,1.35,6],52],[3,[-5,2.85,6.65],[-29,1.8,5.65],49],[6,[-13,3.8,6.5],[-45,2.2,6],46]],
    himeji: [[0,[0,2.1,41],[0,2.4,22],53],[3,[0.95,2.55,36],[0,3.3,21],50],[6,[0,3.1,30],[0,4.2,21],48]],
    itsukushima: [[0,[28,2.4,-5],[0,5,-70],48],[4,[19,3.7,-10],[0,5,-70],44],[8,[14,5.7,-17],[0,5,-70],39]]
  };
  const pos = B.camera.position.toArray(), but = B.camera.getWorldDirection(B.camera.position.clone()).multiplyScalar(9).add(B.camera.position).toArray();
  const base = [[0,pos,but,48],[5,pos.map((x,i)=>x+(i===1?1.4:0)),but,44]];
  let cles = structuredClone(presets[lieu] || base), sujet = false;
  function verifier(p) {
    if (!p || p.lieu !== lieu || p.version !== 1 || !Array.isArray(p.cles) || p.cles.length < 2 || p.cles.length > 150) throw Error('Lieu différent ou format de plan invalide.');
    const vecteur = v => Array.isArray(v) && v.length===3 && v.every(x=>Number.isFinite(x) && Math.abs(x)<10000);
    let dernier = -1;
    p.cles.forEach((c,i) => {
      if (!Array.isArray(c) || c.length!==4 || !Number.isFinite(c[0]) || (!i && c[0]!==0) || c[0]-dernier < .0499 || c[0]>300 ||
          !vecteur(c[1]) || !vecteur(c[2]) || Math.hypot(...c[1].map((x,j)=>x-c[2][j]))<.05 || !Number.isFinite(c[3]) || c[3]<15 || c[3]>100)
        throw Error('Clé '+(i+1)+' invalide. Départ à 0, écart minimal 0,05 s, champ de 15 à 100°.');
      dernier=c[0];
    });
  }
  if (plan) { verifier(plan); cles=plan.cles; sujet=!!plan.sujet; }
  const planActuel=()=>({version:1,lieu,sujet,cles});
  const duree=()=>cles.at(-1)[0], arrondi=x=>Math.round(x*1000)/1000;
  const bloc = ([x,y,z]) => monde.blocs.some(([x0,x1,z0,z1,b,h])=>x>x0-.1 && x<x1+.1 && z>z0-.1 && z<z1+.1 && y>(b??-Infinity)-.1 && y<(h??Infinity)+.1)
    || y < (M.lieu.terrain?.(x,z) ?? -Infinity)+.12;
  function controle(){
    const a=[];
    for (let k=0;k<=Math.ceil(duree()*30);k++) {
      const t=Math.min(k/30,duree()), [de,vers,f]=chemin(cles,t);
      if (Math.hypot(...de.map((x,j)=>x-vers[j]))<.05 || f<15 || f>100) throw Error('Cadrage dégénéré à '+arrondi(t)+' s');
      if (bloc(de) && (!a.length || t-a.at(-1)>.25)) a.push(arrondi(t));
    }
    return a;
  }
  const canvas=B.rendu.domElement;
  const css=document.createElement('style');
  css.textContent='body > *:not(#jeu):not(#atelier-v3):not(script):not(style){visibility:hidden!important} #jeu{visibility:visible!important}';
  document.head.append(css);
  let t=0, lire=false;
  function cadre(t,dt=0){
    const [de,vers,champ]=chemin(cles,t);
    const V=B.camera.position.constructor;
    M.cadre={de:new V(...de),vers:new V(...vers),champ:Math.max(15,Math.min(100,champ)),entier:true,prise:true};
    B.jeu.cacherVoyageur(!sujet);
    window.__pas(dt,[]);
    return de;
  }
  window.studioV3={
    image(t,dt){cadre(t,dt); return canvas.toDataURL('image/jpeg',.965).split(',')[1];},
    plan:planActuel, controle
  };
  const info={duree:duree(),temps:cles.map(x=>x[0]),cles:cles.length,dimensions:[canvas.width,canvas.height],blocs:controle()};
  if (!editeur) return info;
  const h=document.createElement('div'); h.id='atelier-v3';document.body.appendChild(h);
  const el=h.attachShadow({mode:'open'});
  el.innerHTML=`
    <style>
    :host{position:fixed;inset:auto 12px 12px 12px;z-index:9999999;display:block;pointer-events:auto;font:14px/1.35 system-ui;color:#fff}
    section{max-width:820px;margin:auto;background:#112629ee;box-shadow:0 6px 24px #0004;border-radius:14px;padding:13px 15px}
    div{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:5px 0}
    b{letter-spacing:1px;color:#ffddad;margin-right:auto} button,input,select{font:inherit;border:0;border-radius:5px;padding:5px;background:#fff9ed;color:#173237}
    button{cursor:pointer;padding:6px 10px}button:hover{background:#ffdebc}input{width:63px}input[type=range]{width:70px;flex:auto;accent-color:#ff9968}
    #save,#lire{background:#ffb98a}#etat{color:#ffdc95}label{display:flex;gap:4px;align-items:center}
    #sujet{width:auto}#ouvrir{float:right}small{color:#bbd7d4} [hidden]{display:none}
    </style>
    <button id="ouvrir" hidden>Ouvrir l’atelier</button><section>
    <div><b>TRAVELLING · ${lieu.toUpperCase()}</b><label><input id="sujet" type="checkbox">Voyageur et compagnon</label><button id="save">Sauver JSON</button><button id="fermer">Masquer</button></div>
    <div><button id="lire">Lire</button><button id="debut">Début</button><input id="curseur" aria-label="Temps" type="range" min="0" step="0.01"><span id="temps"></span></div>
    <div><select id="liste" aria-label="Clé"></select><button id="ajout">Insérer ici</button><button id="fin">Ajouter 2 s</button><button id="retirer">Supprimer</button><label>Temps <input type="number" step=".1" id="sec"></label><label>Champ ° <input type="number" id="fov"></label></div>
    <div id="coords"></div><small>Modifier une valeur puis valider avec Entrée. Insérer crée un point au temps du curseur.</small>
    <div id="etat" role="status"></div></section>`;
  const $=id=>el.getElementById(id);
  let index=0, avertissement='';
  const etat=x=>$('etat').textContent=x;
  const jouer=x=>{lire=x;$('lire').textContent=x?'Pause':'Lire';};
  function voir(v,dt=0){t=Math.max(0,Math.min(duree(),v));const de=cadre(t,dt);
    $('curseur').value=t; $('temps').textContent=t.toFixed(2)+' / '+duree()+' s';etat(bloc(de)?'Caméra proche du sol ou dans un volume à cet instant.':avertissement);
  }
  const champs=['X','Y','Z','Cible X','Y','Z'];
  $('coords').innerHTML=champs.map((k,i)=>'<label>'+k+'<input id="c'+i+'" type="number" step=".1"></label>').join('');
  function selection(i){
    index=i; jouer(false);
    $('sujet').checked=sujet; $('curseur').max=duree();
    $('liste').innerHTML=cles.map((c,k)=>'<option value="'+k+'">Clé '+(k+1)+' · '+c[0]+' s</option>').join('');
    $('liste').value=i;const [sec,de,vers,f]=cles[i];$('sec').value=sec;$('sec').disabled=i===0;$('fov').value=f;
    [...de,...vers].forEach((x,k)=>$('c'+k).value=x);
    const b=controle();avertissement=b.length?'Vérifier les volumes à '+b.slice(0,4).join(' / ')+' s':'Survol des volumes OK. Vérifier les branches et la visibilité à l’œil.';
    voir(sec);
  }
  function modifier(fn){ const old=structuredClone(cles),j=index;
    try{const k=fn();verifier(planActuel());controle();selection(k);}
    catch(e){cles=old;selection(j);etat(e.message);}
  }
  for(const id of ['sec','fov',...champs.map((_,k)=>'c'+k)]) $(id).onchange=()=>modifier(()=>{
    const v=champs.map((_,k)=>$('c'+k).valueAsNumber);
    cles[index]=[$('sec').valueAsNumber,v.slice(0,3),v.slice(3),$('fov').valueAsNumber];return index;
  });
  $('liste').onchange=()=>selection(+$('liste').value);
  $('curseur').oninput=()=>{jouer(false);voir(+$('curseur').value);};
  $('sujet').onchange=()=>{sujet=$('sujet').checked;voir(t);};
  $('ajout').onclick=()=>modifier(()=>{let k=cles.findIndex(c=>c[0]>=t);if(k<1)throw Error('Choisir un temps entre deux clés.');
    const [a,b,f]=chemin(cles,t);cles.splice(k,0,[arrondi(t),a.map(arrondi),b.map(arrondi),arrondi(f)]);return k;});
  $('fin').onclick=()=>modifier(()=>{let v=structuredClone(cles.at(-1));v[0]=arrondi(v[0]+2);cles.push(v);return cles.length-1;});
  $('retirer').onclick=()=>modifier(()=>{if(!index)throw Error('Garder la première clé.');cles.splice(index,1);return index-1;});
  $('lire').onclick=()=>{if(t>=duree())voir(0);jouer(!lire);};
  $('debut').onclick=()=>selection(0);
  $('save').onclick=async()=>{try{etat('Enregistré dans plans-travelling / '+await window.sauverPlanV3(planActuel()));}catch(e){etat(e.message);}};
  $('fermer').onclick=()=>{el.querySelector('section').hidden=true;$('ouvrir').hidden=false;};
  $('ouvrir').onclick=()=>{el.querySelector('section').hidden=false;$('ouvrir').hidden=true;};
  for (const nom of ['keydown','keyup','wheel','pointerdown']) h.addEventListener(nom,e=>e.stopPropagation());
  selection(0);
  let precedent=performance.now();
  function frame(now){const dt=Math.max(0,Math.min(.1,(now-precedent)/1000));precedent=now;if(lire){voir(t+dt,dt);if(t>=duree())jouer(false);}requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
  return info;
}
