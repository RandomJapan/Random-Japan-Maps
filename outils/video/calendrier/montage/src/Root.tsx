// Les vidéos du calendrier de l'Avent (2026-11-23) : la promo « les cadeaux sont vrais » et le tutoriel de la grue, 9:16 pour
// TikTok (et les Shorts), 60 images/s. Avec ou sans la musique (props { bgm: false } : pour mettre un son TikTok ; les bruitages
// restent). Et leurs miniatures.
import React from "react";
import { Composition, Freeze } from "remotion";
import { Cadeaux, DUREE_CADEAUX, MiniatureCadeaux } from "./Cadeaux";
import { Cases, DUREE_CASES } from "./Cases";
import { DUREE_HIVER, Hiver } from "./Hiver";
import { Aogashima, DUREE_AOGASHIMA } from "./Aogashima";
import { AogaTexte, DUREE_AOGA_TEXTE } from "./AogaTexte";
import { AogaCarnet, DUREE_AOGA_CARNET } from "./AogaCarnet";
import { AogaCarte, DUREE_AOGA_CARTE } from "./AogaCarte";
import { AogaDoc, DUREE_AOGA_DOC } from "./AogaDoc";
import { DUREE_JOURS, Jours } from "./Jours";
import { DUREE_HIMEJI, DUREE_KINKAKUJI, DUREE_MIYAJIMA, DUREE_NAGORO, Himeji, Kinkakuji, Miyajima, Nagoro } from "./Boucles";
import { DUREE_TAKACHIHO, Takachiho, DUREE_TOTTORI, Tottori, DUREE_GOKAYAMA, Gokayama, DUREE_BEPPU, Beppu, DUREE_NIKKO, Nikko } from "./Boucles";
import { DUREE_SV_INE, DUREE_SV_NACHI, DUREE_SV_SHIMONADA, SansVoitureIne, SansVoitureNachi, SansVoitureShimonada } from "./SansVoiture";
import { DUREE_TRADITIONS, Traditions } from "./Traditions";
import { DUREE_GRUE, Grue, MiniatureGrue } from "./Grue";
import { FPS, H, W } from "./theme";

// les vidéos de Noël (plan-noel.md) : la miniature est leur première image (déjà posée, texte compris)
const premiere = (C: React.FC<{ bgm: boolean }>): React.FC => () => <Freeze frame={0}><C bgm={false} /></Freeze>;
const MiniatureJours = premiere(Jours), MiniatureTraditions = premiere(Traditions), MiniatureCases = premiere(Cases);
const MiniatureHiver = premiere(Hiver), MiniatureAogashima = premiere(Aogashima);
const MiniatureAogaTexte = premiere(AogaTexte), MiniatureAogaCarnet = premiere(AogaCarnet);
const MiniatureAogaCarte = premiere(AogaCarte), MiniatureAogaDoc = premiere(AogaDoc);
const MiniatureMiyajima = premiere(Miyajima), MiniatureHimeji = premiere(Himeji);
const MiniatureKinkakuji = premiere(Kinkakuji), MiniatureNagoro = premiere(Nagoro);
const MiniatureTakachiho = premiere(Takachiho), MiniatureTottori = premiere(Tottori), MiniatureGokayama = premiere(Gokayama), MiniatureBeppu = premiere(Beppu), MiniatureNikko = premiere(Nikko);

// les trois « Sans voiture ? » (outils/video/sansvoiture/plan.md) ; voix: false : la version sans voix
const SANS_VOITURE = [["SansVoitureIne", SansVoitureIne, DUREE_SV_INE], ["SansVoitureNachi", SansVoitureNachi, DUREE_SV_NACHI], ["SansVoitureShimonada", SansVoitureShimonada, DUREE_SV_SHIMONADA]] as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Cadeaux" component={Cadeaux} durationInFrames={DUREE_CADEAUX} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="Grue" component={Grue} durationInFrames={DUREE_GRUE} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureCadeaux" component={MiniatureCadeaux} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="MiniatureGrue" component={MiniatureGrue} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Jours" component={Jours} durationInFrames={DUREE_JOURS} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="Traditions" component={Traditions} durationInFrames={DUREE_TRADITIONS} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="Cases" component={Cases} durationInFrames={DUREE_CASES} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureJours" component={MiniatureJours} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="MiniatureTraditions" component={MiniatureTraditions} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="MiniatureCases" component={MiniatureCases} durationInFrames={1} fps={FPS} width={W} height={H} />
    {/* la vidéo d'hiver de la carte (plan-hiver.md, 2026-12-05) */}
    <Composition id="Hiver" component={Hiver} durationInFrames={DUREE_HIVER} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureHiver" component={MiniatureHiver} durationInFrames={1} fps={FPS} width={W} height={H} />
    {/* la vidéo « boucles ouvertes » sur Aogashima (plan-aogashima.md, 2026-12-10) */}
    <Composition id="Aogashima" component={Aogashima} durationInFrames={DUREE_AOGASHIMA} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureAogashima" component={MiniatureAogashima} durationInFrames={1} fps={FPS} width={W} height={H} />
    {/* les quatre autres styles de la vidéo Aogashima (plan-aogashima-styles.md, 2026-12-10) */}
    <Composition id="AogaTexte" component={AogaTexte} durationInFrames={DUREE_AOGA_TEXTE} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureAogaTexte" component={MiniatureAogaTexte} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="AogaCarnet" component={AogaCarnet} durationInFrames={DUREE_AOGA_CARNET} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureAogaCarnet" component={MiniatureAogaCarnet} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="AogaCarte" component={AogaCarte} durationInFrames={DUREE_AOGA_CARTE} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureAogaCarte" component={MiniatureAogaCarte} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="AogaDoc" component={AogaDoc} durationInFrames={DUREE_AOGA_DOC} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureAogaDoc" component={MiniatureAogaDoc} durationInFrames={1} fps={FPS} width={W} height={H} />
    {/* les « boucles ouvertes » des autres lieux (plan-boucles-lieux.md, 2026-12-15) */}
    <Composition id="Miyajima" component={Miyajima} durationInFrames={DUREE_MIYAJIMA} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureMiyajima" component={MiniatureMiyajima} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Himeji" component={Himeji} durationInFrames={DUREE_HIMEJI} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureHimeji" component={MiniatureHimeji} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Kinkakuji" component={Kinkakuji} durationInFrames={DUREE_KINKAKUJI} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureKinkakuji" component={MiniatureKinkakuji} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Nagoro" component={Nagoro} durationInFrames={DUREE_NAGORO} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureNagoro" component={MiniatureNagoro} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Takachiho" component={Takachiho} durationInFrames={DUREE_TAKACHIHO} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureTakachiho" component={MiniatureTakachiho} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Tottori" component={Tottori} durationInFrames={DUREE_TOTTORI} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureTottori" component={MiniatureTottori} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Gokayama" component={Gokayama} durationInFrames={DUREE_GOKAYAMA} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureGokayama" component={MiniatureGokayama} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Beppu" component={Beppu} durationInFrames={DUREE_BEPPU} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureBeppu" component={MiniatureBeppu} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Nikko" component={Nikko} durationInFrames={DUREE_NIKKO} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
    <Composition id="MiniatureNikko" component={MiniatureNikko} durationInFrames={1} fps={FPS} width={W} height={H} />
    {SANS_VOITURE.map(([id, C, duree]) => (
      <React.Fragment key={id}>
        <Composition id={id} component={C} durationInFrames={duree} fps={FPS} width={W} height={H} defaultProps={{ bgm: true, voix: true }} />
        <Composition id={`Miniature${id}`} component={premiere(C)} durationInFrames={1} fps={FPS} width={W} height={H} />
      </React.Fragment>
    ))}
  </>
);
