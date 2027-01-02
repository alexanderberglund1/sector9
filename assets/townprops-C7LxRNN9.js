import * as THREE from "three";
import { a as GeoBuilder, n as rng, r as RoundedBoxGeometry } from "./index-B3rVRZfj.js";
// src/world/townprops.js
var V = (x, y, z) => new THREE.Vector3(x, y, z);
var Y = V(0, 1, 0);
var _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
var GEO = {};
var geo = (k, f) => GEO[k] || (GEO[k] = f());
var TownKit = class TownKit {
	constructor(kit) {
		this.kit = kit;
		this.M = kit.M;
		this.level = kit.level;
		this.gb = kit.gb;
		this.r = rng(4242);
	}
	/** nav-only blocker over the cells a thin barrier crosses (zombies route around fences) */
	navLine(a, b, h = 1.5) {
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / .5));
		const seen = /* @__PURE__ */ new Set();
		for (let i = 0; i <= n; i++) {
			const x = Math.floor(a[0] + (b[0] - a[0]) * i / n), z = Math.floor(a[1] + (b[1] - a[1]) * i / n);
			const k = x + "," + z;
			if (seen.has(k)) continue;
			seen.add(k);
			this.level.addBox(V(x, 0, z), V(x + 1, h, z + 1), {
				solid: false,
				nav: true
			});
		}
	}
	/** thin collider along a segment (axis aligned segments only) */
	colLine(a, b, h, t = .06, kind = "wood") {
		const x0 = Math.min(a[0], b[0]) - t, x1 = Math.max(a[0], b[0]) + t, z0 = Math.min(a[1], b[1]) - t, z1 = Math.max(a[1], b[1]) + t;
		this.level.addBox(V(x0, 0, z0), V(x1, h, z1), {
			kind,
			nav: false
		});
	}
	/** bare deciduous tree (late autumn): recursive tapered limbs */
	tree(x, z, o = {}) {
		const M = this.M, r = rng(o.seed ?? Math.floor(x * 131 + z * 71));
		const H = (o.h ?? 4.2) * (.85 + r() * .3), R = (o.r ?? .22) * (.85 + r() * .3);
		const lean = V((r() - .5) * .12, 1, (r() - .5) * .12).normalize();
		const tube = (a, b, ra, rb, seg) => {
			const d = new THREE.Vector3().subVectors(b, a), L = d.length();
			const g = geo("cone" + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, .5, 0));
			_q.setFromUnitVectors(Y, d.normalize());
			_m.compose(a, _q, _s.set((ra + rb) / 2, L, (ra + rb) / 2));
			this.gb.add(g, _m, M.bark, 1.2, { cast: ra > .03 });
		};
		const limb = (p, dir, len, rad, depth) => {
			const end = p.clone().addScaledVector(dir, len);
			tube(p, end, rad, rad * .7, rad > .1 ? 9 : rad > .04 ? 6 : 4);
			if (depth <= 0 || rad < .012) return;
			const kids = depth > 3 ? 2 + (r() < .5 ? 1 : 0) : 2 + (r() < .3 ? 1 : 0);
			const perp = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) < .9 ? Y : V(1, 0, 0)).normalize();
			const twist = r() * Math.PI * 2;
			for (let i = 0; i < kids; i++) {
				const ax = perp.clone().applyAxisAngle(dir, twist + i / kids * Math.PI * 2 + (r() - .5) * .8);
				const nd = dir.clone().applyAxisAngle(ax, .35 + r() * .5);
				nd.y += .18;
				nd.normalize();
				limb(end, nd, len * (.62 + r() * .2), rad * .62, depth - 1);
			}
			if (r() < .5 && depth > 1) limb(end, dir.clone().add(V((r() - .5) * .3, .1, (r() - .5) * .3)).normalize(), len * .75, rad * .7, depth - 1);
		};
		tube(V(x, 0, z), V(x, .35, z), R * 1.5, R, 10);
		const top = V(x, 0, z).addScaledVector(lean, H * .55);
		tube(V(x, .3, z), top, R, R * .78, 10);
		const n = 3 + Math.floor(r() * 2);
		for (let i = 0; i < n; i++) {
			const a = i / n * Math.PI * 2 + r();
			limb(top, V(Math.cos(a) * .55, 1, Math.sin(a) * .55).normalize(), H * .32, R * .62, o.depth ?? 5);
		}
		this.level.addBox(V(x - R * .8, 0, z - R * .8), V(x + R * .8, 3, z + R * .8), { kind: "wood" });
	}
	/** conifer: trunk and layered drooping tiers */
	conifer(x, z, o = {}) {
		const M = this.M, r = rng(o.seed ?? Math.floor(x * 53 + z * 97));
		const H = (o.h ?? 9) * (.8 + r() * .4), R = H * (.24 + r() * .06);
		this.kit.cyl(x, 0, z, .16, H * .3, M.bark, {
			col: o.col !== false,
			kind: "wood",
			seg: 7,
			tile: 1
		});
		const tiers = 6;
		for (let i = 0; i < tiers; i++) {
			const t = i / tiers;
			const y = H * (.12 + t * .78), rr = R * (1 - t * .85) * (.9 + r() * .2), hh = H * (.3 - t * .12);
			const g = geo("tier", () => new THREE.ConeGeometry(1, 1, 11, 1).translate(0, .5, 0));
			_q.setFromEuler(_e.set((r() - .5) * .1, r() * 6.3, (r() - .5) * .1));
			_m.compose(V(x, y - hh * .25, z), _q, _s.set(rr, hh, rr * (.9 + r() * .2)));
			this.gb.add(g, _m, M.needles, 1.6, { cast: true });
		}
	}
	/** an irregular band of conifers between two corners (map edge tree line) */
	treeLine(x0, z0, x1, z1, spacing = 4.2) {
		const r = this.r;
		for (let z = z0; z < z1; z += spacing) for (let x = x0; x < x1; x += spacing) {
			if (r() < .12) continue;
			this.conifer(x + (r() - .5) * spacing * .8, z + (r() - .5) * spacing * .8, {
				h: 8 + r() * 7,
				col: false,
				seed: Math.floor(r() * 1e6)
			});
		}
	}
	hedge(x0, z0, x1, z1, h = 1.2) {
		const M = this.M;
		const g = geo("hedge", () => new THREE.BoxGeometry(1, 1, 1, 3, 2, 3).translate(0, .5, 0));
		const pos = g.attributes.position;
		if (!g.userData.lumpy) {
			for (let i = 0; i < pos.count; i++) {
				const y = pos.getY(i);
				if (y > .9) pos.setY(i, y + Math.sin(pos.getX(i) * 9.1 + pos.getZ(i) * 7.3) * .06);
			}
			g.computeVertexNormals();
			g.userData.lumpy = true;
		}
		_m.compose(V((x0 + x1) / 2, 0, (z0 + z1) / 2), _q.identity(), _s.set(x1 - x0, h, z1 - z0));
		this.gb.add(g, _m, M.needles, 1.6, { cast: true });
		this.level.addBox(V(x0, 0, z0), V(x1, h, z1), { kind: "wood" });
	}
	/** white picket fence along an axis-aligned segment; gaps: [[t0,t1]] metres along it left open */
	picket(a, b, o = {}) {
		const M = this.M, mat = o.mat || M.trim.white, h = o.h ?? 1;
		const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
		const rot = Math.atan2(-uz, ux);
		const gaps = o.gaps || [];
		const open = (t) => gaps.some(([g0, g1]) => t > g0 && t < g1);
		const at = (t) => [a[0] + ux * t, a[1] + uz * t];
		for (let t = 0; t <= L + .001; t += 2.4) {
			if (open(t)) continue;
			const [x, z] = at(Math.min(t, L));
			this.kit.box(x, 0, z, .09, h + .08, .09, mat, {
				rot,
				col: false
			});
		}
		for (let t = .07; t < L; t += .15) {
			if (open(t)) continue;
			const [x, z] = at(t);
			this.kit.box(x, .06, z, .075, h - .06, .022, mat, {
				rot,
				col: false,
				cast: true
			});
			this.kit.box(x, h - .02, z, .05, .04, .022, mat, {
				rot: {
					x: 0,
					y: rot,
					z: Math.PI / 4
				},
				col: false,
				cast: false
			});
		}
		const stretches = [];
		let t0 = 0;
		for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
			if (g0 > t0) stretches.push([t0, g0]);
			t0 = g1;
		}
		if (t0 < L) stretches.push([t0, L]);
		for (const [s0, s1] of stretches) {
			const [cx, cz] = at((s0 + s1) / 2);
			for (const y of [.22, h - .25]) this.kit.box(cx, y, cz, s1 - s0, .07, .035, mat, {
				rot,
				col: false,
				cast: false
			});
			const p0 = at(s0), p1 = at(s1);
			this.colLine(p0, p1, h);
			this.navLine(p0, p1);
		}
	}
	/** 1.8 m board privacy fence */
	privacy(a, b) {
		const M = this.M, h = 1.8;
		const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rot = Math.atan2(-uz, ux);
		const r = this.r;
		for (let t = 0; t < L; t += .145) {
			const x = a[0] + ux * (t + .07), z = a[1] + uz * (t + .07);
			this.kit.box(x, .04, z, .14, 1.76 - (r() < .04 ? .4 : 0), .02, M.plywood, {
				rot: rot + (r() - .5) * .03,
				col: false,
				tile: 1.2
			});
		}
		for (let t = 0; t <= L; t += 2.4) this.kit.box(a[0] + ux * Math.min(t, L), 0, a[1] + uz * Math.min(t, L), .1, 1.85, .1, M.woodDark, {
			rot,
			col: false
		});
		this.colLine(a, b, h);
		this.navLine(a, b, 1.6);
	}
	/** chain-link fence with a top rail; gaps left open */
	chainlink(a, b, o = {}) {
		const M = this.M, h = o.h ?? 2.4;
		const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rot = Math.atan2(-uz, ux);
		for (let t = 0; t <= L + .001; t += 3) {
			const x = a[0] + ux * Math.min(t, L), z = a[1] + uz * Math.min(t, L);
			this.kit.cyl(x, 0, z, .035, h + .05, M.galvanized, {
				col: false,
				seg: 8
			});
			if (o.wire) this.kit.box(x - uz * .2, h, z + ux * .2, .03, .45, .03, M.galvanized, {
				rot: {
					x: 0,
					y: rot,
					z: 0
				},
				col: false,
				cast: false
			});
		}
		const c = [a[0] + ux * L / 2, a[1] + uz * L / 2];
		this.kit.tube(V(a[0], h - .03, a[1]), V(b[0], h - .03, b[1]), .025, M.galvanized, { seg: 6 });
		this.kit.tube(V(a[0], .08, a[1]), V(b[0], .08, b[1]), .015, M.galvanized, { seg: 5 });
		this.kit.box(c[0], .04, c[1], L, h - .06, .004, M.chainlink, {
			rot,
			col: false,
			cast: true,
			tile: M.chainlink.userData.tile,
			uvo: 0
		});
		if (o.wire) for (let i = 0; i < 3; i++) this.kit.tube(V(a[0] - uz * (.08 + i * .07), h + .12 + i * .12, a[1] + ux * (.08 + i * .07)), V(b[0] - uz * (.08 + i * .07), h + .12 + i * .12, b[1] + ux * (.08 + i * .07)), .006, M.galvanized, {
			seg: 3,
			cast: false
		});
		this.colLine(a, b, h, .05, "metal");
		this.navLine(a, b);
	}
	/** wooden utility pole with a crossarm; returns the wire attachment points */
	utilityPole(x, z, yaw = 0, o = {}) {
		const M = this.M;
		this.kit.cyl(x, 0, z, .15, 8.6, M.utilityWood, {
			seg: 10,
			kind: "wood",
			tile: 1.2
		});
		const c = Math.cos(yaw), s = Math.sin(yaw);
		this.kit.box(x, 7.85, z, 2.2, .11, .11, M.utilityWood, {
			rot: yaw,
			col: false
		});
		const pts = [];
		for (const k of [
			-.95,
			-.35,
			.95
		]) {
			const px = x + c * k, pz = z - s * k;
			this.kit.cyl(px, 7.96, pz, .035, .14, M.plasticWhite, {
				col: false,
				seg: 8,
				cast: false
			});
			pts.push(V(px, 8.1, pz));
		}
		if (o.transformer) {
			this.kit.cyl(x + s * .3, 6, z + c * .3, .28, .95, M.galvanized, {
				col: false,
				seg: 14
			});
			this.kit.cyl(x + s * .3, 6.949999999999999, z + c * .3, .3, .06, M.galvanized, {
				col: false,
				seg: 14
			});
		}
		pts.push(V(x, 6.6, z));
		return pts;
	}
	/** sagging wires between attachment point sets */
	wires(A, B) {
		const M = this.M;
		for (let i = 0; i < Math.min(A.length, B.length); i++) {
			const a = A[i], b = B[i], sag = a.distanceTo(b) * .03 + (i === 3 ? .25 : 0);
			let prev = a;
			for (let k = 1; k <= 8; k++) {
				const t = k / 8, p = a.clone().lerp(b, t);
				p.y -= sag * 4 * t * (1 - t);
				this.kit.tube(prev, p, i === 3 ? .012 : .008, M.darkSteel, {
					seg: 3,
					cast: false
				});
				prev = p;
			}
		}
	}
	/** a row of poles with wires along a line */
	poleRun(pts, yaw, o = {}) {
		let prev = null;
		pts.forEach(([x, z], i) => {
			const w = this.utilityPole(x, z, yaw, { transformer: o.transformers?.includes(i) });
			if (prev) this.wires(prev, w);
			prev = w;
		});
	}
	mailbox(x, z, yaw, mat) {
		const M = this.M;
		this.kit.box(x, 0, z, .09, 1.05, .09, M.woodDark, { col: false });
		const c = Math.cos(yaw), s = Math.sin(yaw);
		this.kit.box(x, 1.02, z, .5, .2, .22, mat || M.painted.gray, {
			rot: yaw,
			col: false
		});
		const g = geo("mbTop", () => new THREE.CylinderGeometry(.11, .11, .5, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2));
		_q.setFromEuler(_e.set(0, yaw, 0));
		_m.compose(V(x, 1.22, z), _q, _s.set(1, 1, 1));
		this.gb.add(g, _m, mat || M.painted.gray, 1, { cast: true });
		this.kit.box(x + s * .12, 1.12, z + c * .12, .03, .16, .02, M.painted.red, {
			rot: yaw,
			col: false,
			cast: false
		});
		this.level.addBox(V(x - .15, 0, z - .15), V(x + .15, 1.3, z + .15), {
			kind: "metal",
			nav: false
		});
	}
	hydrant(x, z) {
		const M = this.M, m = M.painted.red;
		this.kit.cyl(x, 0, z, .15, .08, m, {
			col: false,
			seg: 12
		});
		this.kit.cyl(x, .08, z, .12, .55, m, {
			seg: 12,
			kind: "metal"
		});
		this.kit.cyl(x, .63, z, .135, .06, m, {
			col: false,
			seg: 12
		});
		this.kit.cyl(x, .69, z, .09, .1, M.painted.yellow, {
			col: false,
			seg: 12
		});
		for (const [dx, dz] of [
			[.16, 0],
			[-.16, 0],
			[0, .16]
		]) this.kit.cyl(x + dx * .6, .38, z + dz * .6, .05, .12, m, {
			col: false,
			seg: 8,
			rx: dz ? Math.PI / 2 : 0,
			rz: dx ? Math.PI / 2 : 0
		});
	}
	bin(x, z, yaw, mat, tipped = false) {
		const M = this.M;
		if (tipped) {
			this.kit.box(x, 0, z, 1, .6, .6, mat, {
				rot: yaw,
				col: false
			});
			this.level.addBox(V(x - .5, 0, z - .5), V(x + .5, .6, z + .5), {
				kind: "metal",
				nav: false
			});
			return;
		}
		this.kit.box(x, .05, z, .6, .98, .72, mat, {
			rot: yaw,
			kind: "metal"
		});
		this.kit.box(x, 1.03, z, .64, .05, .78, mat, {
			rot: yaw,
			col: false
		});
		const c = Math.cos(yaw), s = Math.sin(yaw);
		for (const k of [-.24, .24]) this.kit.cyl(x + c * k - s * .3, .09, z - s * k - c * .3, .09, .05, M.rubber, {
			col: false,
			rx: Math.PI / 2,
			ry: yaw,
			seg: 10
		});
	}
	/** body profile (length along x, height y) for the extruded shell */
	static _profile(kind) {
		return {
			sedan: [
				[-2.35, .3],
				[-2.38, .6],
				[-2.22, .9],
				[-1.2, .96],
				[-.72, 1.36],
				[.42, 1.38],
				[1.02, .98],
				[2.25, .84],
				[2.38, .58],
				[2.34, .3]
			],
			wagon: [
				[-2.4, .3],
				[-2.42, .62],
				[-2.34, 1.32],
				[-2.1, 1.42],
				[.42, 1.42],
				[1.02, .98],
				[2.25, .84],
				[2.38, .58],
				[2.34, .3]
			],
			pickup: [
				[-2.7, .42],
				[-2.72, 1.05],
				[-.62, 1.05],
				[-.6, 1.62],
				[.62, 1.64],
				[1.08, 1.12],
				[2.4, 1],
				[2.52, .68],
				[2.48, .42]
			]
		}[kind];
	}
	car(x, z, yaw, o = {}) {
		const M = this.M, kind = o.kind || "sedan";
		rng(o.seed ?? Math.floor(x * 37 + z * 59));
		const paint = o.paint || M.painted.gray, W = kind === "pickup" ? 1.9 : 1.78;
		const body = geo("car_" + kind, () => {
			const sh = new THREE.Shape(TownKit._profile(kind).map(([a, b]) => new THREE.Vector2(a, b)));
			const g = new THREE.ExtrudeGeometry(sh, {
				depth: W - .12,
				bevelEnabled: true,
				bevelThickness: .06,
				bevelSize: .06,
				bevelSegments: 2,
				curveSegments: 1
			});
			g.translate(0, 0, -(W - .12) / 2);
			return g;
		});
		const sink = o.flat ? .06 : 0;
		const base = new THREE.Matrix4().compose(V(x, -sink, z), _q.setFromEuler(_e.set(o.roll || 0, yaw, 0)), _s.set(1, 1, 1));
		const put = (g, mat, lm, cast = true) => {
			_l.multiplyMatrices(base, lm);
			this.gb.add(g, _l, mat, 1.5, { cast });
		};
		const lbox = (cx, cy, cz, sx, sy, sz, mat, rx = 0, ry = 0, rz = 0, cast = true) => {
			put(geo("cbox", () => new THREE.BoxGeometry(1, 1, 1)), mat, new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)), cast);
		};
		put(body, paint, new THREE.Matrix4());
		const P = TownKit._profile(kind);
		const gh = kind === "sedan" ? [
			P[3],
			P[4],
			P[5],
			P[6]
		] : kind === "wagon" ? [
			[-2.3, .98],
			P[3],
			P[4],
			P[5]
		] : [
			[-.58, 1.08],
			P[3],
			P[4],
			P[5]
		];
		const glass = o.broken ? M.winBack.dark : M.carGlass;
		const half = W / 2 + .005;
		const inset = (pts, k) => {
			const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
			return pts.map(([a, b]) => [cx + (a - cx) * k, cy + (b - cy) * k]);
		};
		const sidePts = inset(gh, .9);
		for (const sz of [-1, 1]) {
			put(geo("cglass_" + kind + sz, () => {
				const sh = new THREE.Shape(sidePts.map(([a, b]) => new THREE.Vector2(a, b)));
				const sg = new THREE.ShapeGeometry(sh);
				sg.translate(0, 0, sz * half);
				if (sz < 0) {
					const ix = sg.index.array;
					for (let i = 0; i < ix.length; i += 3) {
						const t = ix[i];
						ix[i] = ix[i + 2];
						ix[i + 2] = t;
					}
					sg.computeVertexNormals();
				}
				return sg;
			}), glass, new THREE.Matrix4(), false);
			const bx = (gh[0][0] + gh[3][0]) / 2 + .1;
			lbox(bx, (gh[0][1] + gh[2][1]) / 2, sz * (half + .002), .07, (gh[2][1] - gh[0][1]) * .85, .005, M.plasticBlack, 0, 0, 0, false);
			for (const dx of [
				bx - 1,
				bx,
				bx + 1.05
			]) lbox(dx, .62, sz * (half - .004), .012, .6, .02, M.plasticBlack, 0, 0, 0, false);
			lbox(gh[3][0] - .12, gh[0][1] + .02, sz * (half + .12), .14, .1, .16, M.plasticBlack);
			for (const wx of kind === "pickup" ? [-1.75, 1.55] : [-1.45, 1.42]) {
				const wr = kind === "pickup" ? .4 : .34, wy = wr - (o.flat && wx > 0 && sz > 0 ? .08 : 0);
				put(geo("arch", () => new THREE.CylinderGeometry(1, 1, .02, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)), M.plasticBlack, new THREE.Matrix4().compose(V(wx, wr, sz * (half + .004)), new THREE.Quaternion(), V(wr + .06, wr + .06, 1)), false);
				put(geo("tire", () => new THREE.CylinderGeometry(1, 1, 1, 18).rotateX(Math.PI / 2)), M.rubber, new THREE.Matrix4().compose(V(wx, wy, sz * (half - .14)), new THREE.Quaternion(), V(wr, wr, .24)));
				put(geo("rim", () => new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2)), M.galvanized, new THREE.Matrix4().compose(V(wx, wy, sz * (half - .015)), new THREE.Quaternion(), V(wr * .6, wr * .6, .02)), false);
			}
		}
		const slope = (p0, p1, k = .92) => {
			const a = V(p0[0], p0[1], 0), b = V(p1[0], p1[1], 0), mid = a.clone().add(b).multiplyScalar(.5), d = new THREE.Vector3().subVectors(b, a);
			const n = V(-d.y, d.x, 0).normalize();
			if (n.y < 0) n.negate();
			const c = mid.addScaledVector(n, .065);
			const ang = Math.atan2(d.y, d.x);
			lbox(c.x, c.y, 0, d.length() * k, .005, W - .3, glass, 0, 0, ang, false);
		};
		if (kind === "sedan") {
			slope(P[5], P[6]);
			slope(P[3], P[4]);
		} else if (kind === "wagon") {
			slope(P[4], P[5]);
			lbox(-2.4, 1.1, 0, .005, .5, W - .35, glass, 0, 0, 0, false);
		} else {
			slope(P[4], P[5]);
			lbox(-.66, 1.33, 0, .005, .4, W - .4, glass, 0, 0, 0, false);
		}
		const fx = P[P.length - 2][0] + .04, rx = P[1][0] - .04;
		lbox(fx + .02, .42, 0, .12, .18, W + .04, M.plasticBlack);
		lbox(rx - .02, .42, 0, .12, .18, W + .04, M.plasticBlack);
		lbox(fx, .66, 0, .04, .16, W * .45, M.darkSteel, 0, 0, 0, false);
		for (const sz of [-1, 1]) {
			lbox(fx - .01, .68, sz * (W / 2 - .22), .05, .12, .3, o.lit ? M.lampWhite : M.plasticWhite, 0, 0, 0, false);
			lbox(rx + .01, .74, sz * (W / 2 - .2), .05, .14, .28, M.lampOff, 0, 0, 0, false);
			lbox(rx + .012, .74, sz * (W / 2 - .2), .03, .1, .24, M.painted.red, 0, 0, 0, false);
		}
		lbox(rx - .005, .55, 0, .02, .12, .34, M.paper, 0, 0, 0, false);
		if (kind === "pickup") lbox(-1.66, 1.06, 0, 2, .02, W - .1, M.plasticBlack, 0, 0, 0, false);
		if (o.police) {
			lbox(0, 1.44, 0, .3, .1, 1.3, M.plasticBlack);
			for (const sz of [-1, 1]) lbox(0, 1.5, sz * .36, .26, .09, .5, sz < 0 ? M.lampRed : M.lampCold, 0, 0, 0, false);
			for (const sz of [-1, 1]) lbox(.2, .7, sz * (half + .003), 2, .42, .004, M.plasticBlack, 0, 0, 0, false);
		}
		if (o.doorOpen) {
			const bx = (gh[0][0] + gh[3][0]) / 2 + .1, sz = o.doorOpen;
			lbox(bx + .55 - Math.cos(1) * .5, .75, sz * (half + Math.sin(1) * .5), 1.05, .85, .06, paint, 0, sz * 1, 0);
		}
		const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), L = P[P.length - 2][0] - P[1][0];
		const hx = (L * c + W * s) / 2 - .1, hz = (L * s + W * c) / 2 - .1;
		this.level.addBox(V(x - hx, 0, z - hz), V(x + hx, kind === "pickup" ? 1.6 : 1.35, z + hz), { kind: "metal" });
	}
	/** gas station canopy over pump islands. (x0,z0)-(x1,z1) canopy footprint */
	gasCanopy(x0, z0, x1, z1, sign, signMat) {
		const M = this.M, H = 4.7, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
		this.kit.box(cx, H, cz, x1 - x0, .32, z1 - z0, M.plasticWhite, { col: false });
		for (const [fx, fz, w, d] of [
			[
				cx,
				z0,
				x1 - x0 + .1,
				.06
			],
			[
				cx,
				z1,
				x1 - x0 + .1,
				.06
			],
			[
				x0,
				cz,
				.06,
				z1 - z0
			],
			[
				x1,
				cz,
				.06,
				z1 - z0
			]
		]) {
			this.kit.box(fx, 5.0200000000000005, fz, w, .62, d, signMat || M.painted.red, { col: false });
			this.kit.box(fx, 5.1000000000000005, fz, w + .012, .05, d + .012, M.plasticWhite, {
				col: false,
				cast: false
			});
		}
		if (sign) {
			this.kit.sign(cx, 5.36, z1 + .04, 0, sign, {
				bg: "#b5231b",
				fg: "#f6f2e6",
				w: 640,
				h: 128,
				size: 92,
				pw: 3.2,
				ph: .55
			});
			this.kit.sign(cx, 5.36, z0 - .04, Math.PI, sign, {
				bg: "#b5231b",
				fg: "#f6f2e6",
				w: 640,
				h: 128,
				size: 92,
				pw: 3.2,
				ph: .55
			});
		}
		for (let x = x0 + 2; x < x1 - 1; x += 3) for (let z = z0 + 2; z < z1 - 1; z += 3) this.kit.box(x, 4.688000000000001, z, .9, .02, .9, M.lampOff, {
			col: false,
			cast: false
		});
		const islands = [];
		for (let x = x0 + 3.5; x < x1 - 2; x += 6) islands.push(x);
		for (const ix of islands) {
			this.kit.box(ix, 0, cz, 1.3, .18, z1 - z0 - 3, M.sidewalk, { tile: 1.5 });
			this.level.addBox(V(ix - .65, 0, z0 + 1.5), V(ix + .65, .18, z1 - 1.5), {
				kind: "concrete",
				ground: true
			});
			this.kit.box(ix, .18, cz, .45, 4.5200000000000005, .45, M.plasticWhite, { kind: "metal" });
			for (const k of [-1, 1]) {
				const pz = cz + k * (z1 - z0) * .22;
				this.kit.box(ix, .18, pz, .62, 1.75, 1.1, M.plasticWhite, { kind: "metal" });
				this.kit.box(ix, 1.93, pz, .66, .2, 1.14, signMat || M.painted.red, { col: false });
				for (const sx of [-1, 1]) {
					this.kit.box(ix + sx * .315, 1.15, pz, .01, .3, .45, M.screen, {
						col: false,
						cast: false
					});
					this.kit.box(ix + sx * .33, .7, pz + .3, .06, .3, .1, M.plasticBlack, {
						col: false,
						cast: false
					});
					this.kit.tube(V(ix + sx * .33, .8, pz + .3), V(ix + sx * .45, .25, pz + .55), .018, M.rubber, {
						seg: 5,
						cast: false
					});
				}
			}
			for (const k of [-1, 1]) this.kit.cyl(ix, .18, cz + k * ((z1 - z0) / 2 - 1.8), .1, .95, M.painted.yellow, { seg: 10 });
		}
	}
	/** tall price sign on a pole */
	priceSign(x, z, rot, name) {
		const M = this.M;
		this.kit.box(x, 0, z, .3, 6.2, .3, M.galvanized);
		this.kit.box(x, 6.2, z, 2.6, 1, .36, M.painted.red, {
			rot,
			col: false
		});
		this.kit.box(x, 4.6, z, 2.4, 1.5, .3, M.plasticWhite, {
			rot,
			col: false
		});
		const c = Math.cos(rot), s = Math.sin(rot);
		for (const k of [1, -1]) {
			const ox = s * .19 * k, oz = c * .19 * k, rr = rot + (k < 0 ? Math.PI : 0);
			this.kit.sign(x + ox, 6.7, z + oz, rr, name, {
				bg: "#b5231b",
				fg: "#f6f2e6",
				w: 512,
				h: 196,
				size: 110,
				pw: 2.4,
				ph: .9
			});
			this.kit.sign(x + ox * .85, 5.35, z + oz * .85, rr, "REGULAR  3.49\nPREMIUM  3.89\nDIESEL  4.19", {
				bg: "#efece2",
				fg: "#1a1a1a",
				w: 512,
				h: 320,
				size: 64,
				pw: 2.2,
				ph: 1.35
			});
		}
	}
	/** church steeple on a solid tower block: belfry louvres, clock, spire and cross */
	steeple(x0, z0, x1, z1, h, spire, roofMat) {
		const M = this.M, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0;
		for (const [fx, fz] of [
			[0, -1],
			[0, 1],
			[-1, 0],
			[1, 0]
		]) {
			const px = cx + fx * (w / 2 + .01), pz = cz + fz * (w / 2 + .01), rot = fx ? Math.PI / 2 : 0;
			this.kit.box(px, h - 3.2, pz, fx ? .04 : 1.4, 2, fz ? .04 : 1.4, M.winBack.dark, { col: false });
			for (let i = 0; i < 7; i++) this.kit.box(px + fx * .04, h - 3.1 + i * .27, pz + fz * .04, fx ? .03 : 1.3, .05, fz ? .03 : 1.3, M.trim.dark, {
				rot: {
					x: fz ? -.5 * fz : 0,
					y: 0,
					z: fx ? .5 * fx : 0
				},
				col: false,
				cast: false
			});
			this.kit.box(px + fx * .05, h - 1.05, pz + fz * .05, fx ? .12 : 1.7, .16, fz ? .12 : 1.7, M.foundation, { col: false });
			const g = geo("clock", () => new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2));
			_q.setFromEuler(_e.set(0, rot, 0));
			_m.compose(V(px + fx * .03, h - 5.3, pz + fz * .03), _q, _s.set(.8, .8, .06));
			this.gb.add(g, _m, M.plasticWhite, 1, { cast: false });
			this.kit.box(px + fx * .08, h - 5.3, pz + fz * .08, fx ? .02 : .05, .55, fz ? .02 : .05, M.plasticBlack, {
				col: false,
				cast: false
			});
			this.kit.box(px + fx * .08, h - 5.32, pz + fz * .08, fx ? .02 : .4, .04, fz ? .02 : .4, M.plasticBlack, {
				rot: {
					x: 0,
					y: 0,
					z: .6
				},
				col: false,
				cast: false
			});
		}
		this.kit.box(cx, h, cz, w + .5, .3, w + .5, M.foundation, { col: false });
		const top = V(cx, h + .3 + spire, cz), e = w / 2 + .05, y0 = h + .3;
		const C = [
			V(cx - e, y0, cz - e),
			V(cx + e, y0, cz - e),
			V(cx + e, y0, cz + e),
			V(cx - e, y0, cz + e)
		];
		for (let i = 0; i < 4; i++) {
			const a = C[i], b = C[(i + 1) % 4];
			const pts = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(top, a)).y < 0 ? [
				b,
				a,
				top
			] : [
				a,
				b,
				top
			];
			const g = new THREE.BufferGeometry().setFromPoints(pts);
			g.computeVertexNormals();
			_m.identity();
			this.gb.add(g, _m, roofMat, 2, { cast: true });
		}
		this.kit.box(cx, top.y - .1, cz, .08, 1.5, .08, M.steel, { col: false });
		this.kit.box(cx, top.y + .9, cz, .6, .08, .08, M.steel, { col: false });
	}
	/** sandbag wall along a segment, layers high (0.15 m each) */
	sandbags(a, b, layers = 5) {
		const M = this.M;
		const bag = geo("bag", () => new RoundedBoxGeometry(.58, .16, .34, 2, .06));
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .6)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
		for (let l = 0; l < layers; l++) for (let i = 0; i < n + (l % 2 ? 0 : 0); i++) {
			const t = (i + .5 + l % 2 * .5) / n;
			if (t > 1) continue;
			for (const off of layers > 4 && l < 2 ? [-.18, .18] : [0]) {
				const px = a[0] + (b[0] - a[0]) * t - Math.sin(yaw) * off, pz = a[1] + (b[1] - a[1]) * t - Math.cos(yaw) * off;
				_q.setFromEuler(_e.set(0, yaw + Math.sin(i * 7.1 + l * 3.3) * .07, Math.sin(i * 3.7 + l) * .03));
				_m.compose(V(px, .08 + l * .15, pz), _q, _s.set(1, 1, 1));
				this.gb.add(bag, _m, M.sandbag, .8, { cast: true });
			}
		}
		const hgt = .15 * layers;
		const lo = [Math.min(a[0], b[0]) - .25, Math.min(a[1], b[1]) - .25], hi = [Math.max(a[0], b[0]) + .25, Math.max(a[1], b[1]) + .25];
		this.level.addBox(V(lo[0], 0, lo[1]), V(hi[0], hgt, hi[1]), {
			kind: "concrete",
			nav: false
		});
		if (hgt > .45) this.navLine(a, b);
	}
	/** concertina wire coils along a segment */
	razorWire(a, b) {
		const M = this.M;
		const ring = geo("coil", () => new THREE.TorusGeometry(.42, .005, 3, 14));
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
		for (let t = 0; t < L; t += .22) {
			const k = t / L;
			_q.setFromEuler(_e.set(0, yaw + Math.PI / 2, .35 * Math.sin(t * 3)));
			_m.compose(V(a[0] + (b[0] - a[0]) * k, .42, a[1] + (b[1] - a[1]) * k), _q, _s.set(1, 1, 1));
			this.gb.add(ring, _m, M.galvanized, 1, { cast: false });
		}
		this.colLine(a, b, .85, .35, "metal");
		this.navLine(a, b, 1);
	}
	/** concrete jersey barrier, 3 m */
	jersey(x, z, yaw) {
		const M = this.M;
		const g = geo("jersey", () => {
			const sh = new THREE.Shape([
				[-.3, 0],
				[.3, 0],
				[.28, .08],
				[.12, .32],
				[.08, .81],
				[-.08, .81],
				[-.12, .32],
				[-.28, .08]
			].map(([a, b]) => new THREE.Vector2(a, b)));
			return new THREE.ExtrudeGeometry(sh, {
				depth: 3,
				bevelEnabled: false
			}).translate(0, 0, -1.5).rotateY(Math.PI / 2);
		});
		_q.setFromEuler(_e.set(0, yaw, 0));
		_m.compose(V(x, 0, z), _q, _s.set(1, 1, 1));
		this.gb.add(g, _m, M.sidewalk, 1.5, { cast: true });
		const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (3 * c + .6 * s) / 2, hz = (3 * s + .6 * c) / 2;
		this.level.addBox(V(x - hx, 0, z - hz), V(x + hx, .81, z + hz), { kind: "concrete" });
	}
	/** trailer light tower: four heads on a mast; returns the light position and aim */
	/** build fn's geometry as its own group (not merged into the town chunks) so a script can change it later */
	detached(scene, fn) {
		const k = this.kit, saved = k.gb;
		k.gb = new GeoBuilder(1e3);
		let out;
		try {
			out = fn();
		} finally {
			const g = new THREE.Group();
			k.gb.build(g);
			k.gb = saved;
			scene.add(g);
			out = {
				...out || {},
				group: g
			};
		}
		return out;
	}
	/**
	* fuel tanker: a cab-over tractor and a single-barrel trailer, length along local +x from the
	* cab (front) to the rear valves. Returns the barrel centre and the valve points (world).
	*/
	tanker(x, z, yaw, o = {}) {
		const M = this.M, k = this.kit, c = Math.cos(yaw), s = Math.sin(yaw);
		const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
		const bx = (u, y, v, w, h, d, mat, ro = {}) => {
			const [px, pz] = P(u, v);
			k.box(px, y, pz, w, h, d, mat, {
				rot: ro.rx || ro.rz ? {
					x: ro.rx || 0,
					y: yaw,
					z: ro.rz || 0
				} : yaw,
				col: false,
				cast: ro.cast
			});
		};
		const bar = (u, y, v, r, len, mat) => {
			const [px, pz] = P(u, v);
			k.cyl(px, y, pz, r, len, mat, {
				rz: Math.PI / 2,
				ry: yaw,
				col: false,
				seg: 24
			});
		};
		const paint = o.paint || M.painted.white, cabPaint = o.cab || M.painted.red;
		const wheel = (u, sv) => {
			const [px, pz] = P(u, sv > 0 ? .95 : -1.29);
			k.cyl(px, .5, pz, .5, .34, M.rubber, {
				rz: Math.PI / 2,
				ry: yaw + Math.PI / 2,
				col: false,
				seg: 18
			});
			const [hx, hz] = P(u, sv > 0 ? 1.29 : -1.3);
			k.cyl(hx, .5, hz, .24, .01, M.galvanized, {
				rz: Math.PI / 2,
				ry: yaw + Math.PI / 2,
				col: false,
				seg: 14,
				cast: false
			});
		};
		const R = 1.08, y0 = 1.35;
		bar(9, y0, 0, R, 8.6, paint);
		for (const [u, dir] of [[.4, -1], [9, 1]]) {
			const [px, pz] = P(u + dir * .06, 0);
			k.cyl(px, y0, pz, R * .92, .12, paint, {
				rz: Math.PI / 2,
				ry: yaw,
				col: false,
				seg: 24
			});
		}
		for (const u of [
			2,
			4.4,
			6.8
		]) bar(u + .06, y0, 0, 1.11, .12, M.steel);
		bx(4.7, 2.41, 0, 7.6, .06, .5, M.galvanized);
		for (const u of [
			2.2,
			4.7,
			7.2
		]) bx(u, 2.47, 0, .6, .14, .6, M.steel);
		for (const sv of [-1, 1]) {
			bx(4.7, .62, sv * .55, 8.6, .28, .18, M.darkSteel);
			bx(8.4, .95, sv * 1.1, .32, .32, .01, M.painted.orange, { cast: false });
			bx(1.6, .95, sv * 1.1, .32, .32, .01, M.painted.orange, { cast: false });
			bx(4.7, 1.2, sv * 1.095, 4, .22, .01, M.painted.red, { cast: false });
			for (const u of [7.6, 8.6]) wheel(u, sv);
		}
		bx(5, .9, 0, 1.2, .5, 2.3, M.darkSteel);
		bx(9.25, .55, 0, .5, .45, 2.1, M.darkSteel);
		for (const sv of [-.55, .55]) {
			bar(9.55, .78, sv, .08, .3, M.painted.yellow);
			bx(9.6, .7, sv, .08, .22, .22, M.painted.red);
		}
		bx(9.5, .25, 0, .18, .18, 2.4, M.hazard);
		bx(-1.9, .7, 0, 3.2, .3, 1.9, M.darkSteel);
		bx(-1, 1, 0, 1.4, .12, 1.5, M.darkSteel);
		bx(-2.68, .95, 0, 1.88, 1.05, 2.3, cabPaint);
		bx(-2.58, 2, 0, 1.68, .88, 2.26, cabPaint);
		bx(-2.5, 2.88, 0, 1.5, .06, 2.2, cabPaint);
		bx(-2.35, 2.94, 0, 1.1, .3, 2.1, cabPaint, { rz: -.32 });
		bx(-3.43, 2.04, 0, .05, .8, 2.04, M.carGlass, {
			rz: .12,
			cast: false
		});
		bx(-3.45, 2.42, 0, .07, .05, 2.1, M.darkSteel, {
			rz: .12,
			cast: false
		});
		bx(-3.42, 2, 0, .07, .06, 2.1, M.darkSteel, { cast: false });
		bx(-3.47, 2, 0, .05, .86, .05, M.darkSteel, {
			rz: .12,
			cast: false
		});
		bx(-3.63, 1.05, 0, .04, .8, 1.7, M.darkSteel, { cast: false });
		for (let i = 0; i < 6; i++) bx(-3.65, 1.12 + i * .12, 0, .03, .035, 1.64, M.chrome, { cast: false });
		bx(-3.74, .45, 0, .22, .32, 2.42, M.steel);
		bx(-3.74, .45, 0, .05, .05, 2.42, M.darkSteel, { cast: false });
		bx(-3.65, 1.92, 0, .03, .06, 2.3, M.chrome, { cast: false });
		for (const sv of [-1, 1]) {
			bx(-3.64, .78, sv * .86, .04, .2, .34, M.galvanized, { cast: false });
			bx(-3.66, .8, sv * .86, .02, .15, .28, M.carGlass, { cast: false });
			bx(-2.55, 2.06, sv * 1.135, 1.2, .66, .01, M.carGlass, { cast: false });
			bx(-2.55, 2.4, sv * 1.14, 1.26, .04, .02, M.darkSteel, { cast: false });
			bx(-1.88, 1, sv * 1.152, .02, 1.88, .01, M.darkSteel, { cast: false });
			bx(-3.12, 1, sv * 1.152, .02, 1, .01, M.darkSteel, { cast: false });
			bx(-2.05, 1.62, sv * 1.165, .2, .04, .03, M.chrome, { cast: false });
			bx(-1.78, 1.2, sv * 1.165, .04, 1.3, .04, M.chrome, { cast: false });
			for (const [y, d] of [[.5, .26], [.85, .18]]) bx(-2, y, sv * (1.15 + d / 2 - .08), .5, .04, d, M.galvanized);
			bx(-3.48, 2.2, sv * 1.3, .04, .04, .36, M.darkSteel, { cast: false });
			bx(-3.48, 2.1, sv * 1.48, .1, .42, .18, M.plasticBlack);
			const [px, pz] = P(-1.2, sv * 1.05);
			k.cyl(px, .55, pz, .28, 1.1, M.chrome, {
				rz: Math.PI / 2,
				ry: yaw,
				col: false,
				seg: 18
			});
			for (const u of [-3, -.6]) wheel(u, sv);
			bx(-3, 1, sv * 1.05, 1, .08, .5, M.darkSteel, { cast: false });
			bx(-.6, 1, sv * 1.05, 1, .08, .5, M.darkSteel, { cast: false });
			bx(-2.65, 2.9, sv * .8, .12, .08, .12, M.painted.orange, { cast: false });
		}
		{
			const [px, pz] = P(-1.7, -.9);
			k.cyl(px, 1, pz, .08, 2.6, M.chrome, {
				col: false,
				seg: 10
			});
			k.cyl(px, 3.6, pz, .09, .04, M.darkSteel, {
				col: false,
				seg: 10
			});
		}
		for (const [u0, u1, h] of [[
			-3.7,
			-.2,
			2.95
		], [
			.3,
			9.6,
			2.45
		]]) {
			const pts = [
				P(u0, -1.25),
				P(u1, -1.25),
				P(u0, 1.25),
				P(u1, 1.25)
			];
			const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
			this.kit.level.addBox(new THREE.Vector3(Math.min(...xs), 0, Math.min(...zs)), new THREE.Vector3(Math.max(...xs), h, Math.max(...zs)), { kind: "metal" });
		}
		const ctr = P(4.7, 0);
		return {
			center: [
				ctr[0],
				y0,
				ctr[1]
			],
			valves: [-.55, .55].map((sv) => {
				const [px, pz] = P(9.95, sv);
				return [
					px,
					.9,
					pz,
					[c, -s]
				];
			})
		};
	}
	/** a skid-mounted backup generator against a wall (length along local u, front toward +v) */
	generator(x, z, yaw) {
		const M = this.M, k = this.kit, c = Math.cos(yaw), s = Math.sin(yaw);
		const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
		const bx = (u, y, v, w, h, d, mat, cast = true) => {
			const [px, pz] = P(u, v);
			k.box(px, y, pz, w, h, d, mat, {
				rot: yaw,
				col: false,
				cast
			});
		};
		bx(0, 0, 0, 2.2, .15, 1.1, M.darkSteel);
		bx(0, .15, 0, 2.1, 1.2, 1, M.painted.green);
		for (let i = 0; i < 9; i++) bx(-.9 + i * .12, .45, .505, .06, .6, .01, M.darkSteel, false);
		bx(.75, .6, .505, .4, .5, .02, M.painted.gray, false);
		bx(.75, .95, .52, .06, .04, .01, M.lampRed, false);
		{
			const [px, pz] = P(-.8, -.2);
			k.cyl(px, 1.35, pz, .06, .6, M.rusty, {
				col: false,
				seg: 10
			});
		}
		const pts = [
			P(-1.1, -.55),
			P(1.1, -.55),
			P(-1.1, .55),
			P(1.1, .55)
		];
		k.level.addBox(new THREE.Vector3(Math.min(...pts.map((p) => p[0])), 0, Math.min(...pts.map((p) => p[1]))), new THREE.Vector3(Math.max(...pts.map((p) => p[0])), 1.4, Math.max(...pts.map((p) => p[1]))), { kind: "metal" });
		const [px, pz] = P(.75, .56);
		return { panel: [
			px,
			.85,
			pz,
			[s, c]
		] };
	}
	lightTower(x, z, yaw, aim) {
		const M = this.M, c = Math.cos(yaw), s = Math.sin(yaw);
		this.kit.box(x, .35, z, 2.6, 1.1, 1.3, M.painted.yellow, {
			rot: yaw,
			kind: "metal"
		});
		for (const k of [-.8, .8]) this.kit.cyl(x + c * k, 0, z - s * k, .32, .22, M.rubber, {
			rx: Math.PI / 2,
			ry: yaw,
			seg: 12,
			col: false
		});
		this.kit.box(x - c * 1.6, .4, z + s * 1.6, .8, .08, .08, M.darkSteel, {
			rot: yaw,
			col: false
		});
		for (const k of [-1, 1]) this.kit.box(x + c * 1.1 * k, 0, z - s * 1.1 * k, .12, .4, .12, M.darkSteel, { col: false });
		const H = 7.5;
		this.kit.box(x, 1.45, z, .16, 6.05, .16, M.galvanized, { col: false });
		const ax = Math.cos(aim), az = -Math.sin(aim);
		this.kit.box(x, H, z, 1.8, .1, .1, M.galvanized, {
			rot: aim + Math.PI / 2,
			col: false
		});
		for (const k of [
			-.65,
			-.22,
			.22,
			.65
		]) {
			const px = x + az * k, pz = z - ax * k;
			this.kit.box(px, 7.55, pz, .36, .36, .2, M.darkSteel, {
				rot: {
					x: 0,
					y: aim + Math.PI / 2,
					z: 0
				},
				col: false
			});
			this.kit.box(px + ax * .11, 7.58, pz + az * .11, .3, .3, .02, M.lampCold, {
				rot: {
					x: 0,
					y: aim + Math.PI / 2,
					z: 0
				},
				col: false,
				cast: false
			});
		}
		return {
			pos: V(x + ax * .4, 7.6, z + az * .4),
			dir: V(ax, -.32, az).normalize()
		};
	}
};
export { TownKit as t };
