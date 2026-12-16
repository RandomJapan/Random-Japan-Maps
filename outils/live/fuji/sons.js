// ================================================================
//  Le live « Climb Mount Fuji » : les petits bruits, faits ici (les claves du théâtre, la cloche des refuges, l'écho de la montagne…).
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
  /** « Ya-hoo ! » : deux voyelles, et la montagne les renvoie trois fois, plus loin, plus bas. */
  const appel = (t, v, k) => { for (const [f, g] of [[1, 1], [2, 0.5], [3, 0.22]]) { note(392 * f * k, t, 0.2, v * g, 'triangle', 440 * f * k); note(659 * f * k, t + 0.2, 0.75, v * g, 'triangle', 587 * f * k); } };
  return function son(sorte, n = 0) {
    if (!ctx || ctx.state !== 'running' || muet()) return;
    const m = ctx.currentTime;
    if (sorte === 'question') { clave(m, 0.09); clave(m + 0.14, 0.11); }
    else if (sorte === 'grosse') { [0, 0.16, 0.32].forEach((t, i) => tambour(m + t, i === 2 ? 0.34 : 0.2)); koto([587, 784, 880, 1175], m + 0.4, 0.075, 0.05); }
    else if (sorte === 'recu') { note(hasard([880, 988, 1175]), m, 0.14, 0.03, 'triangle'); bruit(m, 0.025, 0.035, 1800); }
    else if (sorte === 'lettre') { clave(m, 0.05); note(1175, m + 0.02, 0.35, 0.03); }
    else if (sorte === 'tic') { clave(m, n === 1 ? 0.085 : 0.05); }
    else if (sorte === 'juste') { note(120, m, 0.16, 0.3, 'sine', 55); bruit(m, 0.06, 0.22, 1800); [523, 659, 784, 1046].forEach((f, i) => note(f, m + 0.16 + i * 0.07, 0.7, 0.05)); }
    else if (sorte === 'aucun') { note(120, m, 0.16, 0.3, 'sine', 55); bruit(m, 0.06, 0.22, 1800); note(233, m + 0.2, 0.28, 0.05, 'triangle'); note(175, m + 0.46, 0.5, 0.05, 'triangle'); }
    else if (sorte === 'pas') { for (let i = 0; i < 9; i++) bruit(m + i * 0.17 + Math.random() * 0.05, 0.07, 0.05, 620 + Math.random() * 500, 'bandpass'); }
    else if (sorte === 'brulure') { bruit(m, 0.7, 0.07, 3600, 'highpass'); note(150, m, 0.14, 0.2, 'sine', 70); }
    else if (sorte === 'cloche') { [[1318, 0.05], [2637, 0.02], [3951, 0.008]].forEach(([f, v]) => { note(f, m, 1.8, v); note(f, m + 0.42, 1.6, v * 0.7); }); }
    else if (sorte === 'merci') { note(784, m, 0.35, 0.05); note(1046, m + 0.1, 0.5, 0.05); }
    else if (sorte === 'bandeau') { [0, 0.16, 0.32].forEach((t, i) => tambour(m + t, i === 2 ? 0.34 : 0.2)); bruit(m, 0.34, 0.1, 1500, 'bandpass'); koto([587, 784, 880, 1175, 1568], m + 0.4, 0.075, 0.06); }
    else if (sorte === 'carillon') [[659, 0], [523, 0.17], [587, 0.34], [392, 0.5]].forEach(([f, t]) => { note(f, m + t, 0.75, 0.05); note(f * 2, m + t, 0.35, 0.012); });
    else if (sorte === 'vent') { bruit(m, 2.6, 0.14, 520, 'bandpass', 0.9); bruit(m + 0.4, 2, 0.05, 1500, 'bandpass', 0.8); }
    else if (sorte === 'yahoo') { appel(m, 0.07, 1); appel(m + 1.15, 0.032, 0.985); appel(m + 2.2, 0.015, 0.97); appel(m + 3.2, 0.007, 0.96); }
    else if (sorte === 'depart') { clave(m, 0.08); clave(m + 0.5, 0.09); for (let i = 0; i < 9; i++) clave(m + 0.95 + i * (0.16 - i * 0.012), 0.05 + i * 0.005); tambour(m + 2, 0.3); }
    else if (sorte === 'roulement') { for (let i = 0; i < 14; i++) tambour(m + i * 0.15, 0.06 + i * 0.013); }
    else if (sorte === 'drapeau') { bruit(m, 0.09, 0.16, 900); note(196, m, 1.8, 0.1); note(294, m + 0.02, 1.7, 0.06); note(392, m + 0.04, 1.5, 0.045); note(1568, m + 0.06, 0.8, 0.02); }
    else if (sorte === 'aube') { koto([294, 392, 440, 587, 659, 784, 880, 1175], m, 0.24, 0.06); [196, 294].forEach((f) => note(f, m, 4.5, 0.05, 'triangle')); }
    else if (sorte === 'banzai') { [0, 0.5, 1].forEach((t) => { tambour(m + t, 0.3); koto([587, 880, 1175], m + t + 0.02, 0.03, 0.04); }); }
    else if (sorte === 'parole') { for (let i = 0, t = m + 0.05; i < Math.min(16, n / 6); i++, t += 0.075 + Math.random() * 0.06) note(hasard([165, 185, 196, 220, 247]), t, 0.09, 0.045, 'triangle'); }
  };
}
