// Les matières peintes des couleurs propres à chaque lieu, dans le style doux (la V4, 2026-12-25). Chaque lieu a ses couleurs à lui (les crépis de Dōgo, les
// granits de Yakushima, les troncs de chaque forêt…), écrites dans son fichier ; styles.js (matieres) ne connaît que celles de la palette, et tout le reste
// était peint en aplat : la moitié des façades, tous les troncs, les rochers. Une couleur qui n'est ni là ni là-bas reste un aplat (un tissu, une affiche).
// Le style « encre » ne lit pas ce fichier : il ne change pas.
export const MATIERES_DOUX = {
  // les troncs (les cèdres, les feuillus, les camphriers, les vieux cèdres de Yakushima et leur lichen)
  ecorce: ['#6a4632', '#5c4130', '#4f3727', '#5e4030', '#5a4030', '#7a5a40', '#7a5a44', '#6e5040', '#86624a', '#735644', '#8f8676', '#8a7a68', '#5a4334', '#7a5140', '#4f3f38',
    '#6a5a48', '#6a5040', '#6a4a36', '#6f5a48', '#665240'],
  // les rochers et les vieilles pierres (naturel : leurs teintes se fondent d'un triangle à l'autre, et la mousse y pousse sans facettes)
  rocher: ['#a8a39a', '#9d978d', '#b2ada2', '#948e84', '#aaa196', '#4f4c46', // Yakushima
    '#9a917f', '#8c8474', '#a39a86', '#857d6d', '#938a78', '#7c7466', '#4d4a43', '#a9a294', '#9c9586', '#b3ac9d', '#948d7f', '#968e80', '#8a8376', // Udo
    '#8e9387', '#767b70', '#b3b69f', '#68725a', '#646157', '#6c695e', '#514f46', '#6e6a5e', // les trente bouddhas
    '#8a877e', '#74716a', '#a9a796', '#8b8f7f', '#97938a', '#8f8a7e', '#878276', '#958f83', '#7f7a6f', '#8f8c83', '#85827a', '#817e76', // Tsubosaka
    '#9a9283', '#8b8476', '#a39b8b', '#7f796c', // le Pavillon d'or
    '#8e8c84', '#7c7a73', '#a09d94', // Iiyama
    '#c9ae98', '#b89c8a', '#a28a8a', '#8e7c87', '#9c8890', '#7d6b77', '#b4a092', '#6e5e68', '#8a7882', '#74646e', // Motonosumi, ses falaises
    '#6a655a', '#625d53', '#5a564d', '#534f47', '#4c4842', '#46433d', '#403d38', '#3a3833', '#4f5047', '#494a41', '#43443c', '#3e3e37'], // les grottes
  // la pierre taillée : les marches, les margelles, les bornes, les murs de soutènement
  pierre: ['#d6d2c8', '#bdb9af', '#c9c5ba', '#b3afa4', '#9f9b90', '#b9b4a8', '#aea99d', '#a39e92', '#a6a195', '#99948a', '#928d82', '#a19c90', '#bbb6a9', '#77726a', '#9d988d', '#959085', '#a7a296',
    '#b8b1a2', '#9a9384', '#a8a59b', '#8e8b81', '#8d8676', '#756f61', '#a9a596', '#97948a', '#b3ab9a', '#cfcac0', '#a49c8c', '#7f766a', '#bdb7ac', '#b2aca0', '#8b8578', '#9d978a'],
  mousse: ['#5f8a3a', '#78a346', '#4a7230', '#5f7f48', '#4d6c3e', '#506c3d', '#405a34', '#5a7442', '#4a6238', '#66784c', '#6f7d4f', '#5f6d44', '#7f8a62', '#7f9056', '#7a8a5a', '#5f7a46', '#7d8a5a'],
  // les murs : les crépis des maisons, les bétons, les plâtres
  enduit: ['#e9e2d2', '#d8cfbd', '#cdbfa8', '#e2d6c2', '#bfb4a2', '#d6d9d6', '#c9a98a', '#cfc6b4', '#e9e2d0', '#e4d8c2', '#d8cdb8', '#ddd3bd', '#c9bfae', '#ebe5d6', '#efe6cc', // Dōgo, Isaniwa
    '#f1ece0', '#ece4d2', '#d9c4a0', '#b9a68a', '#f3eee2', '#efe8d8', '#d8d2c2', '#e8e2d2', '#c8bfa8', '#ddd6c6', '#e4dccb', '#cfc8ba', '#ebe3d4', '#ece4d0', '#d8d0bc',
    '#eee3c6', '#e4d8b8', '#f2ead6', '#f4efe0', '#e6e2d6', '#ddd8ca', '#f0ece0', '#e2d6bc', '#ece6d8', '#ece6d4', '#efe6d0', '#efe6d3',
    '#bdb8ad', '#a9a498', '#d6d1c4', '#d6d0c2', '#cbc5b6', '#aaa495', '#a5a195', '#918d81', '#c2bdb2', '#d8d6cf', '#f1efe8', '#c9c4b8'],
  bois: ['#8f6f4f', '#5f4836', '#6b5746', '#5a4a3e', '#7a6048', '#8f7a5f', '#6b5a4a', // Iiyama
    '#8a7a66', '#6f604f', '#7a6248', '#6a5440', '#a07850', '#8a6a4e', '#55432f', '#6e5a44', '#66523e', '#33281e', '#5b4537', // Yakushima, et les soubassements des maisons
    '#5f4a39', '#463629', '#7a624c', '#5f4a38', '#6a4a34', '#4a3426', '#7a5c42', '#a8875e', '#8a6248', '#7a2c22', '#9a7c54', '#d8bc8a', '#c8a874', '#7a5a3e', '#5e4838',
    '#9a7a54', '#8a6c48', '#8a6a48', '#8a5f3c', '#6e4a2c', '#b89a74', '#cdbb9c', '#4a3a2c', '#c39a66', '#b88e5a', '#8a6a44', '#b0603f', '#a85a3b',
    '#3e3028', '#514234', '#3e3830', '#6a5444', '#765a44', '#6a5240', '#3e2f25', '#523d30', '#6a4e36', '#4e3828', '#3d281c', '#4a3528', '#5a4433', '#6e5238', '#624830', '#5e4434', '#c9a77c'],
  tuiles: ['#565b62', '#5a6067', '#676d74', '#44494f', '#5e6670', '#8a7868', '#7a6a5e', '#6a6f78', '#565b66', '#60656f', '#3f434b', '#5c6066', '#5a5f66'],
  tole: ['#5f86a8', '#557a9c', '#8f979a', '#848c90', '#a35a40', '#95503a', '#4d5257', '#8e9398', '#46505c', '#56606c', '#aaa292', '#9b9383', '#d9763b', '#3f6fa0', '#7d7a76', '#b8462e', '#4f8a7a'],
  // les toits et les ornements de cuivre, verts ou bruns : la laque, un métal lisse au reflet net
  laque: ['#5f9c8c', '#6eab9a', '#3f7366', '#9a5a3c', '#a86848', '#6e3e2a', '#6a9086', '#557870', '#6f8d82', '#7c9a8f', '#4c635a', '#5f9a84', '#3f7a62', '#2f5f4c', '#3f7a5a'],
  route: ['#85888a', '#8c8f90'],
};

/** Des couleurs qui se fondent elles aussi avec les roches, les écorces et la mousse (modeles3d.js, fondre) : le bois mort, les marches de bois moussues, l'intérieur
 *  des troncs creux, les pierres des tombes et des socles, le basalte. Leur matière est donnée plus haut, dans la palette, ou par la couleur principale de la pièce. */
export const FONDUES = ['#7a6248', '#6a5440', '#b9b3a6', '#66543f', '#76604a', '#5a4636', '#8a6e56', '#6f6458', '#83766a', '#7a6450', '#6a5240', '#6a5646', '#5f4a3c',
  '#5d6159', '#474a43', '#5f6159', '#92978a', '#7d8277', '#b0b39c', '#4a4048', '#5d584e', '#625d52', '#4a463f', '#6f685c', '#4a3a2e', '#8a857a', '#77726a', '#7a756a', '#8a8579', '#a39e92',
  '#8a7d70', '#a8977d', '#a1998a', '#4a433c', '#4a4540', '#655d55', '#3a3530', '#2a2420',
  '#6f6b5e', '#7a7f74', '#3f4a40', '#454f42', '#4b4b42', '#3d3c36', '#34372f', '#3c4139', '#55574f', '#393933', '#35352f', '#31312c', '#2d2d29', '#6e685c', '#5f5a50', '#524e46', '#9d998d', '#aaa699', '#b9b5a9',
  '#5f5750', '#534c46', '#423d38', '#3d3833', '#47423c', '#38342f', '#4d4741', '#59524b', '#34302c', '#2e2a26', '#26221f', '#1f1c19', '#191714', '#141210', '#100e0c', '#0d0b0a', '#0b0a09', '#0a0908', '#16130f'];

/** Les mousses, par famille : la couleur que prend la mousse d'une pierre ou d'un tronc qui n'en a qu'une partie (styles.js, MOUSSE_GLSL). */
export const FAMILLES_MOUSSE = [
  ['#6b973f', '#5f8a3a', '#78a346', '#4a7230'], // la forêt de Yakushima, vive
  ['#5f7f48', '#4d6c3e', '#506c3d', '#405a34', '#5a7442', '#4a6238', '#5f7a46', '#6c8b47', '#557540', '#617f40', '#55723a', '#5b7a3c'], // celle des montagnes, sombre
  ['#7f8d58', '#66784c', '#6f7d4f', '#5f6d44', '#7f8a62', '#7f9056', '#7a8a5a', '#7d8a5a'], // celle des vieilles pierres, sèche
];
