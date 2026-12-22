// Les pieds et les pattes du style doux glissent-ils, passent-ils sous le sol ? (la refonte graphique, 2026-12-22 ; allures.js : creerMarcheur, creerTrotteur)
// À 30, 60 et 120 images par seconde, de la marche lente à la course : le point posé au sol doit reculer à la vitesse exacte du personnage.
//   node outils/balade/pas.mjs        (quelques secondes ; code de sortie 1 si l'un d'eux échoue)
import { creerMarcheur, creerTrotteur, JAMBE as J } from '../../site/balade/allures.js';
import { ALLURES } from '../../site/balade/compagnons.js';
const LIMITE = 0.02, CADENCES = [30, 60, 120];
let rates = 0;
const dire = (nom, glisse, bas, seuil) => { const ok = glisse <= LIMITE && bas >= seuil; if (!ok) rates++; console.log(`${ok ? 'ok ' : 'RATÉ'} ${nom.padEnd(16)} glisse au plus ${glisse.toFixed(3)} m/s, le plus bas ${(bas * 100).toFixed(1)} cm`); };

for (const long of [false, true]) {
  let glisse = 0, bas = 9;
  for (const v of [0.8, 1.5, 2.4, 3.4, 4.8, 6.6]) for (const ips of CADENCES) {
    const m = creerMarcheur(), dt = 1 / ips; for (let i = 0; i < 200; i++) m.avancer(dt, v, { long });
    let avant = null;
    for (let i = 0; i < ips * 4; i++) {
      m.avancer(dt, v, { long });
      // (d'après les angles des articulations : où sont le talon et la pointe)
      const ici = m.jambes.map((j) => {
        const h = J.hanche + m.bassin, a1 = -j.hanche, z1 = J.cuisse * Math.sin(a1), y1 = h - J.cuisse * Math.cos(a1), a2 = a1 - j.genou, z2 = z1 + J.tibia * Math.sin(a2), y2 = y1 - J.tibia * Math.cos(a2), p = j.hanche + j.genou + j.pied;
        const pt = (dz, dy) => [z2 + dz * Math.cos(p) + dy * Math.sin(p), y2 - dz * Math.sin(p) + dy * Math.cos(p)];
        return { T: pt(-J.talon, -J.cheville), O: pt(J.pointe, -J.cheville), sol: j.sol };
      });
      ici.forEach((c, k) => {
        bas = Math.min(bas, c.T[1], c.O[1]);
        const q = avant?.[k], b = c.T[1] < c.O[1] - 1e-4 ? 'T' : 'O';
        if (q && c.sol && q.sol && Math.abs(q[b][1]) < 0.004) glisse = Math.max(glisse, Math.abs(c[b][0] - q[b][0] + v * dt) / dt);
      });
      avant = ici;
    }
  }
  dire(long ? 'héros en robe' : 'héros', glisse, bas, -0.006);
}
for (const [nom, o] of Object.entries(ALLURES)) {
  let glisse = 0, bas = 9; const deux = nom === 'saya';
  for (const v of [0.4, 0.8, 1.6, 2.4, 3.4, 5, 6.6]) for (const ips of CADENCES) {
    const a = creerTrotteur(o), dt = 1 / ips; let avant = null;
    for (let k = 0; k < ips * 5; k++) {
      a.avancer(dt, v, {});
      const P = (deux ? a.pattes.slice(2) : a.pattes).map((p) => ({ z: p.z, y: p.y, sol: p.sol }));
      if (k > ips * 2) P.forEach((p, i) => { bas = Math.min(bas, p.y - o.cheville); const q = avant[i]; if (q.sol && p.sol && p.z < q.z) glisse = Math.max(glisse, Math.abs((p.z - q.z) / dt + v)); });
      avant = P;
    }
  }
  dire(nom, glisse, bas, -0.001);
}
process.exit(rates ? 1 : 0);
