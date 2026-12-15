# Quatre vidéos « boucles ouvertes » : Miyajima, Himeji, le Pavillon d'or, Nagoro (2026-12-15)

Demande du propriétaire, en montrant `videos/carte/calendrier/carte-japon-aogashima.mp4` : « fais d'autres vidéos dans ce style pour
d'autres lieux ». Le style est celui de `plan-aogashima.md` : chaque phrase répond à la question laissée par la précédente et en ouvre
une autre ; une phrase par plan ; la phrase entière d'un coup dans le cartouche de la carte, le mot clé en rouge ; la voix Sulafat en
mode rapide ; les coupes sur les temps de la musique ; la carte seulement à la fin. Environ 31 s, 9:16, 60 images/s, en anglais.

Les lieux sont choisis pour leur histoire (une première phrase qu'on ne peut pas laisser sans réponse) et pour leurs images. Trois se
visitent dans la balade 3D publique ; Nagoro non : sa vidéo finit sur sa fiche de la carte, qui s'ouvre et joue la vidéo du propriétaire.

## Les phrases
| | Miyajima (30,9 s) | Himeji (31,4 s) | Pavillon d'or (30,0 s) | Nagoro (32,9 s) |
|---|---|---|---|---|
| 1 | For centuries, no one was allowed to *die* on this island. | This castle was once sold for *23 yen*. | This golden temple was *burned down*… by one of its own monks. | Most of the people in this village *aren't real*. |
| 2 | Or even to be *born* here. | In today's money? *A few hundred dollars*. | It was 1950. He was *21*. | They're *dolls*. About 350 of them. |
| 3 | Because the whole island was seen as a *god*. | The buyer planned to sell it *for parts*. | But its golden bird *survived*. | Only about *25 real people* still live here. |
| 4 | After a battle in 1555, they even removed the *blood-soaked soil*. | But tearing it down cost *too much*. | That night, it was safe in *storage*. | One woman makes them: *Ayano Tsukimi*. |
| 5 | And today, there's still not a single *grave*. | In 1945, bombs *burned* the city around it. | So the temple you see is from *1955*. | Her first doll looked like her *father*. |
| 6 | And this giant gate? *Nothing* holds it down. | Locals say one hit the castle too… and *never exploded*. | In 1987, they covered it with *20 kilos* of gold. | Many others look like neighbors who *left, or died*. |
| 7 | 60 tons, standing on its *own weight* since 1875. | So the *original* is still here, since 1609. | But the ground floor? *No gold at all*. | The school closed in 2012. The classroom is *still full*. |
| 8 | I gathered *186 places* in Japan on my map. | (la même) | (la même) | (la même) |
| 9 | And this one… you can *walk on it*. | And this one… you can *walk inside it*. | And this one… you can *walk around it*. | And this village… is *one of them*. |
| 10 | It's free · link in bio + l'adresse (pas dit) | | | |

## Les faits et leurs sources (vérifiés le 15/12/2026)
| Lieu | Fait | Source |
|---|---|---|
| Miyajima | ni naissance ni mort permises (règle d'autrefois) ; l'île vue comme un dieu | kanpai-japan.com/miyajima ; en.wikipedia « Itsukushima Shrine » ; ja.wikipedia 厳島 |
| | après la bataille de 1555, les corps emmenés, la terre tachée de sang enlevée | en.wikipedia « Battle of Itsukushima » (cite Turnbull 1977) |
| | aucune tombe sur l'île aujourd'hui | tsunagujapan ; japanspecialist ; ja.wikipedia 厳島 |
| | le torii : environ 60 t, posé et non enfoncé, l'actuel date de 1875 | mlit.go.jp/tagengo-db (001553547, 001538663) |
| Himeji | vendu aux enchères 23 yens 50 (environ 100 000 yens d'aujourd'hui, les conversions varient), l'acheteur voulait revendre les matériaux et a renoncé devant le coût | nazology.kusuguru.co.jp/archives/179022 (cite 森山英一) ; ja.wikipedia 姫路城 |
| | 1945 : la ville brûle, le château reste ; la bombe qui n'explose pas est une histoire locale (« Locals say ») | mlit R1-00692 ; Kobe Shimbun |
| | le donjon d'origine : 1609 | mlit ; en.wikipedia |
| Pavillon d'or | 2 juillet 1950, un novice de 21 ans ; l'oiseau d'origine était à l'abri ; reconstruit en 1955 ; dorure de 1986-1987, environ 20 kg ; rez-de-chaussée en bois, sans or | ja.wikipedia 鹿苑寺 ; en.wikipedia « Kinkaku-ji » |
| Nagoro | environ 350 poupées, 25 habitants (janvier 2026), Tsukimi Ayano, la première à l'image de son père, beaucoup à l'image d'habitants partis ou morts, l'école fermée en 2012 | en.wikipedia « Nagoro » ; japan.travel ; mymodernmet |

Ne pas nommer le moine ni parler de son geste contre lui-même. À Nagoro, une personne déguisée en Kumamon (mascotte protégée) passe
dans la vidéo du propriétaire vers 32-34 s : jamais montrée.

**Le zoom satellite de Himeji (0 → 3 s de la vidéo publiée) arrive sur le château de Nagoya**, pas sur Himeji (le toit vert, le palais
Honmaru, la rivière Shōnai) : la vidéo ouvre sur le donjon filmé au drone. Signalé au propriétaire.

## Les images
- Les plans du propriétaire : `plans_lieux.py` (les secondes exactes de chaque plan ; les légendes incrustées évitées ; les plans trop
  courts ralentis avec des images recalculées, `minterpolate`, vérifiées agrandies).
- La carte : `rushes.py bc-miyajima bc-himeji bc-kinkakuji bc-nagoro bc-nagoro-fiche` (`boucles.js`, `DEPARTS`), au 15 décembre ;
  le Pavillon d'or au 13 : dès le 14, le kanji de l'année, tracé en géant sur Kyoto, recouvre le temple.
- La balade : `outils/video/balade/rushes.py it-dedans it-fin hm-dedans hm-fin kk-dedans kk-reflet` (`descente()` dans `plans.js`),
  copiées dans `videos/carte/calendrier/public/rushes/`.

## La musique et les coupes
« Grande aventure » (132 à la noire) pour Miyajima et Himeji, « ancien Japon » (84) pour le Pavillon d'or et Nagoro. Les temps de chaque
phrase sont dans `Boucles.tsx` : le morceau est pris pour que son sommet (temps 88 ; temps 72) tombe sur la carte, la phrase 8.

## La voix
Flora, `t2a-gemini-3-1-flash-tts`, `{"voice_name": "Sulafat", "language_code": "en-US"}`, les 9 phrases d'un lieu en une seule fois
(0,013 $ par lieu), relues par faster-whisper, coupées par `decouper_voix.py` ; le blanc de tête de la phrase 1 enlevé.

## Refaire
```bash
python outils/video/calendrier/plans_lieux.py
python outils/video/calendrier/rushes.py bc-miyajima bc-himeji bc-kinkakuji bc-nagoro bc-nagoro-fiche
python outils/video/balade/rushes.py it-dedans it-fin hm-dedans hm-fin kk-dedans kk-reflet
python outils/video/calendrier/sons_boucles.py brouillons && python outils/video/calendrier/sons_boucles.py sons
python outils/video/calendrier/finir.py Miyajima Himeji Kinkakuji Nagoro
```
Un autre lieu : ses phrases et sa grille dans `Boucles.tsx` (et `GRILLES` de `sons_boucles.py`), ses plans dans `plans_lieux.py`, son
départ dans `DEPARTS` de `boucles.js`, une composition dans `Root.tsx`, un nom dans `finir.py`.
