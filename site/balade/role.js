// ================================================================
//  Le rôle du compagnon (2026-12-13 ; le propriétaire : « une sorte de combat un peu à la Pokémon où tu utilises ton compagnon soit pour
//  combattre, soit pour faire des événements, peut-être des concours… en fonction du compagnon, il y a plus ou moins des compétences et
//  utilisation différentes », puis : « la 1 ou la 2 en fonction du lieu, ça alterne… et on peut aussi rajouter les talents en balade »).
//  Trois choses, chacune dans son fichier :
//    - le sumo des compagnons (sumo.js) : un duel au tour par tour contre le compagnon d'un autre voyageur, dans un cercle de corde ;
//    - le concours de fête (concours.js) : une estrade, trois épreuves, trois juges ;
//    - les talents en balade (talents.js) : des endroits qu'un seul compagnon sait utiliser.
//  Un lieu a soit un sumo, soit un concours (en alternance d'un lieu à l'autre), et des talents : il les déclare (lieu.sumo, lieu.concours,
//  lieu.talents), le moteur les installe (installerSumo…, appelés par balade.js avant de bâtir le décor, comme l'étal de Sumi).
//  En essai : en mode développeur seulement (balade.js, ROLE_EN_ESSAI). Ici : ce qu'on garde d'une visite à l'autre.
//  Ce qu'on garde (localStorage.baladeRole) : { sumo: { lieu: niveau battu (1 ou 2) }, concours: { lieu: { points, ruban } },
//  talents: { lieu: [id…] } } ; les koban gagnés passent par les secrets trouvés (tresors.js : « sumo:lieu », « concours:lieu »,
//  « talents:lieu »), d'où le nombre de koban se déduit.
// ================================================================
const CLE = 'baladeRole';   // (baladeCompagnon est pris : le compagnon choisi)
export const lireRole = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
export const ecrireRole = (r) => { try { localStorage.setItem(CLE, JSON.stringify(r)); } catch { /* navigation privée */ } };
/** Change ce qu'on garde : fn(r) le modifie. */
export const noterRole = (fn) => { const r = lireRole(); fn(r); ecrireRole(r); return r; };
