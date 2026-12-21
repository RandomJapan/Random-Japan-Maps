# Cinq vidéos « boucles ouvertes » de plus : Takachiho, Tottori, Gokayama, Beppu, Nikkō (2026-12-21)

Demande du propriétaire, en montrant `videos/carte/calendrier/carte-japon-miyajima.mp4` : « Refais 5 vidéos comme celle ci ». Même
style que `plan-boucles-lieux.md` (et `plan-aogashima.md`) : chaque phrase répond à la question laissée par la précédente et en ouvre
une autre ; une phrase par plan du propriétaire ; la phrase entière d'un coup dans le cartouche de la carte, le mot clé en rouge ; la
voix Sulafat en mode rapide ; les coupes sur les temps de la musique ; la vraie carte à la phrase 8, la balade 3D à la phrase 9.

Les lieux sont choisis par Claude : quatre ont une balade 3D publique (Takachiho, Tottori, Gokayama, Beppu) ; Nikkō n'en a pas et
finit, comme Nagoro, sur sa fiche de la carte qui s'ouvre et joue la vidéo du propriétaire (les trois singes).

## Les phrases
| | Takachiho (28,6 s) | Tottori (28,2 s) | Gokayama (28,6 s) | Beppu (27,3 s) | Nikkō (31,4 s) |
|---|---|---|---|---|---|
| 1 | Legend says the sun once *vanished*… near here. | Until 2015, this was the only part of Japan with no *Starbucks*. | This village secretly made *gunpowder*. | This city has *hells* you can visit. | The world's most famous *monkeys* live here. |
| 2 | The sun goddess was hiding in a *cave*. | The governor joked: “We have no Starbucks…” | In pits dug under the *fireplace*. | Boiling ponds, named after *Buddhist hell*. | See no evil, hear no evil, speak *no evil*. |
| 3 | And the whole world went *dark*. | “…but we have Japan's best *Sunaba*.” | From grass, soil… and *silkworm poop*. | This blue one? *98°C*. | They were carved to protect the sacred *horses*. |
| 4 | So the gods threw a *party* outside. | *Sunaba* means sandbox. | For the Kaga lords, for over *300 years*. | This one bubbles like *shaved monks' heads*. | This shrine has over *5,000* carvings. |
| 5 | One goddess danced so wildly, they all *laughed*. | So someone opened a café: *Sunaba Coffee*. | It was so cut off, they sent *exiles* here. | This one is *blood red*. | One pillar is even carved *upside down*… on purpose. |
| 6 | Curious, she *peeked* out… and the light came back. | These sculptures? Only *sand and water*. | Its roofs are called “*praying hands*”. | And here, they *cook* with the steam. | Anything *perfect* was thought to start decaying. |
| 7 | That dance is still performed here, *every night*. | Every year, they're *destroyed*… and made again. | And they're still rethatched *by hand*. | Over *2,000* hot springs: the most water in Japan. | All this for one man: the shogun *Ieyasu*. |
| 8 | I gathered *190 places* in Japan on my map. | (la même) | (la même) | (la même) | (la même) |
| 9 | And this gorge… you can *row through it*. | And these dunes… you can *sandboard* on them. | And this village… you can *walk through it*. | And these hells… you can *walk through them*. | And this shrine… is *one of them*. |
| 10 | It's free · link in bio + l'adresse (pas dit) | | | | |

## Les faits et leurs sources (vérifiés le 21/12/2026)
| Lieu | Fait | Source |
|---|---|---|
| Takachiho | la légende d'Amano-Iwato : la déesse du soleil cachée dans une grotte, le monde dans le noir, la danse qui fait rire les dieux ; le kagura dansé chaque soir au sanctuaire de Takachiho | mlit.go.jp/tagengo-db R1-01024 ; Kojiki |
| Tottori | le dernier département sans Starbucks jusqu'en mai 2015 ; le mot du gouverneur (« pas de Starbucks, mais le meilleur sunaba du Japon ») ; Sunaba Coffee ouvert en 2014 | Bunshun ; Gigazine |
| | les sculptures du musée du sable : seulement du sable et de l'eau, un nouveau thème chaque année | sand-museum.jp |
| Gokayama | le salpêtre de la poudre fait en secret dans des fosses sous le foyer (herbes, terre, déjections de vers à soie), pour le fief de Kaga, plus de 300 ans | mlit.go.jp/tagengo-db R1-00116 |
| | si isolé qu'on y exilait des condamnés ; les toits gasshō, « mains jointes en prière », refaits à la main | mlit.go.jp/tagengo-db R1-00124, R1-00122 |
| Beppu | les « enfers », nommés d'après l'enfer bouddhique ; l'enfer de la mer à 98 °C ; l'enfer rouge (Chinoike) ; la cuisine à la vapeur | mlit.go.jp/tagengo-db R2-02057, R2-02058 |
| | la boue qui bouillonne comme des crânes de moines rasés (Oniishibozu Jigoku) ; le nombre d'« enfers » varie selon les sources : pas de nombre | gori.me |
| | plus de 2 000 sources, le plus gros débit d'eau chaude du Japon | MLIT ; ministère de l'Environnement |
| Nikkō | les trois singes, sculptés sur l'écurie sacrée pour protéger les chevaux ; plus de 5 000 sculptures (5 173) ; tout le sanctuaire pour Tokugawa Ieyasu | tabi-mag ; waraku |
| | l'un des 12 piliers du Yōmeimon porte son motif à l'envers, exprès : ce qui est parfait commence à décliner | mlit.go.jp/tagengo-db R2-00012 |

Pas utilisé faute de source sûre : les 207 marches vers la tombe d'Ieyasu.

## Les images
- Les plans du propriétaire : `plans_lieux.py` (les secondes exactes de chaque plan, vérifiées image par image à leurs deux bouts ;
  les fondus et les titres de ses montages évités ; les plans trop courts ralentis avec `minterpolate`). Tottori est filmé en
  1440 × 2560.
- La carte : `rushes.py bc-takachiho bc-tottori bc-gokayama bc-beppu bc-nikko bc-nikko-fiche` (`boucles.js`, `DEPARTS` ; la fiche de
  Nikkō avec `public/extraits/nikko.mp4`, 6,2 s de sa vidéo depuis les singes), au 21 décembre, les cases 1 à 21 ouvertes. Ce jour-là,
  le compteur de la carte disait 190 (le Sheet en avait reçu trois de plus dans la journée) : la phrase 8 a été refaite avec 190.
- La balade : `outils/video/balade/rushes.py tk-dedans gk-dedans bp-dedans tk-eau gk-village bp-umi-clair tt-fin tt-planche` (`plans.js`) :
  tk-dedans, la caméra au-dessus de la barque qui descend derrière elle vers la cascade de Manai ; gk-dedans, le chemin du parking
  vers le milieu du village ; bp-dedans, du portail de l'enfer de la mer vers le grand bassin bleu (ses fumées baissées : de haut,
  elles faisaient un voile blanc) ; tt-planche-2, la descente en luge entre les drapeaux (la phrase sur le sable, sous la luge : en
  haut, elle s'empilait sur le chrono) ; bp-umi-clair, bp-umi avec ses fumées plus basses, pour l'écran de fin. Copiées dans
  `videos/carte/calendrier/public/rushes/`.

## La musique et les coupes
« Grande aventure » (132) pour Takachiho, Tottori et Beppu ; « ancien Japon » (84) pour Gokayama et Nikkō. Chaque plan dure sa phrase
+ 0,08 s, arrondie au temps suivant (`Boucles.tsx`) ; le sommet du morceau tombe sur la carte.

## La voix
Flora, Sulafat en mode rapide, les 9 phrases d'un lieu en une fois, relues par faster-whisper, coupées par `decouper_voix.py`. Refaites
à part : à Gokayama, « gunpowder » et « praying hands » (mal entendus par whisper : deux essais, le premier pris), et la phrase 8 des
cinq lieux, avec 190 (`voix-boucles/carte190/`, deux essais). 0,013 $ par essai.

## Refaire
```bash
python outils/video/calendrier/plans_lieux.py takachiho tottori gokayama beppu nikko
python outils/video/calendrier/rushes.py bc-takachiho bc-tottori bc-gokayama bc-beppu bc-nikko bc-nikko-fiche
python outils/video/balade/rushes.py tk-dedans gk-dedans bp-dedans tk-eau gk-village bp-umi-clair tt-fin tt-planche
python outils/video/calendrier/sons_boucles.py brouillons takachiho tottori gokayama beppu nikko
python outils/video/calendrier/sons_boucles.py sons takachiho tottori gokayama beppu nikko
python outils/video/calendrier/finir.py Takachiho Tottori Gokayama Beppu Nikko
```
