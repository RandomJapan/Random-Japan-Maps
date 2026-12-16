// ================================================================
//  Le live « Your Japanese Village » : les petits bruits, faits ici (la plaque de bois du métier, l'atelier qui sort de terre, la fête…).
//  creerSons(ctx, muet) → son(sorte, n) ; muet() : vrai pendant la répétition derrière le rideau.
// ================================================================
const hasard = (l) => l[Math.floor(Math.random() * l.length)];
export function creerSons(ctx, muet) {
  let souffle = null;
  function note(freq, debut, duree, volume, forme = 'sine', glisse = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = forme;
    o.frequency.setValueAtTime(freq, debut);
    if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, debut + duree);
    g.gain.setValueAtTime(0, debut);
    g.gain.linearRampToValueAtTime(volume, debut + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    o.connect(g).connect(ctx.destination);
    o.start(debut); o.stop(debut + duree + 0.05);
  }
  function bruit(debut, duree, volume, freq, sorte = 'lowpass', montee = 0) {
    if (!souffle) {
      souffle = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = souffle.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = souffle; s.loop = true; f.type = sorte; f.frequency.value = freq;
    g.gain.setValueAtTime(montee ? 0.0001 : volume, debut);
    if (montee) g.gain.exponentialRampToValueAtTime(volume, debut + montee);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    s.connect(f).connect(g).connect(ctx.destination);
    s.start(debut, Math.random()); s.stop(debut + duree + 0.05);
  }
  const koto = (notes, debut, pas, volume) => notes.forEach((f, i) => { const t = debut + i * pas; note(f, t, 1.3, volume, 'triangle'); note(f * 2, t, 0.5, volume * 0.3); bruit(t, 0.02, volume * 0.5, 3000, 'bandpass'); });
  const clave = (t, v) => { note(1180, t, 0.09, v, 'triangle', 1050); note(2360, t, 0.05, v * 0.4, 'sine', 2100); bruit(t, 0.025, v * 0.7, 2600, 'bandpass'); };
  const tambour = (t, v) => { note(105, t, 0.5, v, 'sine', 48); bruit(t, 0.07, v * 0.4, 900); };
  /** La flûte de la fête : un souffle, une note qui tremble un peu. */
  const flute = (f, t, d, v) => { note(f, t, d, v, 'triangle', f * 1.012); note(f * 2, t, d * 0.8, v * 0.25); bruit(t, d * 0.7, v * 0.35, 2400, 'bandpass'); };
  return function son(sorte, n = 0) {
    if (!ctx || ctx.state !== 'running' || muet()) return;
    const m = ctx.currentTime;
    if (sorte === 'recu') { note(hasard([880, 988, 1175]), m, 0.14, 0.03, 'triangle'); bruit(m, 0.025, 0.035, 1800); }
    // (la plaque de bois de son métier, posée d'un coup sur le registre)
    else if (sorte === 'plaque') { note(150, m, 0.16, 0.34, 'sine', 62); bruit(m, 0.06, 0.24, 1500); clave(m + 0.01, 0.07); [587, 784, 1175].forEach((f, i) => note(f, m + 0.14 + i * 0.07, 0.6, 0.045)); }
    else if (sorte === 'appel') { clave(m, 0.07); clave(m + 0.15, 0.09); }
    else if (sorte === 'pas') { for (let i = 0; i < 8; i++) bruit(m + i * 0.19 + Math.random() * 0.04, 0.07, 0.04, 560 + Math.random() * 420, 'bandpass'); }
    // (un atelier sort de terre)
    else if (sorte === 'ouvre') { tambour(m, 0.34); bruit(m, 0.5, 0.1, 700, 'lowpass'); [392, 523, 659, 784, 1046].forEach((f, i) => note(f, m + 0.1 + i * 0.055, 0.5, 0.05, 'triangle')); clave(m + 0.42, 0.06); }
    else if (sorte === 'arrive') { note(784, m, 0.3, 0.04, 'triangle'); note(1046, m + 0.09, 0.5, 0.045, 'triangle'); }
    else if (sorte === 'maitre') { [0, 0.16, 0.32].forEach((t, i) => tambour(m + t, i === 2 ? 0.34 : 0.2)); koto([587, 784, 880, 1175, 1568], m + 0.36, 0.07, 0.055); }
    else if (sorte === 'saison') { bruit(m, 2.2, 0.1, 900, 'bandpass', 0.7); koto([[294, 440, 587, 880, 1175], [392, 494, 587, 784, 988], [440, 587, 659, 880, 1318], [330, 392, 494, 659, 784]][n % 4], m + 0.15, 0.15, 0.06); }
    // (la fête, une douzaine de secondes : le tambour, les claves, une flûte)
    else if (sorte === 'fete') { for (let i = 0; i < 24; i++) { const t = m + i * 0.5; tambour(t, i % 4 === 0 ? 0.3 : 0.17); if (i % 2) clave(t, 0.045); if (i % 4 === 3) tambour(t + 0.25, 0.14); } [[880, 0, 0.9], [1046, 1, 0.45], [1175, 1.5, 0.45], [1046, 2, 0.9], [880, 3, 0.45], [784, 3.5, 0.45], [880, 4, 1.7], [1175, 6, 0.9], [1318, 7, 0.45], [1175, 7.5, 0.45], [1046, 8, 0.9], [880, 9, 0.45], [1046, 9.5, 0.45], [880, 10, 1.7]].forEach(([f, t, d]) => flute(f, m + 0.1 + t, d, 0.045)); }
    else if (sorte === 'feu') { note(520, m, 0.5, 0.02, 'sine', 1500); note(90, m + 0.5, 0.6, 0.24, 'sine', 40); bruit(m + 0.5, 0.8, 0.1, 1300, 'lowpass'); }
    else if (sorte === 'cloche') { [[1318, 0.05], [2637, 0.02], [3951, 0.008]].forEach(([f, v]) => { note(f, m, 1.8, v); note(f, m + 0.42, 1.6, v * 0.7); }); }
    else if (sorte === 'merci') { note(784, m, 0.35, 0.05); note(1046, m + 0.1, 0.5, 0.05); }
    else if (sorte === 'bandeau') { [0, 0.16, 0.32].forEach((t, i) => tambour(m + t, i === 2 ? 0.34 : 0.2)); bruit(m, 0.34, 0.1, 1500, 'bandpass'); koto([587, 784, 880, 1175, 1568], m + 0.4, 0.075, 0.06); }
    else if (sorte === 'carillon') [[659, 0], [523, 0.17], [587, 0.34], [392, 0.5]].forEach(([f, t]) => { note(f, m + t, 0.75, 0.05); note(f * 2, m + t, 0.35, 0.012); });
    else if (sorte === 'banzai') { [0, 0.5, 1].forEach((t) => { tambour(m + t, 0.3); koto([587, 880, 1175], m + t + 0.02, 0.03, 0.04); }); }
    else if (sorte === 'parole') { for (let i = 0, t = m + 0.05; i < Math.min(16, n / 6); i++, t += 0.075 + Math.random() * 0.06) note(hasard([165, 185, 196, 220, 247]), t, 0.09, 0.045, 'triangle'); }
  };
}
