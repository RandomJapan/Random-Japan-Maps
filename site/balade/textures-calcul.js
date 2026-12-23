// Les textures peintes, dessinées à côté du jeu (un « worker », 2026-12-23) : environ un quinzième du temps d'entrée dans un lieu, que le jeu passe pendant ce
// temps à fabriquer le décor. Le même dessin, au texel près : textures.js, dessinerDetails. S'il ne démarre pas, le jeu les dessine lui-même (preparerDetails).
import { dessinerDetails } from './textures.js';
onmessage = (e) => { const d = dessinerDetails(e.data.doux); postMessage(d, [d.buffer]); };
