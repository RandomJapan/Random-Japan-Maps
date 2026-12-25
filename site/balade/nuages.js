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

/** Peint la bande : 11 nuages de tailles différentes, plus gros et plus bas à l'horizon, quelques petits au-dessus. */
function peindre(graine) {
  const toile = document.createElement('canvas'), h = tirage(graine);
  toile.width = L; toile.height = H;
  const c = toile.getContext('2d');
  // (un rond qui dépasse d'un bord revient par l'autre : la bande se referme sans couture)
  const rond = (x, y, r) => { for (const d of [-L, 0, L]) if (x + d > -r && x + d < L + r) { c.beginPath(); c.arc(x + d, y, r, 0, 6.2832); c.fill(); } };
  const nuage = (x0, base, large, haut) => {
    const n = 9 + Math.round(large / 26), ronds = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * 2 - 1, bosse = Math.sqrt(1 - u * u) * (0.75 + 0.25 * Math.sin(u * 5 + x0));
      const r = haut * (0.16 + 0.13 * h()) * (0.6 + 0.4 * bosse);
      ronds.push([x0 + u * large * 0.5, base - r * 0.5, r]);
      if (bosse > 0.45) ronds.push([x0 + u * large * 0.42 + (h() - 0.5) * 12, base - haut * bosse * (0.42 + 0.16 * h()), r * 1.12]);
      if (bosse > 0.7) ronds.push([x0 + u * large * 0.36, base - haut * bosse * (0.6 + 0.14 * h()), r * 1.05]);
      if (bosse > 0.86) ronds.push([x0 + u * large * 0.3 + (h() - 0.5) * 14, base - haut * bosse * (0.74 + 0.16 * h()), r * 0.9]);
    }
    c.save();
    // (sa base : presque droite, à peine bombée)
    c.beginPath(); c.rect(-L, 0, 3 * L, base + haut * 0.05); c.clip();
    // (la V4, 2026-12-25 : trois aplats découpés faisaient des nuages en papier. Une silhouette lavande, puis chaque bosse, des plus hautes aux plus basses, en dégradé : blanche au
    // soleil, perdue dans sa voisine à l'ombre ; et toute la base voilée de bleu)
    c.fillStyle = '#d3e4f8';
    for (const [x, y, r] of ronds) rond(x, y, r);
    for (const [x, y, r] of [...ronds].sort((a, b) => a[1] - b[1])) for (const d of [-L, 0, L]) {
      if (x + d < -r || x + d > L + r) continue;
      const g = c.createRadialGradient(x + d - r * 0.3, y - r * 0.4, r * 0.12, x + d, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, 'rgba(255, 255, 255, 0.94)'); g.addColorStop(0.82, 'rgba(233, 243, 254, 0.5)'); g.addColorStop(1, 'rgba(208, 226, 248, 0)');
      c.fillStyle = g; c.beginPath(); c.arc(x + d, y, r, 0, 6.2832); c.fill();
    }
    c.globalCompositeOperation = 'source-atop';
    const v = c.createLinearGradient(0, base - haut * 0.5, 0, base + haut * 0.05);
    v.addColorStop(0, 'rgba(176, 203, 238, 0)'); v.addColorStop(1, 'rgba(176, 203, 238, 0.72)');
    c.fillStyle = v; for (const d of [-L, 0, L]) c.fillRect(x0 + d - large, base - haut * 0.5, large * 2, haut * 0.56);
    c.restore();
  };
  // (la V4 : quelques petits cumulus plus haut, à la place des filets blancs, qui rayaient le ciel)
  for (let i = 0; i < 4; i++) nuage((i + 0.15 + h() * 0.7) * (L / 4), 70 + h() * 70, 54 + h() * 50, 24 + h() * 14);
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
