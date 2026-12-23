// ================================================================
//  Ce que la pluie, le soir et les groupes de lanternes ajoutent aux matières du décor et du sol (2026-12-23, la V2 « Un Japon vivant »). Seulement du texte
//  pour les shaders : styles.js les y met quand le lieu est vivant (vivant.js) ; sans cela, les matières restent exactement ce qu'elles étaient.
// ================================================================

/**
 * Les lanternes et les fenêtres s'allument par groupes, le soir : allume va de 0 à 1, et chaque endroit du village a son tour (groupe : une vague lente sur le
 * plan, la même en JS, groupeDe, pour que le halo d'une lanterne s'allume avec elle). Aucune couture : deux carreaux d'une même fenêtre s'allument ensemble.
 */
export const GROUPES_GLSL = `
  uniform float allume;
  float groupe(vec2 xz) { return 0.5 + 0.3 * sin(xz.x * 0.13 + 1.3) * cos(xz.y * 0.031) + 0.2 * sin(xz.y * 0.19 + xz.x * 0.05 + 4.1); }
  float allumeIci(vec2 xz) { return clamp(allume * 2.0 - groupe(xz), 0.0, 1.0); }`;
export const groupeDe = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.031) + 0.2 * Math.sin(z * 0.19 + x * 0.05 + 4.1);
export const allumeIci = (allume, x, z) => Math.min(1, Math.max(0, allume * 2 - groupeDe(x, z)));

/**
 * Le sol sous la pluie. humide : (mouillé 0 à 1, les flaques 0 à 1, la pluie qui tombe 0 à 1, le temps). flaqueCarte (vivant.js, carteFlaques) : r, le creux où l'eau
 * reste (0 : jamais ; plus c'est haut, plus tôt elle vient et plus tard elle part) ; g, ce qui est à ciel ouvert. Une seule lecture de texture pour tout.
 * solMouille : la terre et le bitume foncent, chacun à sa manière, sèchent par plaques ; refletMouille, après la lumière : le ciel dans les flaques, leurs ronds,
 * les gouttes qui éclatent autour de nous. Il faut BRUIT_GLSL.
 */
export const HUMIDE_GLSL = (M) => `
  uniform vec4 humide;
  // la vague qui monte sur la plage, le sable qu'elle fonce et qui sèche avant la suivante (l'idée de Cozywater, sans la bibliothèque). rivage : le niveau de la mer, la
  // hauteur où monte la vague (lieu.nappe ; 0 : pas de plage), le temps de la mer. Sa phase est celle de la ligne d'écume de l'eau (creerEau, balade.js), avec le même bruit :
  // la ligne arrive au bord, et l'eau continue en nappe sur le sable. Rien ne se calcule plus haut que la vague.
  uniform vec3 rivage;
  float hasardRive(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float bruitRive(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hasardRive(i), hasardRive(i + vec2(1.0, 0.0)), u.x), mix(hasardRive(i + vec2(0.0, 1.0)), hasardRive(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  vec3 sableRive(vec3 c, float couche, vec3 p) {
    float h = p.y - rivage.x;
    if (rivage.y < 0.001 || h < -0.05 || h > rivage.y * 1.35 || (couche != ${M.estran}.0 && couche != ${M.sable}.0)) return c;
    // s : 0, la vague touche le bord ; elle monte jusqu'à 0,14, se retire jusqu'à 0,46, et le sable sèche jusqu'au bout
    float s = fract(rivage.z * 0.085 + bruitRive(p.xz * 0.04) * 0.7 + 0.1);
    float haut = rivage.y * (0.6 + 0.75 * bruitLisse(p.xz * vec2(0.5, 0.25)));
    float bord = haut * smoothstep(0.0, 0.14, s) * (1.0 - smoothstep(0.16, 0.46, s)), nappe = smoothstep(-0.003, 0.012, bord - h) * step(0.003, bord);
    float atteint = 1.0 - smoothstep(haut - 0.03, haut + 0.004, h);
    // (pendant qu'elle monte, il reste un peu de l'humidité de la vague d'avant)
    float trempe = atteint * max(s < 0.14 ? 0.12 : 1.0 - 0.88 * smoothstep(0.34, 1.0, s + 0.3 * h / rivage.y - 0.1), nappe);
    c *= mix(vec3(1.0), vec3(0.56, 0.55, 0.62), trempe);
    c = mix(c, vec3(0.4, 0.78, 0.7), nappe * (0.3 + 0.25 * smoothstep(0.0, 0.05, bord - h)));
    float ecume = (1.0 - smoothstep(0.0, 0.014, abs(bord - h))) * step(0.003, bord) * smoothstep(0.25, 0.48, bruitLisse(p.xz * vec2(2.6, 1.7) + rivage.z * 0.2));
    return mix(c, vec3(0.95, 0.98, 1.0), ecume * 0.85);
  }
  uniform sampler2D flaqueCarte;
  uniform vec4 flaqueZone; // x0, z0, pas, 1 si la carte existe
  uniform vec2 flaqueTaille;
  uniform vec3 refletHaut, refletHorizon, refletSoleil, refletLumiere, refletBas;
  float flaqueVue = 0.0, flaqueBord = 0.0, mouilleVu = 0.0, lisseVu = 0.0;
  vec3 solMouille(vec3 c, float couche, vec3 p, vec3 n) {
    if (humide.x < 0.003) return c;
    // (le bord des flaques ondule : la carte n'a qu'un point tous les 25 cm)
    vec2 q = p.xz + 0.3 * vec2(bruitLisse(p.xz * 2.1) - 0.5, bruitLisse(p.zx * 2.1 + 7.0) - 0.5);
    vec2 st = ((q - flaqueZone.xy) / flaqueZone.z + 0.5) / flaqueTaille;
    vec2 k = flaqueZone.w > 0.5 && st.x > 0.0 && st.y > 0.0 && st.x < 1.0 && st.y < 1.0 ? texture(flaqueCarte, st).rg : vec2(0.0, 1.0);
    // (les creux restent mouillés plus longtemps : le sol sèche par plaques)
    float w = smoothstep(0.0, 0.55, humide.x * 1.25 - 0.25 * bruitLisse(p.xz * 0.55) + 0.3 * k.r * humide.x) * k.g;
    mouilleVu = w;
    bool dur = couche == ${M.route}.0 || couche == ${M.dalles}.0 || couche == ${M.pierre}.0;
    vec3 fonce = dur ? vec3(0.5, 0.53, 0.62) : couche == ${M.herbe}.0 ? vec3(0.8, 0.88, 0.84) : couche == ${M.sousBois}.0 ? vec3(0.72, 0.74, 0.74) : couche == ${M.neige}.0 ? vec3(1.0) : vec3(0.6, 0.58, 0.6);
    c *= mix(vec3(1.0), fonce, w);
    lisseVu = dur ? w : 0.25 * w;
    // la flaque : du creux vers ses bords, à mesure qu'elle se remplit
    float seuil = 1.0 - 0.94 * humide.y;
    // (l'herbe boit la sienne : la flaque s'arrête à son bord)
    if (k.r > 0.02 && couche != ${M.herbe}.0 && couche != ${M.sousBois}.0) {
      flaqueVue = smoothstep(seuil, seuil + 0.05, k.r) * k.g * smoothstep(0.93, 0.985, n.y);
      flaqueBord = flaqueVue * (1.0 - smoothstep(seuil + 0.04, seuil + 0.15, k.r));
    }
    return c * mix(vec3(1.0), vec3(0.5, 0.56, 0.64), flaqueVue);
  }
  // les ronds des gouttes : une case de 30 à 40 cm, une goutte par case, chacune à son heure (x, y : la pente de l'eau ; z : la crête, claire)
  vec3 rondsPluie(vec2 p, float t) {
    vec3 s = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      vec2 q = p * (k == 0 ? 2.7 : 3.9) + float(k) * 7.3, i = floor(q);
      float h = hasard2(i), u = fract(t * (0.75 + 0.45 * h) + h * 17.0);
      if (hasard2(i + 4.7) > 0.35 + 0.65 * humide.z) continue;
      vec2 d = q - i - 0.34 - 0.32 * vec2(hasard2(i + 3.1), hasard2(i + 9.2));
      float r = length(d), a = (1.0 - smoothstep(0.0, 0.05 + 0.03 * u, abs(r - 0.04 - u * 0.36))) * (1.0 - u) * (1.0 - u * 0.4);
      s += vec3(d / max(r, 0.02), 1.0) * a;
    }
    return s;
  }
  vec3 refletMouille(vec3 c, vec3 p) {
    if (mouilleVu < 0.01) return c;
    vec3 V = cameraPosition - p;
    float loin = length(V);
    V /= max(loin, 0.01);
    float pres = humide.z > 0.01 ? 1.0 - smoothstep(9.0, 22.0, loin) : 0.0;
    vec3 ronds = flaqueVue > 0.02 && pres > 0.0 ? rondsPluie(p.xz, humide.w) * pres * min(1.0, humide.z * 1.5) : vec3(0.0);
    vec3 n = normalize(vec3(ronds.x * 0.35 + 0.02 * (bruitLisse(p.xz * 3.0 + humide.w * 0.5) - 0.5), 1.0, ronds.y * 0.35 + 0.02 * (bruitLisse(p.zx * 3.0 - humide.w * 0.4) - 0.5)));
    float rase = 1.0 - clamp(dot(n, V), 0.0, 1.0);
    vec3 r = reflect(-V, n);
    // (de biais, une flaque du village ne reflète pas le ciel mais la forêt et les toits d'en face, en grandes taches ; refletBas : leur couleur, à l'heure qu'il est)
    float foret = 1.0 - smoothstep(0.34, 0.62, r.y + 0.5 * (bruitLisse(p.xz * 1.5 + r.xz * 1.5) - 0.5));
    vec3 ciel = mix(mix(refletHorizon, refletHaut, pow(clamp(r.y, 0.0, 1.0), 0.5)), refletBas, foret * 0.74) + refletLumiere * (pow(max(dot(r, refletSoleil), 0.0), 220.0) * 0.9 + pow(max(dot(r, refletSoleil), 0.0), 18.0) * 0.16);
    // (2026-12-23, vu sur le film : au soir, le ciel pâle en faisait des feuilles de papier. Le ciel reflété perd un quart de sa clarté, et l'eau peu profonde du bord laisse voir le sol)
    ciel *= 0.76;
    float f = flaqueVue * (0.3 + 0.5 * rase * rase) * (1.0 - 0.6 * flaqueBord) + (1.0 - flaqueVue) * lisseVu * 0.3 * rase * rase * rase;
    c = mix(c, ciel, clamp(f, 0.0, 0.92)) + refletHorizon * (ronds.z * 0.4 * flaqueVue + 0.03 * flaqueBord);
    // les gouttes qui éclatent sur le sol dur, tout près de nous
    if (pres > 0.0 && flaqueVue < 0.5) {
      vec2 q = p.xz * 4.3, i = floor(q);
      float h = hasard2(i + 1.7), u = fract(humide.w * (1.3 + h) + h * 31.0);
      vec2 d = fract(q) - 0.25 - 0.5 * vec2(hasard2(i + 6.1), hasard2(i + 2.9));
      if (u < 0.16 && h < humide.z * 0.8) c += refletHorizon * 0.42 * (1.0 - u / 0.16) * (1.0 - smoothstep(0.05, 0.05 + 0.09 * (0.4 + u * 4.0), length(d))) * pres * mouilleVu * (0.3 + 0.7 * lisseVu);
    }
    return c;
  }`;

/**
 * L'eau du lieu, le soir et sous la pluie : elle prend la lumière de l'heure (eauTeinte), se voile de la couleur du ciel (eauVoile.x), et chaque goutte y fait son rond
 * (eauVoile.y : la pluie ; z : le temps). Il faut EAU_GLSL.
 */
export const EAU_VIVANTE_GLSL = `
  uniform vec3 eauTeinte, eauVoile;
  vec3 eauVivante(vec3 c, vec3 p) {
    c = mix(c * eauTeinte, eauCielHorizon, eauVoile.x);
    float loin = distance(cameraPosition, p);
    if (eauVoile.y < 0.02 || loin > 30.0) return c;
    float s = 0.0;
    for (int k = 0; k < 2; k++) {
      vec2 q = p.xz * (k == 0 ? 1.9 : 2.7) + float(k) * 7.3, i = floor(q);
      float h = hasardE(i), u = fract(eauVoile.z * (0.7 + 0.45 * h) + h * 17.0);
      if (hasardE(i + 4.7) > 0.3 + 0.7 * eauVoile.y) continue;
      vec2 d = q - i - 0.36 - 0.28 * vec2(hasardE(i + 3.1), hasardE(i + 9.2));
      s += (1.0 - smoothstep(0.0, 0.05 + 0.04 * u, abs(length(d) - 0.04 - u * 0.34))) * (1.0 - u);
    }
    return c + eauCielHorizon * s * 0.5 * (1.0 - smoothstep(16.0, 30.0, loin));
  }`;

/** Le décor sous la pluie : ce qui regarde le ciel fonce, le feuillage un peu, rien à l'abri. Il faut ABRI_GLSL. */
export const DECOR_MOUILLE_GLSL = `
  uniform vec4 humide;
  vec3 decorMouille(vec3 c, float sorte, vec3 p, vec3 n) {
    if (humide.x < 0.003) return c;
    float w = humide.x * (1.0 - abrite(p + vec3(0.0, 0.12, 0.0)));
    bool feuille = (sorte > 0.5 && sorte < 5.5) || sorte > 10.5;
    return c * mix(vec3(1.0), feuille ? vec3(0.8, 0.87, 0.84) : mix(vec3(0.86, 0.87, 0.9), vec3(0.6, 0.63, 0.71), smoothstep(0.1, 0.75, n.y)), w);
  }`;

/** Le ciel du soir et du matin (creerCiel) : la lueur du soleil couchant autour de lui, à l'horizon ; le disque prend sa couleur et sa force. */
export const COUCHANT_GLSL = `
  uniform vec4 couchant; // la couleur, sa force
  uniform vec4 disque;   // la couleur du disque et de son halo, sa force
  vec3 cielDuSoir(vec3 c, vec3 d, vec3 s) {
    if (couchant.w > 0.003) {
      float cote = dot(normalize(d.xz + 1e-5), normalize(s.xz + 1e-5)) * 0.5 + 0.5;
      c = mix(c, couchant.rgb, couchant.w * (0.16 + 0.84 * cote * cote * cote) * exp(-max(d.y, 0.0) * 3.4));
    }
    float k = max(dot(d, s), 0.0);
    return c + disque.rgb * disque.w * (smoothstep(0.9990, 0.9994, k) * 1.2 + pow(k, 14.0) * 0.12);
  }`;
