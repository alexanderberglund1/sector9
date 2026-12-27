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
  float chipN = fbm(warp(uv, 6., .04), 5., 7, .6);
  float chips = smoothstep(.63, .65, chipN);
  float rustN = fbm(uv+.5, 5., 7, .62);
  float rust = smoothstep(.5, .72, rustN) * smoothstep(.45, .62, chipN);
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
    float w = .35 + .12*fbm(vec2(lp.y*.3, 0.)+.4, 4., 4, .5);
    float streaks = fbm(vec2(lp.x*3., lp.y*.15)+.2, 12., 4, .5);
    float m = (1. - smoothstep(w-.08, w, abs(lp.x + .1*sin(lp.y*2.)))) * smoothstep(.95, .6, abs(lp.y)) * smoothstep(.3, .6, streaks + .25);
    s.albedo = vec3(.2,.01,.005)*(.6+.6*streaks); s.mask = m; s.height = .5; s.rough = .45;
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
uniform int uMat;
${NOISE_GLSL}
${SURF_GLSL}
Surf pick(vec2 uv){
  if (uMat == 0) return concreteFloor(uv);
  if (uMat == 1) return blockWall(uv);
  if (uMat == 2) return tiles(uv);
  if (uMat == 3) return paintedMetal(uv, 0.);
  if (uMat == 4) return rustyMetal(uv);
  if (uMat == 5) return diamondPlate(uv);
  if (uMat == 6) return woodPlanks(uv);
  if (uMat == 7) return ceilingSlab(uv);
  if (uMat == 8) return paintedMetal(uv, 24.);
  return decalCell(uv);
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
};

const NORMAL_STRENGTH = { concreteFloor: 7, blockWall: 9, tiles: 10, paintedMetal: 5, rustyMetal: 7, diamondPlate: 14, wood: 8, ceiling: 6, corrugated: 6, decals: 6 };

export class TexGen {
  constructor(renderer, size, aniso) {
    this.renderer = renderer;
    this.size = size;
    this.aniso = aniso;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    this.genMat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: GEN_FRAG,
      uniforms: { uMode: { value: 0 }, uMat: { value: 0 }, uSeed: { value: 0 } },
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    });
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
    const u = this.genMat.uniforms;
    u.uMat.value = MAT_IDS[name];
    u.uSeed.value = seed;

    const hRT = this._rt(size, { type: THREE.HalfFloatType, mips: false });
    u.uMode.value = 0; this._draw(this.genMat, hRT);
    const albedo = this._rt(size, { srgb: true });
    u.uMode.value = 1; this._draw(this.genMat, albedo);
    const orm = this._rt(size);
    u.uMode.value = 2; this._draw(this.genMat, orm);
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
