// Interior furnishing kit for the town's enterable buildings: living rooms, kitchens, bedrooms,
// shop floors, the diner, the pharmacy, the police station, the gas station store and the church.
// Every piece is built in its own frame (u = across, v = depth, front faces +v) and placed with a
// yaw: 0 faces +z (south), PI faces -z, PI/2 faces +x, -PI/2 faces -x. Each piece gets one
// collision box; small parts never collide.
import * as THREE from 'three';

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export class InteriorKit {
  constructor(kit) {
    this.kit = kit; this.M = kit.M; this.L = kit.level;
    this.r = rng(4242);
  }

  /** placer for a piece at (x, z) facing yaw: b(u, y, v, w, h, d, mat, o) */
  _at(x, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw), k = this.kit;
    const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    const b = (u, y, v, w, h, d, mat, o = {}) => { const [px, pz] = P(u, v); k.box(px, y, pz, w, h, d, mat, { ...o, rot: o.rx || o.rz ? { x: o.rx || 0, y: yaw + (o.ry || 0), z: o.rz || 0 } : yaw + (o.ry || 0), col: false }); };
    const cy = (u, y, v, r, h, mat, o = {}) => { const [px, pz] = P(u, v); k.cyl(px, y, pz, r, h, mat, { ...o, col: false }); };
    return { b, cy, P };
  }

  /** one axis-aligned collision box covering a w x d footprint at (x, z) turned by yaw */
  _solid(x, z, yaw, w, d, h, kind = 'wood') {
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
    const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
    this.L.addBox(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, h, z + hz), { kind });
  }

  /** one product (or a short facing of them) standing on a shelf at u..u+w, depth v; returns the
   *  width used. Cartons carry a printed label band, cans and bottles come two or three deep. */
  _item(b, cy, u, y, v, maxW, depth = 0.3) {
    const M = this.M, r = this.r, c = M.stock[(r() * M.stock.length) | 0], t = r();
    if (t < 0.36) {           // carton: cereal, detergent, pill boxes
      const w = Math.min(maxW, 0.05 + r() * 0.13), h = 0.1 + r() * 0.2, d = Math.min(depth, 0.06 + r() * 0.12);
      const ry = (r() - 0.5) * 0.25, tip = r() < 0.06;
      b(u + w / 2, y, v, w, h, d, c, { ry, cast: false, rz: tip ? 0.5 : 0 });
      if (!tip) b(u + w / 2, y + h * (0.3 + r() * 0.3), v, w + 0.004, h * 0.22, d + 0.004, r() < 0.7 ? M.stockLabel : M.stock[(r() * M.stock.length) | 0], { ry, cast: false });
      return w;
    }
    if (t < 0.66) {           // cans, two deep: label body, tin rims
      const rr = 0.028 + r() * 0.012, h = 0.08 + r() * 0.06, n = 1 + ((r() * 3) | 0);
      for (let k = 0; k < n; k++) for (const dv of [-rr * 1.1, rr * 1.1]) {
        if (2 * rr * (k + 1) > maxW) break;
        const cu = u + rr + k * 2 * rr, cv = v + dv;
        cy(cu, y, cv, rr, h, c, { seg: 10, cast: false });
        cy(cu, y + h, cv, rr * 0.96, 0.006, M.stockTin, { seg: 10, cast: false });
      }
      return Math.min(maxW, 2 * rr * n);
    }
    if (t < 0.86) {           // bottles: body, shoulder, neck, cap
      const rr = 0.026 + r() * 0.014, h = 0.14 + r() * 0.1, n = 1 + ((r() * 2) | 0), glass = r() < 0.35;
      for (let k = 0; k < n && 2 * rr * (k + 1) <= maxW; k++) {
        const cu = u + rr + k * 2 * rr;
        cy(cu, y, v, rr, h, glass ? M.stockGlass : c, { seg: 10, cast: false });
        if (!glass) cy(cu, y + h * 0.35, v, rr * 1.02, h * 0.35, M.stockLabel, { seg: 10, cast: false });
        cy(cu, y + h, v, rr * 0.55, 0.03, glass ? M.stockGlass : c, { seg: 8, cast: false });
        cy(cu, y + h + 0.03, v, rr * 0.38, 0.03, glass ? M.stockGlass : c, { seg: 8, cast: false });
        cy(cu, y + h + 0.06, v, rr * 0.42, 0.014, M.stock[(r() * M.stock.length) | 0], { seg: 8, cast: false });
      }
      return Math.min(maxW, 2 * rr * n);
    }
    // jars and tubs
    const rr = Math.min(maxW / 2, 0.04 + r() * 0.03), h = 0.06 + r() * 0.06;
    cy(u + rr, y, v, rr, h, r() < 0.5 ? M.stockGlass : c, { seg: 12, cast: false });
    cy(u + rr, y + h, v, rr * 1.02, 0.018, M.stock[(r() * M.stock.length) | 0], { seg: 12, cast: false });
    return 2 * rr;
  }
  /** fill a shelf from u0 to u1 at height y; fill = chance a facing is still stocked */
  _shelfRow(b, cy, u0, u1, y, v, fill, depth) {
    let u = u0;
    while (u < u1 - 0.05) {
      if (this.r() > fill) { u += 0.08 + this.r() * 0.22; continue; }    // looted gaps
      u += this._item(b, cy, u, y, v, u1 - u, depth) + 0.008;
    }
  }

  // ------------------------------------------------------------------ living room
  sofa(x, z, yaw, mat, len = 2.0) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, len, 0.12, 0.86, M.woodDark);                       // plinth
    b(0, 0.12, 0.04, len - 0.3, 0.3, 0.74, mat);                   // seat base
    const n = len > 1.6 ? 3 : 2, cw = (len - 0.34) / n;
    for (let i = 0; i < n; i++) b(-len / 2 + 0.17 + cw * (i + 0.5), 0.42, 0.08, cw - 0.03, 0.12, 0.62, mat, { ry: (this.r() - 0.5) * 0.04 });   // cushions
    b(0, 0.12, -0.33, len - 0.04, 0.68, 0.2, mat);                 // back
    for (let i = 0; i < n; i++) b(-len / 2 + 0.17 + cw * (i + 0.5), 0.5, -0.2, cw - 0.04, 0.36, 0.12, mat, { rx: -0.18 });   // back cushions
    for (const sg of [-1, 1]) b(sg * (len / 2 - 0.09), 0.12, 0, 0.18, 0.48, 0.86, mat);   // arms
    this._solid(x, z, yaw, len, 0.86, 0.8, 'wood');
  }

  armchair(x, z, yaw, mat) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, 0.86, 0.1, 0.84, M.woodDark);
    b(0, 0.1, 0.04, 0.56, 0.34, 0.72, mat); b(0, 0.44, 0.08, 0.54, 0.1, 0.6, mat);
    b(0, 0.1, -0.32, 0.86, 0.76, 0.2, mat);
    for (const sg of [-1, 1]) b(sg * 0.34, 0.1, 0, 0.18, 0.5, 0.84, mat);
    this._solid(x, z, yaw, 0.86, 0.84, 0.86);
  }

  coffeeTable(x, z, yaw, w = 1.1, d = 0.6) {
    const { b, P } = this._at(x, z, yaw), M = this.M;
    b(0, 0.38, 0, w, 0.05, d, M.woodDark);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(u * (w / 2 - 0.06), 0, v * (d / 2 - 0.06), 0.05, 0.38, 0.05, M.woodDark);
    b(0, 0.12, 0, w - 0.14, 0.02, d - 0.14, M.woodDark);
    // clutter: a mug, magazines
    b(-w * 0.2, 0.43, 0.05, 0.24, 0.012, 0.3, M.paper, { ry: 0.3, cast: false });
    const [mx, mz] = P(w * 0.25, -0.08);
    this.kit.cyl(mx, 0.43, mz, 0.04, 0.09, M.enamel, { col: false, seg: 10 });
  }

  tvStand(x, z, yaw, crt = true) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, 1.3, 0.55, 0.45, M.woodDark);
    b(-0.32, 0.08, 0.226, 0.56, 0.38, 0.004, M.laminateDark, { cast: false });   // doors
    b(0.32, 0.08, 0.226, 0.56, 0.38, 0.004, M.laminateDark, { cast: false });
    if (crt) {
      b(0, 0.55, -0.02, 0.62, 0.5, 0.5, M.plasticBlack);
      b(0, 0.6, 0.232, 0.5, 0.38, 0.01, M.screen);
    } else {
      b(0, 0.55, 0, 0.3, 0.03, 0.2, M.plasticBlack); b(0, 0.58, 0, 0.06, 0.12, 0.05, M.plasticBlack);
      b(0, 0.66, 0, 1.0, 0.6, 0.05, M.plasticBlack); b(0, 0.69, 0.026, 0.95, 0.55, 0.004, M.screen);
    }
    this._solid(x, z, yaw, 1.3, 0.5, 1.1);
  }

  rug(x, z, yaw, w, d, mat) {
    const { b } = this._at(x, z, yaw);
    b(0, 0, 0, w, 0.012, d, mat, { cast: false });
  }

  bookshelf(x, z, yaw, w = 0.9, h = 1.9) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, -0.14, w, h, 0.02, M.woodDark);
    for (const sg of [-1, 1]) b(sg * (w / 2 - 0.01), 0, 0, 0.02, h, 0.3, M.woodDark);
    const shelves = 5;
    for (let i = 0; i <= shelves; i++) {
      const y = 0.05 + i * (h - 0.08) / shelves;
      b(0, y, 0, w - 0.04, 0.02, 0.28, M.woodDark);
      if (i === shelves) break;
      let u = -w / 2 + 0.04;
      while (u < w / 2 - 0.08) {
        const bw = 0.025 + this.r() * 0.04, bh = 0.16 + this.r() * 0.12;
        if (this.r() < 0.12) { u += 0.08; continue; }    // a gap: books taken or fallen
        const tilt = this.r() < 0.1 ? 0.25 : 0;
        b(u + bw / 2, y + 0.02, 0.01, bw, bh, 0.17 + this.r() * 0.06, M.stock[(this.r() * M.stock.length) | 0], { rz: tilt, cast: false });
        u += bw + 0.004;
      }
    }
    this._solid(x, z, yaw, w, 0.32, h);
  }

  // ------------------------------------------------------------------ dining and kitchen
  woodChair(x, z, yaw, tipped = false) {
    const { b } = this._at(x, z, yaw), M = this.M;
    if (tipped) {   // on its back on the floor
      b(0, 0.02, 0.1, 0.42, 0.04, 0.42, M.wood); b(0, 0.2, -0.22, 0.42, 0.04, 0.5, M.wood, { rx: Math.PI / 2 });
      for (const u of [-0.18, 0.18]) b(u, 0.02, 0.32, 0.04, 0.42, 0.04, M.wood, { rx: Math.PI / 2 });
      return;
    }
    b(0, 0.44, 0, 0.42, 0.04, 0.42, M.wood);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(u * 0.18, 0, v * 0.18, 0.04, 0.44, 0.04, M.wood);
    for (const u of [-0.18, 0.18]) b(u, 0.48, -0.19, 0.04, 0.46, 0.04, M.wood);
    b(0, 0.82, -0.19, 0.4, 0.1, 0.03, M.wood); b(0, 0.62, -0.19, 0.36, 0.05, 0.02, M.wood);
  }

  diningTable(x, z, yaw, w = 1.6, d = 0.9, chairs = 4, mess = 0) {
    const { b, P } = this._at(x, z, yaw), M = this.M;
    b(0, 0.72, 0, w, 0.04, d, M.wood);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(u * (w / 2 - 0.07), 0, v * (d / 2 - 0.07), 0.06, 0.72, 0.06, M.wood);
    // place settings, a bowl, papers
    for (let i = 0; i < chairs; i++) {
      const side = i % 2 ? 1 : -1, u = (Math.floor(i / 2) - (Math.ceil(chairs / 2) - 1) / 2) * (w / Math.ceil(chairs / 2));
      const [cx, cz] = P(u, side * (d / 2 + 0.25));
      const tip = mess && this.r() < mess;
      this.woodChair(cx + (this.r() - 0.5) * 0.12, cz, yaw + (side > 0 ? Math.PI : 0) + (this.r() - 0.5) * 0.3, tip);
      b(u, 0.76, side * (d / 2 - 0.2), 0.26, 0.012, 0.26, M.enamel, { cast: false });
    }
    this._solid(x, z, yaw, w, d, 0.76);
  }

  /** a run of base cabinets with a counter (length along u), optional sink/stove; uppers above */
  counterRun(x, z, yaw, len, o = {}) {
    const { b, cy } = this._at(x, z, yaw), M = this.M;
    const top = o.top || M.laminate, front = o.front || M.woodDark;
    b(0, 0, 0.02, len, 0.1, 0.52, M.laminateDark);                      // toe kick
    b(0, 0.1, 0, len, 0.76, 0.58, front);
    for (let u = -len / 2 + 0.3; u < len / 2; u += 0.6) b(u, 0.16, 0.292, 0.56, 0.64, 0.01, front, { cast: false });   // doors
    b(0, 0.86, 0.02, len + 0.02, 0.04, 0.64, top);
    if (o.sink != null) { b(o.sink, 0.88, 0.04, 0.6, 0.006, 0.42, M.steel, { cast: false }); cy(o.sink, 0.9, -0.2, 0.012, 0.25, M.chrome, { seg: 8 }); b(o.sink, 1.13, -0.13, 0.03, 0.03, 0.16, M.chrome); }
    if (o.stove != null) {
      b(o.stove, 0.1, 0.01, 0.76, 0.8, 0.62, M.enamel);
      b(o.stove, 0.2, 0.32, 0.6, 0.44, 0.01, M.plasticBlack, { cast: false });
      for (const [du, dv] of [[-0.18, -0.12], [0.18, -0.12], [-0.18, 0.14], [0.18, 0.14]]) cy(o.stove + du, 0.9, dv, 0.09, 0.012, M.plasticBlack, { seg: 12 });
      b(o.stove, 0.9, -0.29, 0.76, 0.16, 0.04, M.enamel);
    }
    if (o.uppers !== false) {
      b(0, 1.45, -0.12, len, 0.7, 0.34, front);
      for (let u = -len / 2 + 0.3; u < len / 2; u += 0.6) b(u, 1.48, 0.052, 0.56, 0.64, 0.01, front, { cast: false });
    }
    this._solid(x, z, yaw, len, 0.62, 0.9);
  }

  fridge(x, z, yaw, open = false) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, 0.76, 1.75, 0.7, M.enamel);
    b(0, 1.15, 0.352, 0.74, 0.008, 0.01, M.laminateDark, { cast: false });
    b(0.3, 0.6, 0.37, 0.03, 0.4, 0.04, M.chrome); b(0.3, 1.25, 0.37, 0.03, 0.3, 0.04, M.chrome);
    if (open) b(-0.6, 0, 0.35, 0.05, 1.12, 0.72, M.enamel, { ry: -1.2 });
    this._solid(x, z, yaw, 0.76, 0.7, 1.75, 'metal');
  }

  // ------------------------------------------------------------------ bedroom
  bed(x, z, yaw, w = 1.5, mat, messy = true) {
    const { b } = this._at(x, z, yaw), M = this.M, L = 2.05;
    b(0, 0, 0, w, 0.32, L, M.woodDark);
    b(0, 0, -L / 2 + 0.03, w + 0.06, 1.0, 0.06, M.woodDark);           // headboard
    b(0, 0.32, 0, w - 0.06, 0.22, L - 0.08, M.mattress);
    for (const u of w > 1.2 ? [-w / 4, w / 4] : [0]) b(u, 0.54, -L / 2 + 0.3, w > 1.2 ? w / 2 - 0.1 : w - 0.2, 0.12, 0.36, M.paper);   // pillows
    b(messy ? 0.08 : 0, 0.54, 0.2, w - 0.02, 0.06, L * 0.62, mat, { ry: messy ? 0.12 : 0 });        // blanket, thrown back
    if (messy) b(-w / 2 - 0.1, 0.0, 0.5, 0.5, 0.05, 0.9, mat, { ry: 0.4, cast: false });           // dragged onto the floor
    this._solid(x, z, yaw, w, L, 0.6);
  }

  dresser(x, z, yaw, w = 1.0) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, w, 0.85, 0.48, M.woodDark);
    for (let i = 0; i < 3; i++) { b(0, 0.06 + i * 0.27, 0.242, w - 0.06, 0.24, 0.01, M.wood, { cast: false }); b(0, 0.17 + i * 0.27, 0.252, 0.14, 0.02, 0.02, M.chrome, { cast: false }); }
    b(0, 0.85, 0, w + 0.02, 0.025, 0.5, M.wood);
    if (this.r() < 0.5) b(0.0, 0.85 - 0.27 * 2 + 0.06, 0.38, w - 0.08, 0.24, 0.3, M.wood);   // a drawer pulled out
    this._solid(x, z, yaw, w, 0.5, 0.88);
  }

  // ------------------------------------------------------------------ shops
  /** double-sided gondola shelving with stock (length along u) */
  gondola(x, z, yaw, len, h = 1.5, stockK = 0.7) {
    const { b, cy } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, len, 0.12, 0.9, M.shelf);
    b(0, 0.12, 0, len, h - 0.12, 0.04, M.shelf);
    for (const sg of [-1, 1]) b(sg * len / 2, 0, 0, 0.04, h, 0.9, M.shelf);
    b(0, h - 0.02, 0, len + 0.06, 0.04, 0.1, M.shelf);
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = 0.14 + i * (h - 0.2) / 3.4;
      b(0, y, sg * 0.24, len, 0.025, 0.42, M.shelf);
      b(0, y - 0.02, sg * 0.452, len, 0.05, 0.006, M.stockLabel, { cast: false });   // price-tag strip
      if (i === 3 && h < 1.6) continue;
      this._shelfRow(b, cy, -len / 2 + 0.05, len / 2 - 0.05, y + 0.025, sg * 0.26, stockK, 0.3);
    }
    // stock knocked onto the floor
    for (let i = 0; i < 6; i++) { const sg = this.r() < 0.5 ? -1 : 1; b((this.r() - 0.5) * len, 0, sg * (0.62 + this.r() * 0.4), 0.06 + this.r() * 0.1, 0.06 + this.r() * 0.04, 0.12 + this.r() * 0.1, M.stock[(this.r() * M.stock.length) | 0], { ry: this.r() * 3, cast: false }); }
    this._solid(x, z, yaw, len, 0.9, h, 'metal');
  }

  /** wall shelving, single-sided */
  wallShelf(x, z, yaw, len, h = 1.9, stockK = 0.6) {
    const { b, cy } = this._at(x, z, yaw), M = this.M;
    b(0, 0, -0.2, len, h, 0.03, M.shelf);
    for (let i = 0; i < 5; i++) {
      const y = 0.1 + i * (h - 0.2) / 4.5;
      b(0, y, 0, len, 0.025, 0.4, M.shelf);
      b(0, y - 0.02, 0.202, len, 0.05, 0.006, M.stockLabel, { cast: false });
      this._shelfRow(b, cy, -len / 2 + 0.05, len / 2 - 0.05, y + 0.025, 0.04, stockK, 0.3);
    }
    for (const sg of [-1, 1]) b(sg * len / 2, 0, -0.01, 0.03, h, 0.42, M.shelf);
    this._solid(x, z, yaw, len, 0.44, h, 'metal');
  }

  /** glass-door drink coolers along a wall (doors along u) */
  coolers(x, z, yaw, n = 3) {
    const { b, cy } = this._at(x, z, yaw), M = this.M, w = 0.76;
    const len = n * w;
    b(0, 0, -0.05, len + 0.06, 2.05, 0.7, M.painted.dark);
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + w * (i + 0.5);
      b(u, 0.1, 0.32, w - 0.06, 1.85, 0.01, M.coolerGlass, { cast: false });
      for (const sg of [-1, 1]) b(u + sg * (w / 2 - 0.04), 0.1, 0.33, 0.03, 1.85, 0.03, M.chrome, { cast: false });   // door stiles
      for (let s = 0; s < 5; s++) {
        const y = 0.2 + s * 0.36;
        b(u, y - 0.015, 0.0, w - 0.08, 0.015, 0.55, M.shelf, { cast: false });
        this._shelfRow(b, cy, u - w / 2 + 0.05, u + w / 2 - 0.05, y, 0.1, 0.5, 0.2);
      }
      b(u + w / 2 - 0.08, 0.8, 0.35, 0.03, 0.5, 0.03, M.chrome, { cast: false });
    }
    b(0, 1.98, 0.31, len, 0.07, 0.02, M.lampOff, { cast: false });   // the town's power is out
    this._solid(x, z, yaw, len + 0.06, 0.75, 2.05, 'metal');
  }

  /** sales counter with a register (length along u); the clerk side is -v */
  counter(x, z, yaw, len, o = {}) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, len, 0.95, 0.6, o.front || M.laminateDark);
    b(0, 0.95, 0.02, len + 0.04, 0.04, 0.66, o.top || M.laminate);
    b(0, 0.06, 0.302, len, 0.12, 0.01, M.plasticBlack, { cast: false });
    if (o.register !== false) {
      const ru = o.registerAt ?? -len / 2 + 0.45;
      b(ru, 0.99, -0.05, 0.4, 0.12, 0.42, M.plasticBlack); b(ru, 1.11, -0.12, 0.38, 0.22, 0.05, M.plasticBlack, { rx: -0.4 });
      b(ru + 0.05, 0.99, 0.2, 0.3, 0.09, 0.14, M.plasticBlack); b(ru, 1.18, -0.12, 0.3, 0.12, 0.005, M.screen, { rx: -0.4, cast: false });
      if (o.drawerOpen) b(ru, 0.86, -0.42, 0.36, 0.08, 0.3, M.plasticBlack);
    }
    this._solid(x, z, yaw, len, 0.6, 1.0);
  }

  // ------------------------------------------------------------------ diner
  booth(x, z, yaw, mat) {
    // two benches facing each other across a table (the pair runs along v): kick panel, a seat
    // cushion with a rolled front edge, and a reclined back in three tufted panels with chrome caps
    const { b, cy } = this._at(x, z, yaw), M = this.M, W = 1.2;
    for (const sg of [-1, 1]) {
      b(0, 0, sg * 0.8, W, 0.34, 0.46, M.laminateDark);
      b(0, 0.34, sg * 0.82, W - 0.02, 0.1, 0.46, mat);
      cy(W / 2 - 0.01, 0.39, sg * 0.59, 0.05, W - 0.02, mat, { rz: Math.PI / 2, ry: yaw, seg: 10, cast: false });
      b(0, 0, sg * 1.08, W, 1.12, 0.08, M.laminateDark);
      for (let k = -1; k <= 1; k++) b(k * W / 3, 0.46, sg * 1.0, W / 3 - 0.02, 0.62, 0.1, mat, { rx: sg * 0.1 });
      b(0, 0.44, sg * 1.02, W, 0.03, 0.1, M.chrome, { cast: false });
      b(0, 1.12, sg * 1.08, W + 0.02, 0.04, 0.12, M.chrome);
    }
    b(0, 0.72, 0, 1.1, 0.035, 0.75, M.laminate); b(0, 0.715, 0, 1.12, 0.03, 0.77, M.chrome, { cast: false });
    cy(0, 0, 0, 0.035, 0.72, M.chrome, { seg: 10 }); cy(0, 0, 0, 0.22, 0.02, M.chrome, { seg: 16, cast: false });
    cy(0.3, 0.755, 0.1, 0.028, 0.15, M.vinylRed, { seg: 10, cast: false }); cy(0.22, 0.755, 0.12, 0.026, 0.14, M.stock[2], { seg: 10, cast: false });   // ketchup, mustard
    cy(-0.25, 0.755, -0.15, 0.12, 0.012, M.enamel, { seg: 16, cast: false });
    this._solid(x, z, yaw, W, 2.24, 1.12);
  }
  stool(x, z, toppled = false) {
    const M = this.M, k = this.kit;
    if (toppled) { k.box(x, 0.18, z, 0.36, 0.08, 0.36, M.vinylRed, { rot: { x: 1.4, y: this.r() * 3, z: 0 }, col: false }); k.box(x + 0.2, 0.04, z, 0.7, 0.06, 0.06, M.chrome, { rot: this.r() * 3, col: false }); return; }
    k.cyl(x, 0, z, 0.2, 0.03, M.chrome, { col: false, seg: 14 });
    k.cyl(x, 0.03, z, 0.035, 0.68, M.chrome, { col: false, seg: 10 });
    k.cyl(x, 0.7, z, 0.19, 0.08, M.vinylRed, { col: false, seg: 16 });
  }

  // ------------------------------------------------------------------ police station
  officeDesk(x, z, yaw, paper = true) {
    this.kit.desk(x, z, yaw);
    const { b } = this._at(x, z, yaw), M = this.M;
    if (paper) for (let i = 0; i < 3; i++) b((this.r() - 0.5) * 0.8, 0.765, (this.r() - 0.5) * 0.3, 0.21, 0.004, 0.3, M.paper, { ry: this.r() * 3, cast: false });
  }

  fileCabinet(x, z, yaw, open = false) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0, 0, 0.46, 1.32, 0.62, M.painted.gray);
    for (let i = 0; i < 4; i++) { b(0, 0.04 + i * 0.32, 0.312, 0.42, 0.29, 0.01, M.painted.gray, { cast: false }); b(0, 0.24 + i * 0.32, 0.322, 0.12, 0.02, 0.02, M.chrome, { cast: false }); }
    if (open) { b(0, 0.68, 0.52, 0.42, 0.28, 0.45, M.painted.gray); for (let i = 0; i < 3; i++) b(0, 0, 0.6 + i * 0.3, 0.24, 0.005, 0.32, M.paper, { ry: this.r() * 3, cast: false }); }
    this._solid(x, z, yaw, 0.46, 0.62, 1.32, 'metal');
  }

  /** cell bars between two points on a wall line (with a barred door gap left open or shut) */
  bars(x0, z0, x1, z1, h = 2.6, doorAt = null, doorOpen = true) {
    const M = this.M, k = this.kit, len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    const yaw = Math.atan2(dx, dz) + Math.PI / 2;
    for (let t = 0.06; t < len; t += 0.14) {
      if (doorAt != null && t > doorAt && t < doorAt + 0.95 && doorOpen) continue;
      k.cyl(x0 + dx * t, 0, z0 + dz * t, 0.014, h, M.bars, { col: false, seg: 8 });
    }
    for (const y of [0.05, 1.05, h - 0.05]) k.box((x0 + x1) / 2, y - 0.03, (z0 + z1) / 2, len, 0.06, 0.05, M.bars, { rot: yaw, col: false });
    if (doorAt != null && doorOpen) {   // the barred door swung open
      const hx = x0 + dx * doorAt, hz = z0 + dz * doorAt, a = Math.atan2(dx, dz) + 1.3;
      for (let t = 0.07; t < 0.9; t += 0.14) k.cyl(hx + Math.sin(a) * t, 0, hz + Math.cos(a) * t, 0.014, h - 0.1, M.bars, { col: false, seg: 8 });
    }
    // collision along the bars, leaving the doorway
    const seg = (a, b2) => { const ax = x0 + dx * a, az = z0 + dz * a, bx = x0 + dx * b2, bz = z0 + dz * b2; this.L.addBox(new THREE.Vector3(Math.min(ax, bx) - 0.05, 0, Math.min(az, bz) - 0.05), new THREE.Vector3(Math.max(ax, bx) + 0.05, h, Math.max(az, bz) + 0.05), { kind: 'metal' }); };
    if (doorAt == null || !doorOpen) seg(0, len); else { seg(0, doorAt); seg(doorAt + 0.95, len); }
  }

  cot(x, z, yaw) {
    const { b } = this._at(x, z, yaw), M = this.M;
    b(0, 0.35, 0, 0.75, 0.06, 1.9, M.painted.gray); b(0, 0.41, 0, 0.7, 0.1, 1.85, M.mattress);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(u * 0.33, 0, v * 0.88, 0.05, 0.35, 0.05, M.painted.gray);
    this._solid(x, z, yaw, 0.75, 1.9, 0.5, 'metal');
  }

  gunRack(x, z, yaw, empty = 0.7) {
    // grey steel rack: back board, butt trough, a padded comb near the top; rifles and shotguns
    // stand muzzle-up, most of them already signed out
    const { b, cy } = this._at(x, z, yaw), M = this.M;
    b(0, 0, -0.12, 1.4, 1.8, 0.04, M.rackSteel);
    b(0, 0, 0.05, 1.4, 0.06, 0.34, M.rackSteel); b(0, 0.06, 0.2, 1.4, 0.16, 0.03, M.rackSteel);
    b(0, 1.24, 0.0, 1.4, 0.05, 0.22, M.rackSteel); b(0, 1.29, 0.0, 1.4, 0.03, 0.2, M.rubber, { cast: false });
    for (const sg of [-1, 1]) b(sg * 0.69, 0, 0, 0.03, 1.8, 0.36, M.rackSteel);
    b(0.58, 1.55, -0.095, 0.1, 0.13, 0.012, M.paper, { cast: false });   // sign-out sheet
    for (let i = 0; i < 6; i++) {
      const u = -0.55 + i * 0.22;
      if (this.r() < empty) { b(u, 1.3, 0.09, 0.02, 0.03, 0.03, M.darkSteel, { cast: false }); continue; }   // empty slot's latch
      const tilt = (this.r() - 0.5) * 0.06, shotgun = this.r() < 0.4, bo = { rz: tilt, cast: false };
      b(u, 0.06, 0.06, 0.045, 0.32, 0.13, shotgun ? M.woodDark : M.plasticBlack, bo);    // stock
      b(u, 0.38, 0.05, 0.05, 0.34, 0.08, M.darkSteel, bo);                                 // receiver
      if (!shotgun) b(u, 0.48, 0.12, 0.035, 0.18, 0.06, M.darkSteel, { rz: tilt, rx: -0.2, cast: false });   // magazine
      b(u, 0.72, 0.05, 0.045, shotgun ? 0.28 : 0.3, 0.06, shotgun ? M.woodDark : M.plasticBlack, bo);     // fore-end
      cy(u, 0.72, 0.05, 0.011, shotgun ? 0.62 : 0.5, M.darkSteel, { seg: 6, cast: false });   // barrel
      if (!shotgun) b(u, 0.72, 0.01, 0.02, 0.04, 0.04, M.darkSteel, bo);                    // sight
    }
    this._solid(x, z, yaw, 1.4, 0.4, 1.8, 'metal');
  }
  pew(x, z, yaw, len = 3.4, broken = false) {
    const { b } = this._at(x, z, yaw), M = this.M;
    const r = broken ? { rz: 0.06 } : {};
    b(0, 0.42, 0, len, 0.05, 0.42, M.woodDark, r);
    b(0, 0.45, -0.22, len, 0.5, 0.05, M.woodDark, { rx: -0.1 });
    b(0, 0.3, 0.3, len, 0.05, 0.2, M.woodDark);   // kneeler shelf
    for (const sg of [-1, 1]) b(sg * (len / 2 - 0.03), 0, -0.02, 0.06, 0.98, 0.52, M.woodDark);
    this._solid(x, z, yaw, len, 0.6, 0.95);
  }
}
