// ================================================================
//  Le live « Visa for Japan » : ce que gagnent ceux qui font un cadeau TikTok (2026-12-13, le propriétaire : « si tu donnes
//  des cadeaux de TikTok tu gagnes des bonus comme un coupe-file ou une tenue spécifique ou prendre la place de Bunbuku »).
//  Les pièces s'additionnent dans la journée, personne par personne. Rien n'est tiré au sort : on sait ce qu'on reçoit.
//    PALIERS   à partir de combien de pièces ; pour les changer : un seul nombre par ligne
//    TENUES    les quatre tenues (celui qui en a une peut en changer en écrivant son nom dans le chat)
//    habiller  ce que personnages.js (partagé avec la balade publique, on n'y touche pas) ne sait pas faire : le casque et
//              l'armure du samouraï, la cagoule du ninja, l'ombrelle du kimono
// ================================================================
export const PALIERS = [
  { id: 'pass', pieces: 1, kanji: '優先' }, // coupe-file : premier dans la file
  { id: 'tenue', pieces: 10, kanji: '衣装' }, // une tenue pour la journée (et le coupe-file)
  { id: 'garde', pieces: 99, kanji: '番頭' }, // derrière le comptoir, à la place de Bunbuku, pendant GARDE passages
];
export const GARDE = 3;

export const TENUES = {
  samourai: {
    kanji: '侍', nom: { en: 'samurai', fr: 'samouraï' }, re: /^(samurai|samourai|samurais|samourais|侍|武士)$/,
    T: { coiffure: 'rase', chapeau: null, haut: '#2a2f4a', manches: 'longues', bas: { sorte: 'hakama', c: '#2a2f4a', c2: '#1d2036' }, chaussures: '#d9c08a', semelle: '#a8874a' },
  },
  ninja: {
    kanji: '忍者', nom: { en: 'ninja', fr: 'ninja' }, re: /^(ninja|ninjas|shinobi|忍者)$/,
    T: { coiffure: 'rase', chapeau: null, haut: '#2b3048', manches: 'longues', bas: { sorte: 'pantalon', c: '#2b3048' }, chaussures: '#1d1a22', semelle: '#1d1a22', echarpe: '#c8372d' },
  },
  kimono: {
    kanji: '着物', nom: { en: 'kimono', fr: 'kimono' }, re: /^(kimono|kimonos|yukata|geisha|maiko|着物)$/,
    T: { coiffure: 'chignon', chapeau: null, haut: '#c4506a', manches: 'kimono', col: '#f8f3e8', obi: '#e8b941', bas: { sorte: 'jupe', c: '#c4506a', c2: '#f3d9dd' }, chaussures: '#c8372d', semelle: '#5a3a2a' },
  },
  tengu: {
    kanji: '天狗', nom: { en: 'tengu', fr: 'tengu' }, re: /^(tengu|tengus|天狗)$/,
    T: { coiffure: 'tengu', cheveux: '#f0ece2', masque: 'tengu', chapeau: null, haut: '#f3ead8', manches: 'kimono', col: '#c8372d', obi: '#c8372d', bas: { sorte: 'hakama', c: '#c8372d', c2: '#9c2a22' }, chaussures: '#3a3236', semelle: '#3a3236' },
  },
};
export const tenueDite = (texte) => { const s = String(texte).normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}]/gu, ''); return Object.keys(TENUES).find((k) => TENUES[k].re.test(s)) || null; };

/** Combien de pièces vaut un événement « gift » de TikFinity (au moins une). */
export function piecesDe(d) {
  const g = d.giftDetails || {}, p = Number(d.diamondCount ?? g.diamondCount ?? d.gift?.diamondCount ?? d.extendedGiftInfo?.diamond_count) || 1;
  return Math.max(1, Math.round(p * (Number(d.repeatCount) || 1)));
}

/** Les morceaux en plus d'une tenue : ajoutés à la tête et au corps du personnage (creerPersonnage). */
export function habiller(ctx, perso, id) {
  const { THREE, atelier, maillage } = ctx, PI = Math.PI, CY = 0.25;
  // la tête : le pivot du cou de creerPersonnage (0, 0.82, 0) ; le corps la porte
  let tete = null;
  perso.objet.traverse((o) => { if (!tete && !o.isMesh && o.position.x === 0 && Math.abs(o.position.y - 0.82) < 1e-6 && o.position.z === 0) tete = o; });
  if (!tete) return;
  const corps = tete.parent;
  if (id === 'samourai') {
    const a = atelier(), FER = '#3f3d4a', ROUGE = '#b8322a', OR = '#e8b941', BLEU = '#3a5ab0', y0 = CY + 0.085;
    a.piece(new THREE.SphereGeometry(0.348, 28, 10, 0, 2 * PI, 0, PI * 0.52), FER, { y: y0, sy: 0.92, teinte: (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 28) % 2 ? FER : '#55526a') })
      .cylindre(0.045, 0.06, 0.04, 12, OR, { y: y0 + 0.32 })
      .piece(new THREE.CylinderGeometry(0.34, 0.34, 0.024, 24, 1, false, -PI * 0.42, PI * 0.84), FER, { y: y0 + 0.01, z: 0.07, rx: 0.12, deformer: (x, y, z) => [x, y - 0.05 * (x / 0.33) ** 2, z] });
    for (const [k, dy, r0, r1] of [[0, -0.02, 0.35, 0.39], [1, -0.085, 0.385, 0.43], [2, -0.15, 0.42, 0.47]]) {
      const t0 = 0.85 + k * 0.04, tl = 2 * PI - 1.7 - k * 0.08;
      a.piece(new THREE.CylinderGeometry(r0, r1, 0.072, 26, 1, true, t0, tl), ROUGE, { y: y0 + dy })
        .piece(new THREE.CylinderGeometry((r0 + r1) / 2 + 0.006, (r0 + r1) / 2 + 0.008, 0.014, 26, 1, true, t0, tl), BLEU, { y: y0 + dy - 0.012, trait: false });
    }
    for (const s of [-1, 1]) {
      a.baton([s * 0.05, y0 + 0.13, 0.3], [s * 0.15, y0 + 0.36, 0.33], 0.024, OR, 6)
        .baton([s * 0.15, y0 + 0.36, 0.33], [s * 0.2, y0 + 0.52, 0.29], 0.019, OR, 6)
        .boule(0.022, OR, { x: s * 0.2, y: y0 + 0.52, z: 0.29 }, 1);
    }
    a.cylindre(0.065, 0.065, 0.02, 20, OR, { y: y0 + 0.16, z: 0.31, rx: PI / 2 - 0.25 }).cylindre(0.04, 0.04, 0.022, 20, '#d8302c', { y: y0 + 0.162, z: 0.316, rx: PI / 2 - 0.25, trait: false });
    tete.add(maillage(a.fin(0, false)));
    // la cuirasse laquée, en rangs lacés ; les deux grandes épaulières
    const c = atelier();
    c.piece(new THREE.CylinderGeometry(0.205, 0.225, 0.31, 26, 12), ROUGE, { y: 0.655, sz: 0.94, teinte: (x, y, z) => { const k = Math.floor((y - 0.5) / (0.31 / 12)); return k % 2 ? (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 26) % 2 ? OR : '#8f2620') : ROUGE; } })
      .cylindre(0.23, 0.23, 0.032, 26, OR, { y: 0.505, sz: 0.95 });
    for (let k = 0; k < 7; k++) {
      const t = (k / 7) * 2 * PI + 0.2;
      c.piece(new THREE.BoxGeometry(0.17, 0.19, 0.024, 1, 5, 1), ROUGE, { x: Math.sin(t) * 0.235, y: 0.42, z: Math.cos(t) * 0.225, ry: t, rx: -0.2, ordre: 'YXZ', teinte: (px, py) => (Math.floor((py - 0.31) / 0.04) % 2 ? BLEU : ROUGE) });
    }
    for (const s of [-1, 1]) c.piece(new THREE.BoxGeometry(0.028, 0.27, 0.23, 1, 7, 1), ROUGE, { x: s * 0.315, y: 0.69, rz: s * 0.22, teinte: (px, py) => (Math.floor((py + 0.26) / 0.04) % 2 ? BLEU : ROUGE) });
    corps.add(maillage(c.fin(0, false)));
  } else if (id === 'ninja') {
    // la cagoule : toute la tête, sauf les yeux ; le nœud derrière
    const a = atelier(), N = '#2b3048';
    a.piece(new THREE.SphereGeometry(0.325, 24, 9, 0, 2 * PI, 0, PI * 0.37), N, { y: CY, sx: 1.04 })
      .piece(new THREE.SphereGeometry(0.325, 22, 12, PI * 0.5 + 1.02, 2 * PI - 2.04, PI * 0.36, PI * 0.5), N, { y: CY, sx: 1.04 })
      .piece(new THREE.SphereGeometry(0.325, 18, 7, PI * 0.5 - 1.1, 2.2, PI * 0.57, PI * 0.3), N, { y: CY, sx: 1.04 })
      .boite(0.2, 0.075, 0.02, '#8a8fa6', { y: CY + 0.185, z: 0.275, rx: -0.6 })
      .ovale(0.05, N, { y: CY + 0.06, z: -0.35 }, 8).ovale(0.062, N, { x: -0.305, y: 0.22, sz: 0.75 }, 8).ovale(0.062, N, { x: 0.305, y: 0.22, sz: 0.75 }, 8)
      .boite(0.06, 0.24, 0.02, N, { x: 0.05, y: CY - 0.08, z: -0.36, rz: 0.25 }).boite(0.06, 0.2, 0.02, N, { x: -0.05, y: CY - 0.06, z: -0.36, rz: -0.25 });
    tete.add(maillage(a.fin(0, false)));
    const s = atelier().baton([0.24, 0.98, -0.2], [-0.2, 0.42, -0.22], 0.022, '#1d1a22', 6).baton([0.24, 0.98, -0.2], [0.33, 1.1, -0.195], 0.02, '#c8372d', 6).cylindre(0.05, 0.05, 0.014, 10, '#d9b24a', { x: 0.24, y: 0.98, z: -0.2, rz: -0.66 });
    corps.add(maillage(s.fin(0, false)));
  } else if (id === 'kimono') {
    // trois fleurs dans les cheveux, une épingle, et le grand nœud de l'obi dans le dos
    const a = atelier();
    for (const [x, y, z, c] of [[0.22, 0.44, 0.12, '#f7d3dc'], [0.27, 0.36, 0.08, '#e8607a'], [0.2, 0.5, 0.02, '#fbf6ee']]) {
      for (let k = 0; k < 5; k++) a.ovale(0.03, c, { x: x + Math.cos(k * 1.257) * 0.032, y: y + Math.sin(k * 1.257) * 0.032, z: z + 0.012, sz: 0.5 }, 6);
      a.boule(0.016, '#e8b941', { x: x + 0.004, y, z: z + 0.03 }, 1);
    }
    a.baton([-0.2, 0.6, -0.2], [0.2, 0.56, -0.2], 0.012, '#e8b941', 5).boule(0.026, '#c8372d', { x: -0.2, y: 0.6, z: -0.2 }, 1);
    tete.add(maillage(a.fin(0, false)));
    corps.add(maillage(atelier().boite(0.34, 0.2, 0.09, '#e8b941', { y: 0.66, z: -0.22 }).boite(0.09, 0.22, 0.1, '#c8372d', { y: 0.66, z: -0.225 }).boite(0.13, 0.3, 0.05, '#e8b941', { x: -0.07, y: 0.48, z: -0.21, rz: -0.12 }).boite(0.13, 0.3, 0.05, '#e8b941', { x: 0.07, y: 0.48, z: -0.21, rz: 0.12 }).fin(0, false)));
  }
}
