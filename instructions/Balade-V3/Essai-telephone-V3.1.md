# Balade V3.1 : essai sur ton téléphone

Rien n'est en ligne. Ton PC sert la balade au téléphone par le Wi-Fi de la maison. Les mesures s'affichent en haut de l'écran et reviennent toutes seules sur le PC.

Compte une demi-heure par téléphone. Si tu n'as que cinq minutes : fais l'essai 1 à Tsubosaka.

## Préparer (une fois)

1. PC et téléphone sur le **même Wi-Fi** (pas la 4G, pas un Wi-Fi « invité »).
2. Sur le PC, dans un terminal, lance cette commande et laisse la fenêtre ouverte :

```powershell
python "D:\Business\Claude Code\Maps Japon\.claude\worktrees\balade-v3.1\outils\balade\telephone.py"
```

3. Si Windows demande une autorisation pour Python, accepte pour les **réseaux privés**.
4. La fenêtre affiche une adresse du genre `http://192.168.1.20:8150/`. Ouvre-la sur le téléphone : Safari sur iPhone, Chrome sur Android.
5. Sur le téléphone : batterie au-dessus de 50 %, **pas en charge**, mode économie d'énergie coupé, autres applis fermées.
6. Règle l'écran pour qu'il ne s'éteigne pas :
   - iPhone : Réglages, Luminosité et affichage, Verrouillage auto, Jamais.
   - Android : Paramètres, Affichage, Mise en veille, le plus long.
   - Remets ton réglage habituel après l'essai.

## Les essais

La page d'accueil a trois menus (lieu, style, qualité) et quatre boutons.

| Ordre | Lieu | Style | Bouton | Ce qu'on apprend | Durée |
|---|---|---|---|---|---|
| 1 | Tsubosaka | visiteurs | 1 · Ouverture | V3 puis V3.1, première visite puis retour, tout s'enchaîne | 3 min |
| 2 | Beppu | visiteurs | 1 · Ouverture | La même chose sur un autre lieu lourd | 3 min |
| 3 | Beppu | visiteurs | 2 · Dix minutes de marche | Images par seconde, chauffe | 10 min |
| 4 | Beppu | doux, automatique | 2 · Dix minutes de marche | La même chose avec le nouveau style | 10 min |
| 5 | Himeji | visiteurs | Jouer, sans mesure | Tes yeux : les ombres (ci-dessous) | 3 min |

Pendant les essais 1 à 4, pose le téléphone et ne touche à rien : le voyageur marche tout seul. À la fin des dix minutes, une question s'affiche : au dos, le téléphone est froid, tiède, chaud ou brûlant.

## Lire les mesures en haut de l'écran

- **i/s** : images par seconde. L'objectif est 30 ou plus.
- **95e** et **99e** : la durée des images les plus lentes, en millièmes de seconde. 33 veut dire 30 images par seconde.
- **>33 ms** : la part des images trop lentes.
- **pauses** : les arrêts de plus d'un dixième de seconde. Ils se sentent à la main.
- Le dernier nombre est la finesse vraiment dessinée. S'il baisse, le jeu s'allège pour rester fluide.

## À regarder avec tes yeux (essai 5)

- Les ombres sous les pieds du voyageur, au pied des poteaux et sous les toits : nettes, sans rayures ni taches qui bougent.
- Tourne lentement sur place : aucune ombre ne doit sauter.
- Pars en courant dès que l'image apparaît, puis fais demi-tour : rien ne doit surgir, et tu ne dois traverser aucun mur.
- Quitte Safari ou Chrome dix secondes pendant un chargement, puis reviens : la balade doit s'ouvrir quand même.

## Récupérer les résultats

Rien à faire : chaque essai est enregistré sur le PC dans `outils\balade\essais-telephone`, et s'affiche dans la fenêtre du terminal. La page d'accueil du téléphone montre aussi le tableau.

Pour revoir tout le tableau plus tard :

```powershell
python "D:\Business\Claude Code\Maps Japon\.claude\worktrees\balade-v3.1\outils\balade\telephone.py" --bilan
```

Dis-moi ensuite « les essais du téléphone sont faits » : je lis les fichiers.

## Si ça coince

- **La page ne s'ouvre pas** : le téléphone n'est pas sur le même Wi-Fi, ou Windows bloque Python. Vérifie que le réseau du PC est réglé sur « privé ».
- **Un essai s'arrête en route** : c'est une information. Le tableau note « interrompu après … min ».
- **Pour arrêter** : Ctrl + C dans la fenêtre du terminal.
