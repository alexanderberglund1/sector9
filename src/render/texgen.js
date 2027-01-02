// GPU procedural PBR texture synthesis.
// Every material set (albedo+paintmask, normal, ORM) is rendered into tileable
// render targets with periodic noise so it can repeat seamlessly, and the
// world-space shader layer (materials.js) breaks up the repetition further.
import * as THREE from 'three';

export const NOISE_GLSL = /* glsl */`
uniform float uSeed;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21) + uSeed*0.137); p += dot(p, p + 45.32); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 17.17)); }
vec2 pm(vec2 i, float per){ return mod(i, per); }
float vnoise(vec2 p, float per){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  float a = hash(pm(i,per)), b = hash(pm(i+vec2(1,0),per)), c = hash(pm(i+vec2(0,1),per)), d = hash(pm(i+vec2(1,1),per));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
float gnoise(vec2 p, float per){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*f*(f*(f*6.-15.)+10.);
  vec2 ga = hash2(pm(i,per))*2.-1., gb = hash2(pm(i+vec2(1,0),per))*2.-1.;
  vec2 gc = hash2(pm(i+vec2(0,1),per))*2.-1., gd = hash2(pm(i+vec2(1,1),per))*2.-1.;
  float va = dot(ga, f), vb = dot(gb, f-vec2(1,0)), vc = dot(gc, f-vec2(0,1)), vd = dot(gd, f-vec2(1,1));
  return 0.5 + 0.75*mix(mix(va,vb,u.x), mix(vc,vd,u.x), u.y);
}
float fbm(vec2 uv, float freq, int oct, float gain){
  float s = 0., a = 0.5, n = 0.;
  for (int k = 0; k < 9; k++){ if (k >= oct) break; s += a*gnoise(uv*freq, freq); n += a; freq *= 2.; a *= gain; }
  return s/n;
}
float ridged(vec2 uv, float freq, int oct){
  float s = 0., a = 0.5, n = 0.;
  for (int k = 0; k < 8; k++){ if (k >= oct) break; s += a*(1.-abs(gnoise(uv*freq,freq)*2.-1.)); n += a; freq *= 2.; a *= 0.5; }
  return s/n;
}
vec3 voronoi(vec2 uv, float per){
  vec2 p = uv*per; vec2 n = floor(p), f = fract(p); float d1 = 8., d2 = 8., id = 0.;
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){
    vec2 g = vec2(i,j); vec2 o = hash2(pm(n+g,per)); vec2 r = g+o-f; float d = dot(r,r);
    if (d < d1){ d2 = d1; d1 = d; id = hash(pm(n+g,per)+3.1); } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2)-sqrt(d1), id);
}
float voronoiEdge(vec2 uv, float per){
  vec2 p = uv*per; vec2 n = floor(p), f = fract(p); vec2 mg = vec2(0), mr = vec2(0); float md = 8.;
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){
    vec2 g = vec2(i,j); vec2 o = hash2(pm(n+g,per)); vec2 r = g+o-f; float d = dot(r,r);
    if (d < md){ md = d; mr = r; mg = g; }
  }
  md = 8.;
  for (int j=-2;j<=2;j++) for (int i=-2;i<=2;i++){
    vec2 g = mg + vec2(i,j); vec2 o = hash2(pm(n+g,per)); vec2 r = g+o-f;
    if (dot(mr-r,mr-r) > 1e-5) md = min(md, dot(0.5*(mr+r), normalize(r-mr)));
  }
  return md / per;
}
`;

const SURF_GLSL = /* glsl */`
struct Surf { vec3 albedo; float mask; float height; float rough; float metal; float ao; };
vec2 warp(vec2 uv, float f, float a){ return uv + a*(vec2(fbm(uv, f, 4, .5), fbm(uv+.37, f, 4, .5)) - .5); }

Surf concreteFloor(vec2 uv){
  Surf s;
  float base = fbm(uv, 3., 7, .55), fine = fbm(uv+.21, 48., 3, .5), mid = fbm(uv+.6, 12., 4, .5);
  vec3 agg = voronoi(uv, 140.);
  float speck = smoothstep(.28, 0., agg.x) * step(.72, agg.z);
  float pit = smoothstep(.12, 0., voronoi(uv+.5, 90.).x) * step(.86, voronoi(uv+.5, 90.).z);
  vec2 w = warp(uv, 6., .04);
  float cm = smoothstep(.56, .72, fbm(uv+.71, 2., 4, .5));
  float crack = (1. - smoothstep(0., .0022, voronoiEdge(w, 4.))) * cm;
  float hair = (1. - smoothstep(0., .0012, voronoiEdge(warp(uv+.3, 9., .03), 9.))) * smoothstep(.6, .75, fbm(uv+.2, 3., 4, .5));
  vec2 jf = fract(uv*2.); float jd = min(min(jf.x, 1.-jf.x), min(jf.y, 1.-jf.y)) * .5;
  float joint = 1. - smoothstep(.0006, .0018, jd);
  float stain = smoothstep(.58, .78, fbm(uv+.37, 3., 6, .6));
  float trowel = fbm(vec2(uv.x*2., uv.y*14.)+.1, 4., 3, .5);
  s.height = .5 + .12*(base-.5) + .06*(fine-.5) + .03*(mid-.5) + .03*speck - .25*pit - .4*crack - .15*hair - .45*joint;
  vec3 c = vec3(.40,.395,.375) * (.72 + .55*base) * (.93 + .14*fine) * (.95+.1*trowel);
  c = mix(c, vec3(.56,.55,.52), speck*.6);
  c = mix(c, c*vec3(.30,.28,.25), stain*.85);
  c *= 1. - .7*crack - .35*hair - .6*joint - .4*pit;
  s.albedo = c; s.mask = 0.;
  s.rough = clamp(.86 - .45*stain + .08*(fine-.5) - .1*(mid-.5), .2, 1.);
  s.metal = 0.; s.ao = 1. - .7*crack - .6*joint - .3*pit - .2*hair;
  return s;
}

Surf blockWall(vec2 uv){
  Surf s;
  vec2 b = uv*vec2(6., 12.); float row = floor(b.y); b.x += mod(row, 2.)*.5;
  vec2 bi = floor(b), bf = fract(b);
  float md = min(min(bf.x, 1.-bf.x)*.4, min(bf.y, 1.-bf.y)*.2);
  float mortar = 1. - smoothstep(.003, .007, md);
  float bevel = smoothstep(.003, .02, md);
  float id = hash(mod(bi + vec2(0., 0.), vec2(6.,12.)) + 1.3);
  float porous = fbm(uv, 28., 4, .55), pits = smoothstep(.1, 0., voronoi(uv, 110.).x)*step(.6, voronoi(uv,110.).z);
  float peelN = fbm(warp(uv, 8., .04), 5., 7, .6);
  float peel = smoothstep(.665, .68, peelN);
  float peelEdge = smoothstep(.64, .665, peelN) - peel;
  float paintThin = fbm(uv+.4, 18., 3, .5);
  vec3 raw = vec3(.30,.29,.27) * (.75 + .4*porous) * (.88 + .24*id);
  raw = mix(raw, vec3(.36,.35,.33), mortar);
  vec3 paint = vec3(.88,.87,.84) * (.94 + .06*paintThin);
  paint = mix(paint, paint*.82, mortar*.6);
  s.mask = 1. - peel;
  s.albedo = mix(raw, paint, s.mask) * (1. - .25*peelEdge);
  s.height = .55 + .06*porous*(peel) + .02*porous - .4*mortar + .08*bevel*.3 - .1*pits*peel + .03*s.mask + .03*peelEdge;
  s.rough = mix(.92, .58 + .15*paintThin, s.mask);
  s.metal = 0.; s.ao = 1. - .5*mortar - .3*pits*peel;
  return s;
}

Surf tiles(vec2 uv){
  Surf s;
  vec2 t = uv*4.; vec2 ti = floor(t), tf = fract(t);
  float ed = min(min(tf.x, 1.-tf.x), min(tf.y, 1.-tf.y));
  float grout = 1. - smoothstep(.012, .02, ed);
  float bevel = smoothstep(.012, .06, ed);
  float id = hash(mod(ti, 4.) + 2.7), id2 = hash(mod(ti, 4.) + 9.1);
  float crackT = step(.78, id2) * (1. - smoothstep(0., .0015, voronoiEdge(warp(uv + id, 8., .02), 6.)));
  float chip = step(.7, hash(mod(ti,4.)+5.)) * (1. - smoothstep(.0, .05, length(tf - step(.5, vec2(id, id2))) - .06*fbm(uv, 64., 2, .5)));
  float dirt = fbm(uv, 6., 6, .55), film = fbm(uv+.5, 24., 3, .5);
  vec3 tc = vec3(.80,.82,.80) * (.94 + .08*id) * (.97 + .03*film);
  vec3 gc = vec3(.30,.29,.26) * (.7 + .6*dirt);
  vec3 c = mix(tc, gc, grout);
  c = mix(c, c*vec3(.75,.72,.62), smoothstep(.5, .85, dirt)*.6);
  c *= 1. - .6*crackT;
  c = mix(c, vec3(.5,.48,.45), chip*(1.-grout));
  s.albedo = c; s.mask = 0.;
  s.height = .6 + .3*bevel*(1.-chip*.8) - .35*grout - .2*crackT + .01*(id-.5);
  s.rough = mix(.08 + .35*smoothstep(.45,.9,dirt) + .05*film, .92, max(grout, chip));
  s.metal = 0.; s.ao = 1. - .45*grout - .3*crackT;
  return s;
}

Surf paintedMetal(vec2 uv, float corrugate){
  Surf s;
  // chips: small flakes, not blotches (a big sheet reads as cow spots at a distance)
  float chipN = fbm(warp(uv, 9., .03), 8., 7, .6);
  float chips = smoothstep(.685, .7, chipN);
  float rustN = fbm(uv+.5, 5., 7, .62);
  float rust = smoothstep(.56, .76, rustN) * smoothstep(.5, .66, chipN);
  rust = max(rust, chips * smoothstep(.35, .55, rustN));
  float scratch = smoothstep(.82, .9, fbm(vec2(uv.x*1., uv.y*40.), 6., 3, .5)) * smoothstep(.4, .7, fbm(uv+.9, 3., 3, .5));
  float grain = fbm(uv+.12, 40., 3, .5), pit = smoothstep(.12, .0, voronoi(uv, 120.).x);
  float streak = fbm(vec2(uv.x*24., uv.y*1.5)+.3, 4., 4, .5);
  vec3 paint = vec3(.86) * (.93 + .07*grain);
  vec3 steel = vec3(.56,.56,.57) * (.85 + .2*grain);
  vec3 rustC = mix(vec3(.30,.12,.05), vec3(.48,.24,.10), fbm(uv+.3, 30., 4, .5)) * (.75 + .3*streak);
  float paintP = (1. - chips) * (1. - rust);
  s.mask = paintP;
  vec3 c = mix(steel, paint, paintP);
  c = mix(c, rustC, rust);
  c = mix(c, steel*1.1, scratch*paintP*.6);
  s.albedo = c;
  float ridge = corrugate > 0. ? sin(uv.x*6.2831*corrugate)*.5+.5 : .5;
  s.height = (corrugate > 0. ? ridge*.7 : .5) + .03*paintP + .05*rust*(rustN-.5)*4. - .06*pit*rust - .02*scratch + .01*grain;
  s.rough = paintP*(.42 + .2*grain) + (1.-paintP)*(1.-rust)*(.32 + .15*grain) + rust*(.86 + .1*grain);
  s.rough = mix(s.rough, .3, scratch*paintP*.5);
  s.metal = (1.-paintP)*(1.-rust) + scratch*paintP*.6;
  s.ao = 1. - .3*pit*rust;
  return s;
}

Surf rustyMetal(vec2 uv){
  Surf s;
  float n1 = fbm(uv, 4., 7, .6), n2 = fbm(uv+.4, 16., 5, .55), n3 = fbm(uv+.8, 64., 3, .5);
  float scale = smoothstep(.45, .65, n1);
  float pitV = voronoi(uv, 80.).x; float pit = smoothstep(.2, 0., pitV)*step(.4, n2);
  vec3 dark = vec3(.12,.10,.09)*(.8+.4*n3);
  vec3 r1 = vec3(.36,.15,.06), r2 = vec3(.55,.30,.13), r3 = vec3(.22,.09,.04);
  vec3 rc = mix(mix(r3, r1, n2), r2, smoothstep(.55, .8, n3)*scale);
  float bare = smoothstep(.7, .78, fbm(uv+.15, 6., 5, .55));
  s.albedo = mix(mix(dark, rc, scale*.7 + .3*n2), vec3(.5,.5,.5), bare);
  s.mask = 0.;
  s.height = .5 + .15*(n2-.5) + .1*(n3-.5) + .08*scale - .25*pit;
  s.rough = mix(mix(.55, .9, scale), .35, bare);
  s.metal = mix(.35*(1.-scale), .95, bare);
  s.ao = 1. - .4*pit;
  return s;
}

Surf diamondPlate(vec2 uv){
  Surf s;
  vec2 p = uv*10.; vec2 c = fract(p) - .5; float rowo = mod(floor(p.y), 2.);
  vec2 q = fract(p + vec2(rowo*.5, 0.)) - .5;
  float a = rowo > .5 ? -.785 : .785;
  vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
  float bump = 1. - smoothstep(.0, .06, length(vec2(r.x*.33, r.y*1.6)) - .1);
  float wear = fbm(uv, 4., 6, .55), dirt = smoothstep(.45, .8, fbm(uv+.3, 3., 6, .6)), grain = fbm(uv+.9, 60., 3, .5);
  float rust = smoothstep(.66, .8, fbm(uv+.6, 6., 6, .6));
  vec3 steel = vec3(.58,.58,.6)*(.8 + .25*grain);
  vec3 cc = mix(steel, steel*1.25, bump*wear);
  cc = mix(cc, vec3(.18,.16,.13), dirt*(1.-bump)*.85);
  cc = mix(cc, vec3(.34,.16,.07)*(.7+.5*grain), rust);
  s.albedo = cc; s.mask = 0.;
  s.height = .4 + .5*bump + .02*grain;
  s.rough = mix(mix(.35, .22, bump*wear), .85, max(dirt*(1.-bump), rust));
  s.metal = 1. - max(dirt*(1.-bump)*.8, rust);
  s.ao = 1. - .25*(1.-bump)*dirt;
  return s;
}

Surf woodPlanks(vec2 uv){
  Surf s;
  float plank = floor(uv.x*5.); float pf = fract(uv.x*5.);
  float pid = hash(vec2(mod(plank,5.), 1.));
  float gap = 1. - smoothstep(.0, .03, min(pf, 1.-pf));
  vec2 g = vec2(uv.x*5. + pid*7., uv.y*1.);
  float grain = fbm(vec2(g.x*1.5, g.y*.6) + fbm(uv*vec2(1.,4.)+pid, 3., 4, .5)*.6, 6., 6, .5);
  float rings = sin((g.x + grain*2.)*25.)*.5+.5;
  float knot = smoothstep(.05, .0, voronoi(uv + pid, 6.).x - .02);
  float weather = fbm(uv+.3, 8., 6, .55);
  vec3 c = mix(vec3(.42,.30,.18), vec3(.58,.45,.30), rings*.5 + grain*.5) * (.75 + .4*pid);
  c = mix(c, vec3(.42,.40,.36), smoothstep(.45, .75, weather)*.6);
  c = mix(c, vec3(.2,.13,.08), knot);
  c *= 1. - .7*gap;
  s.albedo = c; s.mask = 0.;
  s.height = .55 + .08*rings + .05*grain - .5*gap - .06*knot;
  s.rough = .78 + .15*weather; s.metal = 0.; s.ao = 1. - .6*gap;
  return s;
}

// painted drywall over plaster, one repeat = 2.4 m: orange-peel roller texture, taped sheet seams
// every 1.2 m, screw pops, hairline cracks from the corners, water rings, and the odd gouge where
// the paint and paper face are torn back to grey gypsum. mask = painted (takes the room's paint)
Surf plaster(vec2 uv){
  Surf s;
  float peelT = fbm(uv+.13, 34., 3, .5), roll = fbm(vec2(uv.x*1.5, uv.y*6.)+.4, 5., 4, .5), big = fbm(uv+.7, 2., 5, .55);
  float sx = fract(uv.x*2.); float seamD = min(sx, 1.-sx);
  float seam = (1. - smoothstep(.004, .03, seamD)) * .5;
  vec2 sc = fract(uv*vec2(2., 6.)) - vec2(.02, .5); float pop = (1. - smoothstep(.002, .006, length(sc*vec2(1., .33)))) * step(.55, hash(floor(uv*vec2(2., 6.)) + 3.1));
  vec2 w = warp(uv+.2, 5., .05);
  float crackM = smoothstep(.62, .78, fbm(uv+.9, 2., 4, .5));
  float crack = (1. - smoothstep(0., .0016, voronoiEdge(w, 5.))) * crackM;
  float gN = fbm(warp(uv+.5, 6., .05), 4., 7, .6);
  float gouge = smoothstep(.74, .755, gN), gEdge = smoothstep(.72, .74, gN) - gouge;
  float ring = smoothstep(.6, .62, big) - smoothstep(.62, .66, big);
  float water = smoothstep(.58, .75, big);
  vec3 gyp = vec3(.52,.5,.47) * (.85 + .3*peelT);
  vec3 paint = vec3(.9,.89,.86) * (.96 + .04*peelT) * (.985 + .03*roll);
  paint *= 1. - .05*seam;
  paint = mix(paint, paint*vec3(.88,.82,.7), water*.3);
  paint *= 1. - .1*ring - .5*crack;
  s.mask = 1. - gouge;
  s.albedo = mix(gyp, paint, s.mask) * (1. - .35*gEdge);
  s.height = .55 + .015*peelT + .01*roll + .02*seam - .25*crack - .2*gouge - .3*pop + .04*gEdge;
  s.rough = mix(.95, .78 + .06*peelT - .1*water, s.mask);
  s.metal = 0.; s.ao = 1. - .4*crack - .3*gouge - .3*pop;
  return s;
}

Surf ceilingSlab(vec2 uv){
  Surf s;
  float n = fbm(uv, 3., 6, .55), f = fbm(uv+.2, 32., 3, .5);
  vec2 pf = fract(uv*vec2(2., 1.)); float pd = min(min(pf.x,1.-pf.x)*.5, min(pf.y,1.-pf.y));
  float seam = 1. - smoothstep(.001, .004, pd);
  vec2 tf = fract(uv*vec2(4., 4.)) - .5; float tie = 1. - smoothstep(.006, .012, length(tf));
  float stain = smoothstep(.55, .8, fbm(uv+.6, 2., 6, .6));
  vec3 c = vec3(.5,.49,.47)*(.8 + .4*n)*(.95 + .1*f);
  c = mix(c, c*vec3(.55,.5,.4), stain);
  c *= 1. - .5*seam - .7*tie;
  s.albedo = c; s.mask = 0.;
  s.height = .5 + .06*n + .04*f - .3*seam - .4*tie;
  s.rough = .9; s.metal = 0.; s.ao = 1. - .5*tie - .3*seam;
  return s;
}

// --- hospital set ---
// sheet vinyl (one repeat = 2.4 m): homogeneous flecked sheet, a heat-welded seam rod along one
// edge, heel scuffs, dull traffic paths and dirt held in the grain. mask = 1: tintable
Surf vinyl(vec2 uv){
  Surf s;
  float big = fbm(uv+.31, 2., 5, .55), mid = fbm(uv+.77, 9., 4, .5), fine = fbm(uv+.12, 72., 2, .5);
  vec3 v = voronoi(uv+.13, 150.);
  float fl = 1. - smoothstep(.10, .2, v.x);
  vec3 v2 = voronoi(uv+.57, 260.);
  float fl2 = 1. - smoothstep(.08, .16, v2.x);
  float sx = min(uv.x, 1. - uv.x) * 2.4;                       // metres from the seam
  float rod = 1. - smoothstep(.0025, .0042, sx);
  float rodEdge = smoothstep(.0035, .005, sx) * (1. - smoothstep(.005, .009, sx));
  // heel scuffs: short dark strokes in random cells
  vec2 sc = uv * 16.; vec2 sci = floor(sc), scf = fract(sc) - .5;
  float sh = hash(mod(sci, 16.) + 4.4), ang = hash(mod(sci, 16.) + 1.9) * 6.283;
  vec2 dd = vec2(cos(ang), sin(ang)); vec2 q = vec2(dot(scf, dd), dot(scf, vec2(-dd.y, dd.x)));
  float scuff = step(.8, sh) * (1. - smoothstep(.0, .01, abs(q.y) - .006 * (1. - abs(q.x) * 3.))) * (1. - smoothstep(.12, .3, abs(q.x)));
  float wear = smoothstep(.42, .78, big), dirt = smoothstep(.55, .85, fbm(uv+.4, 6., 6, .6));
  vec3 base = vec3(.78,.79,.76) * (.95 + .06*mid + .02*fine);
  vec3 fleck = mix(vec3(.42,.43,.42), vec3(.98,.98,.96), step(.45, v.z));
  vec3 c = mix(base, fleck, fl * (.25 + .35 * step(.7, v.z)));
  c = mix(c, vec3(.96,.96,.94), fl2 * .25);
  c = mix(c, c * vec3(.86,.83,.76), dirt * .55);
  c = mix(c, vec3(.55,.56,.54), rod * .6);
  c *= 1. - .25 * rodEdge;
  c = mix(c, vec3(.08,.08,.08), scuff * .75);
  s.albedo = c; s.mask = 1. - rod * .7 - scuff;
  s.height = .5 + .01 * fine + .006 * fl - .08 * rodEdge + .03 * rod;
  s.rough = .3 + .25 * wear + .12 * dirt + .06 * fine + .2 * rodEdge;
  s.metal = 0.; s.ao = 1. - .35 * rodEdge - .1 * dirt;
  return s;
}

// drop ceiling (one repeat = 2.4 m = 4 x 4 tiles of 600 mm): fissured mineral fibre in a white
// T-bar grid, the odd yellowed or water-stained tile and sagging corners
Surf dropTile(vec2 uv){
  Surf s;
  vec2 t = uv * 4.; vec2 ti = floor(t), tf = fract(t);
  float ed = min(min(tf.x, 1.-tf.x), min(tf.y, 1.-tf.y));
  float bar = 1. - smoothstep(.016, .02, ed);                // 24 mm T-bar
  float lip = smoothstep(.02, .024, ed) * (1. - smoothstep(.024, .04, ed));   // shadowed reveal at the tile edge
  float id = hash(mod(ti, 4.) + 1.3), id2 = hash(mod(ti, 4.) + 6.6);
  vec2 lu = uv + id;
  // fine fissured mineral fibre: many small worm-like pits, low contrast
  float fis = smoothstep(.62, .8, ridged(warp(lu, 30., .02), 48., 3));
  float pin = 1. - smoothstep(.0, .3, voronoi(lu, 260.).x);
  float mott = fbm(lu, 12., 4, .5);
  float stain = step(.82, id2) * smoothstep(.4, .75, fbm(uv + id2, 6., 5, .55));
  float rn = fbm(uv + id2, 6., 5, .55);
  float ring = step(.82, id2) * (smoothstep(.73, .745, rn) - smoothstep(.745, .77, rn));
  float sag = smoothstep(.75, 1., id) * (1. - ed * 2.);      // older tiles bow a little at the middle
  vec3 tileC = mix(vec3(.9,.9,.87), vec3(.86,.83,.75), smoothstep(.6, 1., id)) * (.97 + .04 * mott);
  tileC = mix(tileC, tileC * vec3(.8,.7,.52), stain * .7);
  tileC *= 1. - .4 * ring;
  tileC *= 1. - .1 * fis - .06 * pin;
  vec3 barC = vec3(.92,.92,.9);
  vec3 c = mix(tileC, barC, bar);
  c *= 1. - .35 * lip;
  s.albedo = c; s.mask = 0.;
  s.height = .5 + .12 * bar - .1 * lip - .03 * fis - .02 * pin - .03 * sag;
  s.rough = mix(.95, .4, bar);
  s.metal = bar * .2; s.ao = 1. - .5 * lip - .1 * fis;
  return s;
}

// woven fabric (privacy curtains, linen, scrubs): a fine weave, a soft printed pattern in the
// tintable mask, washing wear and the odd stain
Surf fabric(vec2 uv){
  Surf s;
  vec2 w = uv * 220.;
  float warpT = .5 + .5 * sin(w.x * 6.283) , weftT = .5 + .5 * sin(w.y * 6.283);
  float over = step(.5, fract(floor(w.x) * .5 + floor(w.y) * .5));
  float weave = mix(warpT, weftT, over);
  vec2 p = fract(uv * vec2(8., 8.)) - .5;
  float print = (1. - smoothstep(.22, .24, max(abs(p.x), abs(p.y)))) * .5 + (1. - smoothstep(.04, .06, abs(p.x))) * .5;   // soft windowpane check
  float wash = fbm(uv + .2, 4., 5, .55), stain = smoothstep(.72, .8, fbm(uv + .9, 3., 6, .6));
  vec3 c = vec3(.86) * (.9 + .1 * weave) * (.95 + .08 * wash);
  c = mix(c, c * .82, print * .35);
  c = mix(c, c * vec3(.75,.65,.5), stain * .5);
  s.albedo = c; s.mask = 1. - stain * .6;
  s.height = .5 + .12 * weave + .03 * wash;
  s.rough = .9 + .06 * weave;
  s.metal = 0.; s.ao = .85 + .15 * weave;
  return s;
}

// synthetic glove leather, one tile = 7 cm on the hands: pebbled grain, stretch creases, scuffed shine
Surf leather(vec2 uv){
  Surf s;
  vec2 w = warp(uv, 8., .02);
  float cell = voronoiEdge(w, 64.), pebble = smoothstep(0., .22, cell);
  float fine = fbm(uv + .4, 96., 3, .5), broad = fbm(uv + .15, 5., 4, .5);
  float cr = smoothstep(.62, .5, abs(fbm(warp(uv + .3, 5., .06) * vec2(1., 1.), 12., 3, .5) - .5) * 9.) * smoothstep(.45, .7, fbm(uv + .8, 4., 3, .5));
  float scuff = smoothstep(.58, .75, fbm(uv + .6, 6., 5, .6));
  s.albedo = vec3(.8) * (.85 + .15 * pebble) * (.9 + .2 * broad) * (1. - .25 * cr); s.mask = 1.;
  s.height = .5 + .07 * pebble + .04 * (fine - .5) + .10 * (broad - .5) - .10 * cr;
  s.rough = clamp(.80 + .14 * (1. - pebble) - .22 * scuff + .10 * cr, .3, 1.);
  s.metal = 0.; s.ao = 1. - .25 * (1. - pebble) - .3 * cr;
  return s;
}

// brushed stainless (gurneys, morgue doors, sinks): directional grain, fingerprints, water spots
Surf brushed(vec2 uv){
  Surf s;
  float grain = fbm(vec2(uv.x * 2., uv.y * 180.) + .3, 4., 4, .5);
  float grain2 = fbm(vec2(uv.x * 1., uv.y * 420.) + .7, 4., 3, .5);
  float smudge = smoothstep(.55, .75, fbm(uv + .5, 5., 5, .6));
  vec3 sp = voronoi(uv + .3, 40.); float spot = (1. - smoothstep(.06, .12, sp.x)) * step(.75, sp.z);
  float dent = smoothstep(.8, .9, fbm(uv + .1, 3., 4, .5));
  vec3 c = vec3(.68,.69,.7) * (.92 + .1 * grain + .05 * grain2);
  c = mix(c, c * .9, smudge * .5);
  c = mix(c, vec3(.78,.78,.76), spot * .4);
  s.albedo = c; s.mask = 0.;
  s.height = .5 + .02 * grain + .01 * grain2 - .05 * dent;
  s.rough = .22 + .12 * grain + .18 * smudge + .15 * spot;
  s.metal = 1.; s.ao = 1.;
  return s;
}

// --- decal atlas: 4x4 cells ---
float splat(vec2 p, float seed, float spread){
  float a = atan(p.y, p.x), r = length(p);
  float rays = fbm(vec2(a/6.2831 + seed, seed*.3), 8., 4, .6);
  float edge = .22 + .14*fbm(p*.5+seed, 5., 5, .55) + spread*pow(rays, 3.)*.5;
  float m = 1. - smoothstep(edge-.02, edge, r);
  // droplets
  vec3 v = voronoi(p*.5 + .5 + seed, 9.);
  float drop = (1. - smoothstep(.05, .09, v.x)) * step(.62, v.z) * smoothstep(.48, .2, r);
  return max(m, drop);
}
// ---------------------------------------------------------------- outdoor surfaces
// gradient noise with separate x/y periods (stretched patterns that still tile)
float gn2(vec2 p, vec2 per){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*f*(f*(f*6.-15.)+10.);
  vec2 ga = hash2(mod(i,per))*2.-1., gb = hash2(mod(i+vec2(1,0),per))*2.-1.;
  vec2 gc = hash2(mod(i+vec2(0,1),per))*2.-1., gd = hash2(mod(i+vec2(1,1),per))*2.-1.;
  return 0.5 + 0.75*mix(mix(dot(ga,f), dot(gb,f-vec2(1,0)), u.x), mix(dot(gc,f-vec2(0,1)), dot(gd,f-vec2(1,1)), u.x), u.y);
}
float fbm2(vec2 uv, vec2 freq, int oct){
  float s = 0., a = .5, n = 0.;
  for (int k = 0; k < 6; k++){ if (k >= oct) break; s += a*gn2(uv*freq, freq); n += a; freq *= 2.; a *= .5; }
  return s/n;
}

// oiled walnut gunstock, one tile = 22 x 14 cm, grain along u: wandering growth rings, long fibres,
// open pores, a little cross-grain figure in the sheen, handling dents rubbed smooth
Surf walnut(vec2 uv){
  Surf s;
  float drift = fbm2(uv, vec2(1., 3.), 4), figure = fbm2(uv + .31, vec2(9., 2.), 3);
  float ring = .5 + .5 * sin(6.28318 * (uv.y * 6. + (drift - .5) * 5.)); ring = pow(ring, 2.2);
  float fibre = fbm2(uv + .17, vec2(4., 130.), 4), fine = fbm2(uv + .61, vec2(12., 400.), 2);
  float pore = smoothstep(.60, .74, fbm2(uv + .43, vec2(26., 300.), 2)) * (.45 + .55 * ring);
  float streak = smoothstep(.52, .72, fbm2(uv + .77, vec2(1., 11.), 3)), dent = smoothstep(.70, .82, fbm(uv + .12, 9., 3, .5)), worn = smoothstep(.45, .7, fbm(uv + .55, 3., 5, .55));
  vec3 c = mix(vec3(.47, .27, .145), vec3(.25, .125, .062), ring * .7);
  c = mix(c, vec3(.17, .085, .048), streak * .5);
  c *= .72 + .56 * fibre; c *= .92 + .16 * figure; c *= 1. - .55 * pore;
  s.albedo = c; s.mask = 0.;
  s.height = .5 + .016 * (fibre - .5) + .010 * (fine - .5) - .018 * pore - .05 * dent;
  s.rough = clamp(.46 + .10 * (fibre - .5) + .12 * (figure - .5) + .14 * pore - .08 * worn, .25, 1.);
  s.metal = 0.; s.ao = 1. - .35 * pore;
  return s;
}

// road asphalt, 6 m per repeat: oxidised binder, exposed aggregate in the wheel paths,
// long and alligator cracks, tar sealant snakes, cut-in patch repairs and oil drips
Surf asphalt(vec2 uv){
  Surf s;
  float big = fbm(uv, 2., 5, .55), mid = fbm(uv+.13, 9., 4, .5), fine = fbm(uv+.41, 96., 3, .5);
  vec3 ag = voronoi(uv, 300.);
  float stone = smoothstep(.46, .2, ag.x);
  float expose = smoothstep(.3, .72, fbm(uv+.7, 4., 5, .55));
  vec3 ag2 = voronoi(uv+.37, 640.);
  float grit = smoothstep(.36, .12, ag2.x) * step(.5, ag2.z);
  vec2 w = warp(uv, 3., .05);
  float alli = smoothstep(.62, .72, fbm(uv+.29, 2., 4, .5));
  float crackA = (1. - smoothstep(0., .0011, voronoiEdge(warp(uv+.5, 12., .015), 18.))) * alli;
  float eL = voronoiEdge(w, 3.);
  float longM = smoothstep(.58, .66, fbm(uv+.83, 3., 4, .5));
  float crackL = (1. - smoothstep(0., .0009, eL)) * longM;
  float crack = max(crackA, crackL);
  float seal = (1. - smoothstep(.0022, .0045, eL)) * smoothstep(.56, .64, fbm(uv+.19, 2., 3, .5)) * (1. - crackA);
  // cut-in patch repairs on a 3 x 2 grid of cells (about one in four cells)
  vec2 pc = uv*vec2(3.,2.); vec2 pi = floor(pc), pf = fract(pc);
  float ph = hash(mod(pi, vec2(3.,2.)) + 4.2);
  vec2 pr = vec2(.12 + .22*hash(mod(pi,vec2(3.,2.))+1.1), .12 + .2*hash(mod(pi,vec2(3.,2.))+2.3));
  vec2 po = vec2(hash(mod(pi,vec2(3.,2.))+6.1), hash(mod(pi,vec2(3.,2.))+7.9))*.3 - .15;
  vec2 pd = abs(pf - .5 - po) - pr;
  float pdist = max(pd.x, pd.y);
  float isP = step(.84, ph);
  float patchM = isP * (1. - smoothstep(-.003, 0., pdist));
  float patchEdge = isP * (1. - smoothstep(0., .005, abs(pdist)));
  float oil = smoothstep(.64, .82, fbm(uv+.91, 5., 6, .6));
  vec3 binder = vec3(.062,.062,.064) * (.8 + .55*big) * (.92 + .16*mid);
  binder = mix(binder, vec3(.105,.103,.1), smoothstep(.45, .8, big)*.6);      // oxidised, sun-greyed
  vec3 stoneC = mix(vec3(.17,.165,.16), vec3(.27,.26,.245), ag.z) * (.85 + .3*fine);
  float showS = stone*expose*.9 + grit*.55*(.4 + .6*expose);
  vec3 c = mix(binder, stoneC, clamp(showS, 0., 1.));
  vec3 fresh = vec3(.042,.042,.044) * (.9 + .2*fine);
  vec3 fStone = mix(fresh, stoneC*.6, stone*.25);
  c = mix(c, mix(c, fStone, .55), patchM);
  c = mix(c, vec3(.025,.025,.026), max(seal, patchEdge*.8));
  c *= 1. - .55*crack;
  c = mix(c, c*vec3(.55,.52,.5), oil*.75);
  s.albedo = c; s.mask = 0.;
  s.height = .5 + .07*stone*expose + .025*(fine-.5) + .03*grit + .02*(mid-.5) - .4*crack + .05*seal + .015*patchM - .04*patchEdge;
  s.rough = clamp(.9 - .12*stone*expose - .4*seal - .25*oil - .06*patchM + .05*(fine-.5), .3, 1.);
  s.metal = 0.; s.ao = 1. - .65*crack - .15*(1.-stone)*expose;
  return s;
}

// poured concrete sidewalk, 3 m per repeat = 2 x 2 slabs of 1.5 m: tooled joints with a
// smooth edger margin, cross-brushed broom finish, cracked slabs, gum and leaf stains
Surf sidewalk(vec2 uv){
  Surf s;
  vec2 t = uv*2.; vec2 ti = floor(t), tf = fract(t);
  float ed = min(min(tf.x, 1.-tf.x), min(tf.y, 1.-tf.y));
  float joint = 1. - smoothstep(.0025, .0055, ed);
  float margin = smoothstep(.0055, .009, ed) * (1. - smoothstep(.024, .03, ed));
  float id = hash(mod(ti, 2.) + 3.7), id2 = hash(mod(ti, 2.) + 8.3);
  float broom = fbm2(uv, vec2(3., 220.), 3);
  float base = fbm(uv, 3., 6, .55), fine = fbm(uv+.2, 80., 3, .5);
  vec3 agg = voronoi(uv, 420.);
  float speck = smoothstep(.25, 0., agg.x) * step(.7, agg.z);
  float crack = step(.84, id2) * (1. - smoothstep(0., .0011, voronoiEdge(warp(uv + id, 6., .06), 2.))) * (1. - margin);
  float gum = 0.;
  vec3 gv = voronoi(uv+.61, 36.);
  gum = (1. - smoothstep(.05, .09, gv.x)) * step(.93, gv.z);
  float stain = smoothstep(.56, .8, fbm(uv+.37, 4., 6, .6));
  float leaf = (1. - smoothstep(.0, .12, voronoi(uv+.17, 22.).x)) * step(.85, voronoi(uv+.17, 22.).z) * smoothstep(.5, .7, fbm(uv+.4, 6., 3, .5));
  vec3 c = vec3(.37,.36,.34) * (.82 + .3*base) * (.93 + .14*fine) * (.9 + .12*id);
  c *= mix(.94 + .12*broom, 1.03, margin);
  c = mix(c, vec3(.56,.55,.52), speck*.5);
  c = mix(c, c*vec3(.55,.52,.47), stain*.7);
  c = mix(c, vec3(.13,.12,.11), gum*.85);
  c = mix(c, c*vec3(.62,.5,.38), leaf*.7);
  c = mix(c, vec3(.09,.1,.07), joint*.85);
  c *= 1. - .6*crack;
  s.albedo = c; s.mask = 0.;
  s.height = .55 + .05*(broom-.5)*(1.-margin) + .03*(base-.5) + .02*speck - .45*joint - .3*crack + .02*gum;
  s.rough = clamp(.88 - .12*margin - .2*stain*.5 + .05*(fine-.5) - .3*gum, .3, 1.);
  s.metal = 0.; s.ao = 1. - .7*joint - .5*crack;
  return s;
}

// face brick in running bond, 2.25 m per repeat (10 x 30 courses of 225 x 75 mm with 10 mm
// recessed mortar): per-brick colour and firing variation, chipped arrises, soot and bloom
Surf brick(vec2 uv){
  Surf s;
  vec2 b = uv*vec2(10., 30.); float row = floor(b.y); b.x += mod(row, 2.)*.5;
  vec2 bi = floor(b), bf = fract(b);
  vec2 bk = mod(bi, vec2(10., 30.));
  float id = hash(bk + 1.3), id2 = hash(bk + 5.9), id3 = hash(bk + 9.4);
  float chipN = fbm(uv+id*.3, 120., 3, .5);
  float mx = min(bf.x, 1.-bf.x) * 2.25/10., my = min(bf.y, 1.-bf.y) * 2.25/30.;   // metres to the joint
  float md = min(mx, my) + (chipN - .5)*.004;
  float mortar = 1. - smoothstep(.0045, .0058, md);
  float arris = smoothstep(.0045, .012, md);
  float pores = fbm(uv, 160., 3, .5);
  vec3 pv = voronoi(uv+.2, 700.);
  float pit = smoothstep(.2, 0., pv.x) * step(.75, pv.z);
  vec3 c0 = mix(vec3(.30,.12,.075), vec3(.44,.2,.12), id);
  c0 = mix(c0, vec3(.4,.27,.18), step(.86, id2)*.8);       // buff/pale bricks
  c0 = mix(c0, vec3(.17,.085,.06), step(.9, id3));         // dark flashed headers
  float burn = fbm(uv*vec2(1.,1.)+id2, 30., 3, .5);
  vec3 c = c0 * (.78 + .42*pores) * (.9 + .2*burn);
  c = mix(c, c*1.2 + .03, smoothstep(.0058, .009, md) * (1.-arris) * .5);   // lighter worn edges
  vec3 mc = vec3(.40,.385,.355) * (.8 + .3*fbm(uv+.5, 200., 2, .5));
  c = mix(c, mc, mortar);
  float soot = smoothstep(.5, .8, fbm(uv+.33, 3., 5, .6));
  c = mix(c, c*vec3(.45,.43,.42), soot*.6);
  float bloom = smoothstep(.66, .82, fbm(uv+.77, 5., 5, .6));
  c = mix(c, vec3(.55,.53,.5), bloom*.35*(1.-mortar*.5));
  c *= 1. - .5*pit;
  s.albedo = c; s.mask = 1. - mortar;
  s.height = .3 + .5*(1.-mortar)*(.7 + .3*arris) + .05*(pores-.5)*(1.-mortar) - .15*pit;
  s.rough = mix(.86 - .05*id, .95, mortar);
  s.metal = 0.; s.ao = 1. - .5*mortar - .25*pit;
  return s;
}

// painted wood lap siding, 2.4 m per repeat (16 boards, 150 mm exposure): each board thickens
// to a shadowed butt edge, staggered butt joints, weathered grey wood showing where paint peels.
// mask = paint (tinted per house)
Surf siding(vec2 uv){
  Surf s;
  float by = uv.y*16.; float row = floor(by), f = fract(by);
  float rid = hash(vec2(mod(row, 16.), 2.1));
  float jx = fract(uv.x*1. + rid);                             // one butt joint per board per repeat
  float joint = 1. - smoothstep(.0008, .0018, min(jx, 1.-jx));
  float grain = fbm2(vec2(uv.x + rid, uv.y), vec2(4., 160.), 4);
  float peelN = fbm(warp(uv, 6., .03), 6., 6, .6) + (rid-.5)*.08;
  float peel = smoothstep(.735, .745, peelN);
  float peelEdge = smoothstep(.715, .735, peelN) - peel;
  float chalk = fbm(uv+.4, 24., 3, .5);
  float lip = smoothstep(0., .07, f);                          // butt edge (bottom of each board)
  float under = 1. - smoothstep(.86, 1., f);                    // in the shadow of the board above
  vec3 wood = mix(vec3(.12,.12,.115), vec3(.19,.185,.17), grain) * (.85 + .2*rid);   // weathered grey wood
  vec3 paint = vec3(.86,.85,.82) * (.95 + .05*chalk) * (.94 + .06*grain);
  s.mask = 1. - peel;
  vec3 c = mix(wood, paint, s.mask) * (1. - .2*peelEdge);
  float dirt = smoothstep(.75, 1., f) * .25 + smoothstep(.5, .85, fbm(uv+.2, 4., 5, .6))*.25;
  c *= 1. - dirt;
  c *= 1. - .6*joint;
  s.albedo = c;
  s.height = .2 + .55*(1. - f)*lip + .012*grain + .03*grain*peel + .02*s.mask + .02*peelEdge - .3*joint;
  s.rough = mix(.9, .66 + .2*chalk, s.mask);
  s.metal = 0.; s.ao = mix(.55, 1., under*lip) * (1. - .5*joint);
  return s;
}

// three-tab asphalt shingles, 2.1 m per repeat (15 courses of 140 mm, tabs of 350 mm):
// granule colour per tab, darker slots, algae streaks and moss in the keyways
Surf shingles(vec2 uv){
  Surf s;
  float by = uv.y*15.; float row = floor(by), f = fract(by);
  float tx = uv.x*6. + mod(row, 2.)*.5 + step(.5, fract(row*.3333))*.25;
  float ti = floor(tx), tf = fract(tx);
  float id = hash(vec2(mod(ti, 6.), mod(row, 15.)) + 2.2);
  float slot = (1. - smoothstep(.012, .022, min(tf, 1.-tf))) * smoothstep(.55, .5, f);
  float gr = fbm(uv+id, 300., 2, .5);
  vec3 gv = voronoi(uv, 900.);
  vec3 c = mix(vec3(.11,.105,.1), vec3(.2,.18,.16), id) * (.75 + .5*gr);
  c = mix(c, vec3(.3,.28,.25), smoothstep(.3, .05, gv.x)*step(.8, gv.z)*.6);
  float lip = smoothstep(0., .06, f);
  float algae = smoothstep(.55, .8, fbm2(uv, vec2(18., 2.), 4)) * smoothstep(.4, .7, fbm(uv+.3, 3., 4, .5));
  c = mix(c, vec3(.04,.045,.035), algae*.6);
  float moss = smoothstep(.62, .75, fbm(uv+.9, 8., 5, .6)) * (slot + smoothstep(.8, 1., f));
  c = mix(c, vec3(.1,.14,.05), clamp(moss, 0., 1.)*.8);
  c = mix(c, vec3(.03,.03,.03), slot*.9);
  float under = 1. - smoothstep(.88, 1., f);
  s.albedo = c; s.mask = 0.;
  s.height = .25 + .5*(1.-f)*lip - .3*slot + .04*gr;
  s.rough = .93 - .05*gr; s.metal = 0.; s.ao = mix(.5, 1., under*lip) * (1. - .5*slot);
  return s;
}

// grass blades seen from above: one tapered stroke per cell at a random angle (3x3 neighbourhood
// so strokes cross cell borders). x = coverage, y = tip-ness (0 root .. 1 tip), z = blade id
vec3 blades(vec2 uv, float per, float seed){
  vec2 p = uv*per; vec2 i = floor(p), f = fract(p);
  vec3 m = vec3(0.);
  for (int j=-1;j<=1;j++) for (int k=-1;k<=1;k++){
    vec2 g = vec2(float(k), float(j)); vec2 c = mod(i+g, per);
    vec2 o = hash2(c + seed); float a = hash(c + seed + 3.3)*6.2832;
    vec2 d = f - g - o; float ca = cos(a), sa = sin(a);
    vec2 r = vec2(ca*d.x + sa*d.y, -sa*d.x + ca*d.y);
    float len = .8 + .7*hash(c + seed + 7.1);
    float t = clamp(r.x/len + .5, 0., 1.);                       // 0 root .. 1 tip
    float w = .085*(1. - t*.85);
    float b = (1. - smoothstep(w*.6, w, abs(r.y))) * step(abs(r.x), len*.5);
    float v = b * (.55 + .45*hash(c + seed + 1.9));
    if (v > m.x) m = vec3(v, t, hash(c + seed + 5.5));
  }
  return m;
}
// lawn at the end of autumn, 4 m per repeat: layered blades over dark thatch, straw patches,
// bare mud and fallen leaves
Surf lawn(vec2 uv){
  Surf s;
  vec3 b1 = blades(uv, 150., 1.), b2 = blades(uv, 230., 7.), b3 = blades(uv+.5, 330., 13.);
  vec3 top = b1.x > .2 ? b1 : (b2.x > .2 ? b2 : b3);
  float cov = max(b1.x, max(b2.x*.9, b3.x*.8));
  float layer = b1.x > .2 ? 1. : (b2.x > .2 ? .7 : (b3.x > .2 ? .45 : 0.));
  float health = fbm(uv+.2, 3., 6, .55);
  float bare = smoothstep(.64, .76, fbm(uv+.6, 4., 6, .6));
  vec3 lv = voronoi(uv+.3, 50.);
  float leaves = (1. - smoothstep(.05, .14, lv.x)) * step(.8, lv.z) * (1. - bare*.5);
  vec3 green = mix(vec3(.055,.085,.028), vec3(.11,.15,.05), top.z);
  vec3 straw = mix(vec3(.18,.16,.09), vec3(.27,.23,.13), top.z);
  vec3 blade = mix(straw, green, smoothstep(.3, .62, health + (top.z - .5)*.3));
  blade *= .7 + .45*top.y;                                      // tips catch more light
  vec3 thatch = vec3(.05,.045,.03) * (.8 + .4*fbm(uv+.1, 90., 3, .5));
  vec3 c = mix(thatch, blade, cov * (.6 + .4*layer));
  vec3 mud = vec3(.085,.065,.045) * (.8 + .4*fbm(uv+.1, 60., 3, .5));
  c = mix(c, mud, bare*(.75 - .4*cov*layer));
  c = mix(c, mix(vec3(.26,.12,.04), vec3(.2,.14,.07), lv.z), leaves*.9);
  s.albedo = c; s.mask = 0.;
  s.height = .3 + .45*cov*layer*(1. - bare*.6) + .06*leaves;
  s.rough = mix(.88, .7, bare*.4); s.metal = 0.; s.ao = mix(.45, 1., cov*layer) * (1. - .15*bare);
  return s;
}

// flat tar-and-gravel roof, 3 m per repeat
Surf gravelRoof(vec2 uv){
  Surf s;
  vec3 v = voronoi(uv, 160.), v2 = voronoi(uv+.5, 330.);
  float st = smoothstep(.45, .15, v.x), st2 = smoothstep(.4, .12, v2.x);
  float tar = smoothstep(.6, .75, fbm(uv, 5., 5, .6));
  vec3 c = mix(vec3(.05,.05,.05), mix(vec3(.25,.24,.22), vec3(.38,.36,.33), v.z), st*(1.-tar*.8));
  c = mix(c, mix(vec3(.2,.19,.18), vec3(.32,.3,.27), v2.z), st2*(1.-st)*(1.-tar)*.8);
  float puddleDirt = smoothstep(.55, .8, fbm(uv+.3, 3., 5, .6));
  c *= 1. - .4*puddleDirt;
  s.albedo = c; s.mask = 0.;
  s.height = .3 + .5*st + .25*st2*(1.-st) - .1*tar;
  s.rough = mix(.92, .5, tar*.6); s.metal = 0.; s.ao = mix(.6, 1., max(st, st2));
  return s;
}

// ---- subway set
// glazed 150 x 75 mm wall tile in running bond, 1.2 m per repeat. mask = glaze (the paint bands colour it)
Surf subway(vec2 uv){
  Surf s;
  vec2 b = uv*vec2(8., 16.); float row = floor(b.y); b.x += mod(row, 2.)*.5;
  vec2 bi = vec2(mod(floor(b.x), 8.), mod(row, 16.)), bf = fract(b), d = min(bf, 1.-bf)*vec2(.15, .075);
  float ed = min(d.x, d.y), id = hash(bi + 1.7), id2 = hash(bi + 23.1), id3 = hash(bi + 41.3);
  float grout = 1. - smoothstep(.0013, .0025, ed), bevel = smoothstep(.0016, .010, ed);
  float lost = 0. * id3;
  vec2 corner = (bf - step(.5, vec2(id, id2)))*vec2(.15, .075);
  float chip = step(.86, id2) * (1. - smoothstep(.010, .014, length(corner) + .012*(fbm(uv, 48., 3, .5)-.5)));
  float craze = step(.72, id) * (1. - smoothstep(0., .0011, voronoiEdge(warp(uv+id, 10., .015), 20.))), crack = step(.93, id2) * (1. - smoothstep(0., .0014, voronoiEdge(warp(uv+id2, 6., .03), 5.)));
  float dirt = fbm(uv, 5., 6, .55), film = fbm(uv+.5, 28., 3, .5), wave = fbm(uv+id, 14., 2, .5);
  vec3 glaze = vec3(.86,.86,.83) * (.90 + .13*id) * (.97 + .05*film);
  vec3 gc = vec3(.20,.18,.15) * (.6 + .7*dirt), body = vec3(.44,.36,.28)*(.8 + .4*film), bed = vec3(.26,.25,.23)*(.7 + .6*film);
  vec3 col = mix(glaze, gc, grout);
  col = mix(col, col*vec3(.66,.60,.47), smoothstep(.5, .8, dirt)*.65);
  col *= 1. - .22*craze - .55*crack;
  col = mix(col, body, chip*(1.-grout)); col = mix(col, bed, lost);
  s.albedo = col; s.mask = (1.-grout)*(1.-chip)*(1.-lost);
  s.height = .5 + .26*bevel*(1.-chip*.7) - .22*grout + .02*(wave-.5) + .035*(id-.5) - .10*crack;
  s.height = mix(s.height, .22 + .10*film, lost);
  s.rough = mix(.10 + .30*smoothstep(.42, .85, dirt) + .06*film, .93, max(max(grout, chip), lost));
  s.metal = 0.; s.ao = 1. - .45*grout - .2*crack - .35*lost;
  return s;
}

// precast tunnel lining, 2.4 m per repeat: two rings, staggered cross joints, bolt pockets, soot and lime
Surf lining(vec2 uv){
  Surf s;
  vec2 b = vec2(uv.x*2., uv.y); float ring = floor(b.x); b.y += mod(ring, 2.)*.5;
  vec2 bf = vec2(fract(b.x), fract(b.y)); vec2 d = min(bf, 1.-bf)*vec2(1.2, 2.4);
  float ed = min(d.x, d.y), joint = 1. - smoothstep(.005, .010, ed), lip = 1. - smoothstep(.010, .045, ed);
  vec2 q = abs(bf-.5)*vec2(1.2, 2.4); vec2 pq = min(abs(q - vec2(.47, .35)), abs(q - vec2(.47, .95)));
  float pocket = 1. - smoothstep(.030, .042, max(pq.x*1.25, pq.y));
  float bolt = 1. - smoothstep(.012, .017, length(pq));
  float n = fbm(uv, 4., 7, .56), fine = fbm(uv+.2, 60., 3, .5), form = fbm(vec2(uv.x*1., uv.y*10.)+.3, 5., 3, .5);
  float bug = smoothstep(.22, .05, voronoi(uv+.4, 70.).x) * step(.80, voronoi(uv+.4, 70.).z);
  float run = smoothstep(.55, .78, fbm(vec2(uv.x*6., uv.y*.5)+.15, 4., 5, .55)), lime = run * smoothstep(.45, .7, fbm(uv+.6, 9., 5, .6));
  float rust = smoothstep(.62, .8, fbm(vec2(uv.x*8., uv.y*.7)+.55, 3., 5, .55)) * .8;
  vec3 col = vec3(.215,.205,.19) * (.62 + .75*n) * (.9 + .2*fine) * (.94 + .12*form) * (.94 + .12*hash(vec2(mod(ring, 2.), floor(b.y))));
  col = mix(col, vec3(.045,.042,.040), smoothstep(.45, .75, fbm(uv+.8, 3., 6, .6))*.6);
  col = mix(col, vec3(.46,.44,.39)*(.8+.4*fine), lime*.55);
  col = mix(col, vec3(.20,.085,.035), rust*.45);
  col *= 1. - .75*joint - .55*pocket - .3*bug;
  col = mix(col, vec3(.13,.07,.045), bolt);
  s.albedo = col; s.mask = 0.;
  s.height = .5 + .06*(n-.5) + .05*(fine-.5) + .03*(form-.5) - .35*joint - .07*lip - .42*pocket + .34*bolt - .14*bug + .05*lime;
  s.rough = clamp(.88 - .34*run + .1*(fine-.5), .25, 1.); s.metal = 0.; s.ao = 1. - .7*joint - .5*pocket*(1.-bolt) - .2*bug;
  return s;
}

// crushed track ballast, 1.6 m per repeat
Surf ballast(vec2 uv){
  Surf s;
  vec2 w = warp(uv, 12., .02); vec3 a = voronoi(w, 30.), b2 = voronoi(w+.43, 52.);
  float sa = smoothstep(.02, .30, a.y), sb = smoothstep(.02, .26, b2.y);
  float ha = (1. - a.x*a.x*1.1) * sa, hb = (.62 - b2.x*b2.x*.8) * sb, top = step(hb, ha - .1*step(.55, a.z));
  float id = mix(b2.z, a.z, top), ht = mix(hb, ha - .1*step(.55, a.z), top), fine = fbm(uv+.2, 90., 3, .5), fac = fbm(uv+id, 40., 3, .5);
  vec3 col = mix(vec3(.15,.14,.13), vec3(.33,.31,.285), id) * (.7 + .5*fine) * (.85 + .3*fac);
  col = mix(col, vec3(.21,.115,.06), smoothstep(.45, .75, fbm(uv, 5., 5, .55))*.5);
  col = mix(col, vec3(.04,.037,.034), smoothstep(.5, .8, fbm(uv+.7, 4., 5, .55))*.55);
  s.albedo = col * mix(.25, 1., smoothstep(.05, .5, ht)); s.mask = 0.;
  s.height = .1 + .8*clamp(ht, 0., 1.) + .05*fac; s.rough = .88 - .1*fine; s.metal = 0.; s.ao = mix(.35, 1., smoothstep(0., .5, ht));
  return s;
}

// terrazzo paving: 600 mm slabs, marble chips in dark cement, worn and stained; 1.2 m per repeat
Surf terrazzo(vec2 uv){
  Surf s;
  vec2 t = uv*2., tf = fract(t); float ed = min(min(tf.x, 1.-tf.x), min(tf.y, 1.-tf.y))*.6, joint = 1. - smoothstep(.0018, .0034, ed), id = hash(mod(floor(t), 2.)+4.2);
  vec3 a = voronoi(uv, 120.), b = voronoi(uv+.37, 210.);
  float ca = step(.34, a.z)*smoothstep(.03, .10, a.y), cb = step(.5, b.z)*smoothstep(.04, .14, b.y);
  float n = fbm(uv, 4., 6, .56), fine = fbm(uv+.3, 50., 3, .5), stain = smoothstep(.52, .78, fbm(uv+.6, 3., 6, .6));
  vec3 cement = vec3(.27,.255,.225)*(.85+.3*fine);
  vec3 chipA = mix(mix(vec3(.33,.31,.27), vec3(.42,.39,.33), hash(vec2(a.z, 3.))), vec3(.15,.18,.16), step(.80, a.z)), chipB = mix(vec3(.34,.31,.26), vec3(.17,.17,.15), step(.8, b.z));
  vec3 col = mix(mix(cement, chipB, cb), chipA, ca) * (.86 + .16*id) * (.75 + .5*n);
  float crack = step(.55, id)*(1. - smoothstep(0., .0016, voronoiEdge(warp(uv, 5., .05), 3.)));
  col = mix(col, col*vec3(.42,.38,.31), stain*.75); col *= 1. - .7*joint - .55*crack;
  s.albedo = col; s.mask = 0.; s.height = .5 - .3*joint - .22*crack + .015*ca + .02*(fine-.5) + .02*(id-.5);
  s.rough = clamp(.30 + .35*n*n + .28*stain + .5*max(joint, crack) - .04*ca, .12, 1.); s.metal = 0.; s.ao = 1. - .5*joint - .4*crack;
  return s;
}

// broken ground seen from the side: packed clay and fill in loose layers, sparse buried stones, roots; 3 m per repeat
Surf earth(vec2 uv){
  Surf s;
  vec2 w = warp(uv, 4., .05);
  float big = fbm(w, 3., 7, .55), mid = fbm(w+.31, 11., 6, .58), fine = fbm(uv+.17, 60., 4, .55);
  float layer = fbm(vec2(uv.x*1., uv.y*7.) + vec2(0., .5*big), 2., 5, .55);
  vec2 q = warp(warp(uv+.13, 9., .03), 40., .006);
  vec3 a = voronoi(q*vec2(1., 1.), 9.), b = voronoi(q+.41, 30.);
  float ra = .14 + .34*fract(a.z*7.), stA = step(.80, a.z) * smoothstep(.10, .16, a.y) * (1. - smoothstep(ra-.03, ra, a.x)), domeA = stA * (1. - .55*smoothstep(ra*.45, ra, a.x)) * (.8 + .3*fbm(uv+a.z, 24., 3, .5));
  float stB = step(.84, b.z) * (1. - smoothstep(.24, .34, b.x)) * (1. - stA), domeB = stB * (1. - b.x*1.6);
  float clod = 1. - voronoi(warp(uv+.6, 20., .02), 22.).x;
  float gouge = smoothstep(.56, .74, fbm(vec2(uv.x*5., uv.y)+.7, 3., 5, .55));
  vec3 soil = mix(vec3(.150,.104,.070), vec3(.300,.222,.155), smoothstep(.3, .7, layer));
  soil = mix(soil, vec3(.17,.155,.135), smoothstep(.55, .75, fbm(vec2(uv.x, uv.y*4.)+.45, 3., 5, .5))*.7);
  soil *= (.55 + .8*mid) * (.8 + .4*fine) * (1. - .3*gouge);
  vec3 stone = mix(vec3(.17,.16,.15), vec3(.33,.31,.28), fract(a.z*13.)) * (.8 + .4*fine);
  vec3 col = mix(soil, stone, stA*.9); col = mix(col, mix(vec3(.15,.14,.13), vec3(.29,.27,.24), fract(b.z*11.)), stB*.85);
  float rim = step(.80, a.z) * smoothstep(ra+.12, ra, a.x) * (1. - stA);
  col *= 1. - .55*rim;
  s.albedo = col; s.mask = 0.;
  s.height = .30 + .34*(big-.5) + .20*(mid-.5) + .10*(clod-.5) + .05*(fine-.5) - .10*gouge - .06*rim + .11*domeA + .045*domeB;
  s.rough = clamp(.94 - .16*stA + .06*(fine-.5), .3, 1.); s.metal = 0.; s.ao = clamp(1. - .5*rim - .5*smoothstep(.55, .3, mid) - .2*gouge, .3, 1.);
  return s;
}

// the steel skin of a shipping container, 5.2 m square: two boxes high (each half runs from a bottom rail to a top
// rail), so rust can gather where water stands and run down from where it starts. worn: 0 = panels, 1 = rails and posts
Surf shipPaint(vec2 uv, float worn){
  Surf s; float y = fract(uv.y * 2.);                                   // 0 bottom, 1 top of the box
  float big = fbm(uv, 3., 5, .5), mid = fbm(uv + .37, 11., 5, .55), fine = fbm(uv + .71, 60., 4, .5), grain = vnoise(uv * 700., 700.);
  float foot = smoothstep(.2, 0., y - .06 * mid), head = smoothstep(.9, 1., y);
  // rust: freckles that come in drifts, flakes along the foot and the head of the box, a stain round each
  float drift = smoothstep(.52, .74, fbm(uv + .13, 6., 5, .55) + .10 * worn + .16 * foot + .07 * head);
  vec3 v = voronoi(warp(uv, 30., .012), 120.); float spot = smoothstep(.34, .2, v.x + .7 * (fine - .5)) * step(.62, v.z) * drift;
  float patchN = fbm(warp(uv + .2, 9., .06), 12., 8, .62), lim = .70 - .07 * worn - .10 * foot - .05 * head, scab = smoothstep(lim, lim + .015, patchN), bloom = smoothstep(lim - .07, lim + .01, patchN) * .8 + .3 * drift * smoothstep(.5, .7, fine);
  // what the rain carried down: long thin runs, strongest under the head of the box
  float run = smoothstep(.56, .8, fbm(vec2(uv.x * 40., uv.y * 1.)+.5, 4., 4, .5)) * smoothstep(.45, .7, fbm(uv * vec2(1., 1.) + .9, 6., 4, .5));
  run *= mix(.35, 1., smoothstep(.1, .95, y));
  float soot = smoothstep(.5, .85, fbm(vec2(uv.x * 24., uv.y)+.17, 3., 4, .55)) * (.4 + .6 * y);
  // scrapes from spreaders, forks and other boxes: bare or primer
  float band = smoothstep(.55, .75, fbm(uv + .55, 5., 3, .5)), sc = smoothstep(.8, .87, fbm(vec2(uv.x * 2., uv.y * 90.) + .3, 4., 3, .5)) * band;
  float rub = smoothstep(.72, .74, fbm(vec2(uv.x * 2., uv.y * 9.) + .8, 9., 7, .6)) * band;
  float bare = max(sc, rub * .9), rust = max(max(spot, scab), bloom * .35);
  vec3 paint = vec3(.84 + .1 * (big - .5) + .07 * (mid - .5) + .03 * (fine - .5)) + vec3(.07) * smoothstep(.5, .9, big);   // chalked by sun and salt
  paint *= 1. - .3 * soot * (1. - bare); paint = mix(paint, vec3(.56, .50, .43) * (.8 + .3 * fine), rub * .8); paint = mix(paint, vec3(.62, .62, .6), sc * .6);
  vec3 rustC = mix(mix(vec3(.15, .055, .022), vec3(.33, .135, .05), fine), vec3(.45, .22, .085), smoothstep(.5, .75, mid));
  float tintK = clamp(1. - max(spot, scab) - bloom * .45 - run * .5 - rub * .8 - sc * .6, 0., 1.);
  vec3 c = mix(paint, mix(rustC * 1.15, vec3(.42, .25, .14), .35), clamp(run * .5 + bloom * .4, 0., .8)); c = mix(c, rustC, max(spot, scab));
  s.albedo = c; s.mask = tintK;
  s.height = .5 + .018 * mid + .05 * (big - .5) + .02 * max(spot, scab) * (fine - .2) - .012 * bare + .004 * grain;
  s.rough = mix(.50 + .12 * mid + .06 * grain - .1 * soot, .9, clamp(rust + run * .4, 0., 1.)); s.rough = mix(s.rough, .42, sc * .7);
  s.metal = sc * .7; s.ao = 1. - .2 * max(spot, scab); return s;
}

Surf decalCell(vec2 uv){
  Surf s; s.metal = 0.; s.ao = 1.;
  vec2 cell = floor(uv*4.); vec2 lp = fract(uv*4.)*2. - 1.;
  float id = cell.x + cell.y*4.;
  float lip = 1. - smoothstep(.85, .98, max(abs(lp.x), abs(lp.y)));
  float n = fbm(uv, 32., 4, .5);
  s.albedo = vec3(0); s.mask = 0.; s.height = .5; s.rough = .5;
  if (id < 4.) {
    float m = splat(lp, id*3.17, .6 + id*.15) * lip;
    float thick = smoothstep(.0, .5, 1. - length(lp)*1.8) ;
    s.albedo = mix(vec3(.16,.005,.004), vec3(.32,.02,.01), n) * (.6 + .4*thick);
    s.mask = m; s.height = .5 + .2*m*thick; s.rough = .5;
  } else if (id < 5.) {
    float r = length(lp*vec2(1., 1.2)); float e = .62 + .18*fbm(lp*.5+.3, 4., 5, .55);
    float m = (1. - smoothstep(e-.03, e, r)) * lip;
    s.albedo = vec3(.12,.004,.003)*(.8+.4*n); s.mask = m; s.height = .5 + .1*m; s.rough = .3;
  } else if (id < 6.) {
    // dragged blood: bristle lines along the pull, wet down the middle, breaking up at the sides and ends
    float x = lp.x + .08*sin(lp.y*2.) + .3*(fbm(vec2(lp.y*.2+.3, .2), 5., 4, .5) - .5);
    float hair = fbm(vec2(lp.x*.5+.5, lp.y*.02+.3), 40., 3, .6), broad = fbm(vec2(lp.x*.5+.5, lp.y*.05+.1), 9., 4, .55);
    float e = abs(x) / (.34 + .3*(fbm(vec2(lp.y*.35, 0.)+.4, 4., 4, .5) - .3)), br = .5*hair + .5*broad;
    float dry = mix(.2, .56, smoothstep(.15, 1., e)) + .3*smoothstep(.35, 1., abs(lp.y));
    float m = smoothstep(dry-.05, dry+.12, br) * (1. - smoothstep(.8, 1.1, e + (hair-.5)*.7)) * smoothstep(1., .7, abs(lp.y) + (broad-.5)*.5) * lip;
    s.albedo = vec3(.2,.01,.005)*(.5+.8*br); s.mask = m; s.height = .5; s.rough = .45;
  } else if (id < 8.) {
    float r = length(lp); bool metal = id > 6.5;
    float hole = 1. - smoothstep(.08, .11, r);
    float ring = (1. - smoothstep(.1, metal ? .2 : .45 + .15*fbm(lp+.5, 6., 4, .5), r));
    float cracks = metal ? 0. : (1. - smoothstep(0., .02, voronoiEdge(lp*.25 + .5, 5.)*5.)) * (1. - smoothstep(.2, .7, r));
    s.albedo = metal ? mix(vec3(.6,.6,.62), vec3(.02), hole) : mix(vec3(.18,.17,.16), vec3(.01), hole);
    s.mask = max(max(hole, ring*.85), cracks*.8) * lip;
    s.height = metal ? .5 - .45*hole + .15*ring*(1.-hole) : .5 - .5*hole - .2*ring - .2*cracks;
    s.rough = metal ? .25 : .95; s.metal = metal ? (1.-hole) : 0.;
  } else if (id < 9.) {
    float r = length(lp); float m = (1. - smoothstep(.2, .95, r + .2*fbm(lp+.2, 5., 5, .55))) * lip;
    s.albedo = vec3(.02,.018,.015); s.mask = m*.95; s.height = .5; s.rough = .95;
  } else if (id < 10.) {
    float r = length(lp*vec2(1., 1.3)); float e = .55 + .3*fbm(lp*.4+.7, 3., 5, .55);
    float m = (1. - smoothstep(e-.15, e, r)) * lip;
    s.albedo = vec3(.015,.014,.013); s.mask = m*.9; s.height = .5; s.rough = .08;
  } else if (id < 11.) {
    // water puddle mask (roughness only)
    float r = length(lp); float e = .5 + .35*fbm(lp*.5+.1, 3., 6, .6);
    float m = (1. - smoothstep(e-.2, e, r)) * lip;
    s.albedo = vec3(.05,.05,.05); s.mask = m; s.height = .5; s.rough = .02;
  } else {
    float m = smoothstep(.45, .8, fbm(uv+id, 6., 6, .6)) * (1. - smoothstep(.5, 1., length(lp))) * lip;
    s.albedo = vec3(.06,.05,.04); s.mask = m*.8; s.height = .5; s.rough = .9;
  }
  return s;
}
`;

const GEN_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform int uMode;
${NOISE_GLSL}
${SURF_GLSL}
// one program per material (MAT is a define): a single shader holding every surface with a
// runtime switch is enormous after unrolling, and D3D shader compilers (ANGLE on Windows,
// Firefox especially) take tens of seconds on it
Surf pick(vec2 uv){
  #if MAT == 0
  return concreteFloor(uv);
  #elif MAT == 1
  return blockWall(uv);
  #elif MAT == 2
  return tiles(uv);
  #elif MAT == 3
  return paintedMetal(uv, 0.);
  #elif MAT == 4
  return rustyMetal(uv);
  #elif MAT == 5
  return diamondPlate(uv);
  #elif MAT == 6
  return woodPlanks(uv);
  #elif MAT == 7
  return ceilingSlab(uv);
  #elif MAT == 8
  return paintedMetal(uv, 24.);
  #elif MAT == 10
  return asphalt(uv);
  #elif MAT == 11
  return sidewalk(uv);
  #elif MAT == 12
  return brick(uv);
  #elif MAT == 13
  return siding(uv);
  #elif MAT == 14
  return shingles(uv);
  #elif MAT == 15
  return lawn(uv);
  #elif MAT == 16
  return gravelRoof(uv);
  #elif MAT == 17
  return plaster(uv);
  #elif MAT == 18
  return vinyl(uv);
  #elif MAT == 19
  return dropTile(uv);
  #elif MAT == 20
  return fabric(uv);
  #elif MAT == 21
  return brushed(uv);
  #elif MAT == 22
  return leather(uv);
  #elif MAT == 23
  return walnut(uv);
  #elif MAT == 24
  return subway(uv);
  #elif MAT == 25
  return lining(uv);
  #elif MAT == 26
  return ballast(uv);
  #elif MAT == 27
  return terrazzo(uv);
  #elif MAT == 28
  return earth(uv);
  #elif MAT == 29
  return shipPaint(uv, 0.);
  #elif MAT == 30
  return shipPaint(uv, 1.);
  #else
  return decalCell(uv);
  #endif
}
void main(){
  if (uMode == 3) {
    gl_FragColor = vec4(fbm(vUv, 4., 6, .55), fbm(vUv+.31, 8., 6, .55), fbm(vUv+.67, 16., 5, .5), vnoise(vUv*64., 64.));
    return;
  }
  Surf s = pick(vUv);
  if (uMode == 0) gl_FragColor = vec4(s.height, 0., 0., 1.);
  else if (uMode == 1) gl_FragColor = vec4(clamp(s.albedo, 0., 1.), s.mask);
  else gl_FragColor = vec4(clamp(s.ao,0.,1.), clamp(s.rough, .02, 1.), clamp(s.metal, 0., 1.), s.mask);
}
`;

const NORMAL_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tHeight;
uniform vec2 uTexel;
uniform float uStrength;
float h(vec2 o){ return texture2D(tHeight, fract(vUv + o*uTexel)).r; }
void main(){
  float tl = h(vec2(-1, 1)), t = h(vec2(0, 1)), tr = h(vec2(1, 1));
  float l = h(vec2(-1, 0)), r = h(vec2(1, 0));
  float bl = h(vec2(-1,-1)), b = h(vec2(0,-1)), br = h(vec2(1,-1));
  float dx = (tr + 2.*r + br) - (tl + 2.*l + bl);
  float dy = (tl + 2.*t + tr) - (bl + 2.*b + br);
  vec3 n = normalize(vec3(-dx*uStrength, -dy*uStrength, 1.));
  gl_FragColor = vec4(n*.5+.5, 1.);
}
`;

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const MAT_IDS = {
  concreteFloor: 0, blockWall: 1, tiles: 2, paintedMetal: 3, rustyMetal: 4,
  diamondPlate: 5, wood: 6, ceiling: 7, corrugated: 8, decals: 9,
  asphalt: 10, sidewalk: 11, brick: 12, siding: 13, shingles: 14, lawn: 15, gravelRoof: 16, plaster: 17,
  vinyl: 18, dropTile: 19, fabric: 20, brushed: 21, leather: 22, walnut: 23,
  subway: 24, lining: 25, ballast: 26, terrazzo: 27, earth: 28, shipSkin: 29, shipFrame: 30,
};

const NORMAL_STRENGTH = { shipSkin: 7, shipFrame: 7, concreteFloor: 7, blockWall: 9, tiles: 10, paintedMetal: 5, rustyMetal: 7, diamondPlate: 14, wood: 8, ceiling: 6, corrugated: 6, decals: 6, asphalt: 6, sidewalk: 6, brick: 9, siding: 22, shingles: 8, lawn: 7, gravelRoof: 8, plaster: 6, vinyl: 4, dropTile: 7, fabric: 3, brushed: 3, leather: 6, walnut: 6, subway: 8, lining: 9, ballast: 11, terrazzo: 5, earth: 9 };

export class TexGen {
  constructor(renderer, size, aniso) {
    this.renderer = renderer;
    this.size = size;
    this.aniso = aniso;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    this.gens = {};
    this.genMat = this._gen(0);
    this.normMat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: NORMAL_FRAG,
      uniforms: { tHeight: { value: null }, uTexel: { value: new THREE.Vector2() }, uStrength: { value: 6 } },
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.genMat);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.cache = {};
  }

  /** the generator program for one material id (compiled on first use, then shared) */
  _gen(id) {
    return this.gens[id] || (this.gens[id] = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: GEN_FRAG, defines: { MAT: id },
      uniforms: { uMode: { value: 0 }, uSeed: { value: 0 } },
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    }));
  }

  _rt(size, opts = {}) {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      type: opts.type || THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      generateMipmaps: opts.mips !== false,
      minFilter: opts.mips !== false ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      depthBuffer: false,
      colorSpace: opts.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
      anisotropy: this.aniso,
    });
    return rt;
  }

  _draw(mat, target) {
    const r = this.renderer;
    const prev = r.getRenderTarget();
    this.quad.material = mat;
    r.setRenderTarget(target);
    r.render(this.scene, this.cam);
    r.setRenderTarget(prev);
  }

  /** Returns { map, normalMap, ormMap } for a material id name. */
  get(name, seed = 1) {
    const key = name + ':' + seed;
    if (this.cache[key]) return this.cache[key];
    const size = name === 'decals' ? Math.min(this.size * 2, 2048) : this.size;
    const gen = this._gen(MAT_IDS[name]), u = gen.uniforms;
    u.uSeed.value = seed;

    const hRT = this._rt(size, { type: THREE.HalfFloatType, mips: false });
    u.uMode.value = 0; this._draw(gen, hRT);
    const albedo = this._rt(size, { srgb: true });
    u.uMode.value = 1; this._draw(gen, albedo);
    const orm = this._rt(size);
    u.uMode.value = 2; this._draw(gen, orm);
    const normal = this._rt(size);
    this.normMat.uniforms.tHeight.value = hRT.texture;
    this.normMat.uniforms.uTexel.value.set(1 / size, 1 / size);
    this.normMat.uniforms.uStrength.value = NORMAL_STRENGTH[name] * (size / 1024);
    this._draw(this.normMat, normal);
    hRT.dispose();

    const out = { map: albedo.texture, normalMap: normal.texture, ormMap: orm.texture, rts: [albedo, orm, normal] };
    this.cache[key] = out;
    return out;
  }

  noise() {
    if (this._noise) return this._noise;
    const rt = this._rt(256);
    this.genMat.uniforms.uMode.value = 3;
    this.genMat.uniforms.uSeed.value = 7;
    this._draw(this.genMat, rt);
    this._noise = rt.texture;
    return rt.texture;
  }
}
