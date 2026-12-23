// Des planches d'images de plusieurs compositions, d'un seul paquet et en parallèle : pour relire chaque plan avant le rendu.
//   node planches.mjs DOSSIER SansVoitureIne:0,2.2,5.1 SansVoitureNachi:0,3 …     (des secondes)
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const [dossier, ...choix] = process.argv.slice(2);
const inputProps = { bgm: false, voix: false };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("../../../../videos/carte/calendrier/public"), outDir: path.resolve("out/paquet") });
const puppeteerInstance = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
const travaux = [];
for (const c of choix) {
  const [id, liste] = c.split(":");
  const composition = await selectComposition({ serveUrl, id, inputProps, puppeteerInstance });
  for (const t of liste.split(",")) travaux.push({ composition, frame: Math.min(composition.durationInFrames - 1, Math.round(parseFloat(t) * composition.fps)) });
}
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let x = travaux.shift(); x; x = travaux.shift()) {
    await renderStill({ composition: x.composition, serveUrl, output: path.join(dossier, `${x.composition.id}-${String(x.frame).padStart(5, "0")}.jpg`), frame: x.frame,
      imageFormat: "jpeg", jpegQuality: 85, scale: 0.4, inputProps, timeoutInMilliseconds: 120000, puppeteerInstance, chromiumOptions: { gl: "angle" } });
  }
}));
await puppeteerInstance.close({ silent: true });
