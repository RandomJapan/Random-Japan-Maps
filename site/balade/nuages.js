// ================================================================
//  Les nuages du style doux (2026-12-22, la refonte graphique ; la planche du village : de gros cumulus blancs dans un ciel bien bleu).
//  Une bande peinte une fois au chargement (aucun fichier), enroulée autour du ciel : elle ne coûte qu'une lecture de texture. Chaque nuage est une
//  grappe de ronds : une ombre bleutée, un corps clair, un dessus blanc décalé vers le soleil ; sa base est presque droite.
// ================================================================

const L = 2048, H = 384;

/** Un tirage au hasard toujours le même. */
function tirage(g) {
  return () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Peint la bande : 11 nuages de tailles différentes, plus gros et plus bas à l'horizon, des filets au-dessus. */
function peindre(graine) {
  const toile = document.createElement('canvas'), h = tirage(graine);
  toile.width = L; toile.height = H;
  const c = toile.getContext('2d');
  // (un rond qui dépasse d'un bord revient par l'autre : la bande se referme sans couture)
  const rond = (x, y, r) => { for (const d of [-L, 0, L]) if (x + d > -r && x + d < L + r) { c.beginPath(); c.arc(x + d, y, r, 0, 6.2832); c.fill(); } };
  const nuage = (x0, base, large, haut) => {
    const n = 7 + Math.round(large / 42), ronds = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * 2 - 1, bosse = Math.sqrt(1 - u * u) * (0.75 + 0.25 * Math.sin(u * 5 + x0));
      const r = haut * (0.2 + 0.17 * h()) * (0.55 + 0.45 * bosse);
      ronds.push([x0 + u * large * 0.5, base - r * 0.5, r]);
      if (bosse > 0.45) ronds.push([x0 + u * large * 0.42 + (h() - 0.5) * 12, base - haut * bosse * (0.42 + 0.16 * h()), r * 1.12]);
      if (bosse > 0.75) ronds.push([x0 + u * large * 0.32, base - haut * bosse * (0.68 + 0.12 * h()), r * 0.95]);
    }
    c.save();
    // (sa base : presque droite, à peine bombée)
    c.beginPath(); c.rect(-L, 0, 3 * L, base + haut * 0.05); c.clip();
    for (const [teinte, dx, dy, k] of [['#b9d6f4', 0, 0, 1], ['#dcebfb', -0.05, -0.1, 0.94], ['#ffffff', -0.13, -0.24, 0.8]]) {
      c.fillStyle = teinte;
      for (const [x, y, r] of ronds) rond(x + dx * r, y + dy * r, r * k);
    }
    c.restore();
  };
  for (let i = 0; i < 5; i++) {
    c.fillStyle = 'rgba(255, 255, 255, 0.8)';
    const x = h() * L, y = 24 + h() * 90;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + (k - 1) * (40 + h() * 40), y + (h() - 0.5) * 12, 34 + h() * 44, 2.6 + h() * 2.6, -0.05, 0, 6.2832); c.fill(); }
  }
  const N = 9;
  for (let i = 0; i < N; i++) {
    const gros = i % 3 === 0;
    nuage((i + 0.2 + h() * 0.6) * (L / N), H * (gros ? 0.93 : 0.62 + 0.26 * h()), gros ? 230 + h() * 110 : 90 + h() * 90, gros ? 150 + h() * 50 : 52 + h() * 40);
  }
  return toile;
}

/** Les nuages, enfants du ciel (ils suivent la caméra). force : 0 (un ciel couvert ou brumeux : aucun) à 1. À chaque image : uniforms.temps, uniforms.nuit. */
export function creerNuages(THREE, force = 1, graine = 7) {
  const t = new THREE.CanvasTexture(peindre(graine));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(4600, 4600, 2300, 40, 1, true).translate(0, 1130, 0), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { carte: { value: t }, temps: { value: 0 }, nuit: { value: 0 }, force: { value: force }, horizon: { value: new THREE.Color() }, teinte: { value: new THREE.Color('#ffffff') } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D carte;
      uniform vec3 horizon, teinte; // (teinte : blanc ; dorés le soir, gris sous l'averse, vie.js)
      uniform float temps, nuit, force;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(carte, vec2(vUv.x * 2.0 + temps * 0.0004, vUv.y));
        // (près de l'horizon, ils se fondent dans sa clarté ; la nuit, à peine une ombre bleue)
        c.rgb = mix(mix(horizon, c.rgb * teinte, 0.55 + 0.45 * smoothstep(0.04, 0.4, vUv.y)), vec3(0.03, 0.045, 0.13), nuit);
        gl_FragColor = vec4(c.rgb, c.a * force * mix(1.0, 0.45, nuit) * smoothstep(0.0, 0.06, vUv.y));
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -8;
  return m;
}
