import * as THREE from "three";
import { a as GeoBuilder, c as patchMaterial, n as rng, r as RoundedBoxGeometry } from "./index-B3rVRZfj.js";
import { t as HospitalKit } from "./hospitalprops-BZ8ADg7Y.js";
// src/world/roofprops.js
var V$1 = (x, y, z) => new THREE.Vector3(x, y, z);
var PI$1 = Math.PI;
var G$1 = {};
var geo$1 = (k, f) => G$1[k] || (G$1[k] = f());
var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _o = V$1(1, 1, 1);
var RoofKit = class extends HospitalKit {
	/** flat-shaded polygon (counter-clockwise from its front) in a frame */
	poly(f, pts, mat, o = {}) {
		const g = new THREE.BufferGeometry(), n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
		g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((p) => [
			p.x,
			p.y,
			p.z
		]), 3));
		g.setAttribute("normal", new THREE.Float32BufferAttribute(pts.flatMap(() => [
			n.x,
			n.y,
			n.z
		]), 3));
		const idx = [];
		for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
		g.setIndex(idx);
		f.put(g, mat, new THREE.Matrix4(), o.cast !== false, o.tile ?? 1.5);
	}
	/** painted artwork lying on the roof, w x d metres; draw(ctx, w, h) */
	paint(key, x, y, z, w, d, yaw, px, draw, wear) {
		const mat = this.M.floorPaint(key, Math.round(px), Math.round(px * d / w), draw, wear);
		const g = geo$1(`pl${w}_${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-PI$1 / 2));
		_m.compose(V$1(x, y + .004, z), _q.setFromEuler(_e.set(0, yaw, 0)), _o);
		this.gb.add(g, _m, mat, 1, {
			cast: false,
			keepUV: true
		});
	}
	/** axial fan in a shroud, facing up: bell mouth, guard rings, hub; blades spin when o.rpm is set */
	fan(f, x, y, z, R, o = {}) {
		const M = this.M;
		f.cyl(x, y + .004, z, R * .98, .008, M.plasticBlack, {
			seg: 28,
			cast: false
		});
		const ring = geo$1("shroud", () => new THREE.CylinderGeometry(1, 1.06, 1, 30, 1, true));
		f.put(ring, M.hvacDark, f._lm(x, y + .09, z, R + .03, .18, R + .03));
		f.put(geo$1("shroudIn", () => {
			const g = new THREE.CylinderGeometry(1, 1, 1, 30, 1, true);
			g.index.array.reverse();
			const n = g.attributes.normal;
			for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
			return g;
		}), M.hvacDark, f._lm(x, y + .09, z, R + .02, .18, R + .02), false);
		const n = Math.max(3, Math.round(R / .09));
		for (let i = 1; i <= n; i++) f.ring(x, y + .185, z, R * i / n, .005, M.galvanized, {
			rx: PI$1 / 2,
			ry: 0,
			cast: false
		});
		for (let i = 0; i < 4; i++) f.box(x, y + .18, z, R * 2.04, .012, .018, M.galvanized, {
			ry: i * PI$1 / 4,
			cast: false
		});
		f.cyl(x, y + .12, z, R * .17, .12, M.darkSteel, {
			seg: 14,
			cast: false
		});
		const blades = geo$1("blades", () => {
			const pos = [], nrm = [], idx = [];
			for (let k = 0; k < 5; k++) {
				const a = k * PI$1 * 2 / 5, c = Math.cos(a), s = Math.sin(a), b = pos.length / 3;
				for (const [u, h, w] of [
					[
						.15,
						.05,
						-.1
					],
					[
						.95,
						.02,
						-.27
					],
					[
						.97,
						-.05,
						.22
					],
					[
						.15,
						-.05,
						.1
					]
				]) {
					pos.push(u * c - w * s, h, u * s + w * c);
					nrm.push(0, 1, 0);
				}
				idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
			}
			const g = new THREE.BufferGeometry();
			g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
			g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
			g.setIndex(idx);
			return g;
		});
		const at = f.world(x, y + .09, z);
		if (o.rpm) {
			const m = new THREE.Mesh(blades, M.steel);
			m.position.copy(at);
			m.scale.setScalar(R);
			m.castShadow = false;
			m.receiveShadow = true;
			this.kit.scene.add(m);
			const w = o.rpm * PI$1 / 30;
			this.kit.dynamic.push({
				obj: m,
				update: (dt) => {
					m.rotation.y -= w * dt;
				}
			});
		} else {
			_m.compose(at, _q.setFromEuler(_e.set(0, o.rot ?? .4, 0)), V$1(R, R, R));
			this.gb.add(blades, _m, M.steel, 1, { cast: false });
		}
	}
	/** packaged rooftop unit, long axis x: curb, panelled cabinet, coil section with two fans, intake hood */
	rtu(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), L = o.L ?? 3.8, W = 2, H = 1.75, c0 = .32, body = o.mat || M.hvac;
		f.box(0, c0 / 2, 0, L - .2, c0, 1.8, M.galvanized);
		f.box(0, .35, 0, L + .04, .06, 2.04, M.hvacDark);
		const xc = L * .08;
		f.rbox((-L / 2 + xc) / 2, 1.255, 0, xc + L / 2, H, W, .025, body);
		for (const sz of [-1, 1]) {
			const zf = sz * 1.002, n = 3, pw = (xc + L / 2) / n;
			for (let i = 1; i < n; i++) f.box(-L / 2 + pw * i, 1.255, zf, .012, 1.67, .004, M.plasticBlack, { cast: false });
			for (let i = 0; i < n; i++) {
				const px = -L / 2 + pw * (i + .5);
				f.rbox(px, 1.255 - .02, zf + sz * .008, pw - .09, 1.55, .024, .01, body);
				for (const k of [-.5, .5]) f.cyl(px - pw / 2 + .07, 1.255 + k * 1.25, zf + sz * .024, .012, .1, M.steel, {
					seg: 6,
					cast: false
				});
				f.rbox(px + pw / 2 - .12, 1.29, zf + sz * .032, .035, .15, .03, .008, M.plasticBlack, { cast: false });
			}
			f.box(-L / 2 + pw * .5, 1.6400000000000001, zf + sz * .022, .24, .13, .003, M.plasticYellow, { cast: false });
			f.box(-L / 2 + pw * 1.5, 1.745, zf + sz * .022, .3, .16, .003, M.stainless, { cast: false });
			const cx = (xc + L / 2) / 2, cw = L / 2 - xc;
			f.box(cx, 1.255, sz * (W / 2 - .09), cw - .06, 1.59, .06, M.finCoil, { cast: false });
			for (let i = 0; i < 9; i++) f.box(cx, .52 + i * 1.47 / 8, zf - sz * .02, cw - .06, .008, .008, M.galvanized, { cast: false });
			for (let i = 0; i <= 5; i++) f.box(xc + .04 + i * (cw - .08) / 5, 1.255, zf - sz * .012, .008, 1.59, .008, M.galvanized, { cast: false });
		}
		const cx = (xc + L / 2) / 2, cw = L / 2 - xc;
		f.box(cx, .42, 0, cw, .08, W, body);
		f.box(cx, 2.09, 0, cw, .08, W, body);
		for (const sz of [-1, 1]) f.box(L / 2 - .04, 1.255, sz * (W / 2 - .04), .08, H, .08, body);
		f.box(L / 2 - .09, 1.255, 0, .06, 1.59, 1.84, M.finCoil, { cast: false });
		for (let i = 0; i < 9; i++) f.box(L / 2 - .02, .52 + i * 1.47 / 8, 0, .008, .008, 1.9, M.galvanized, { cast: false });
		f.rbox(0, 2.15, 0, L + .08, .05, 2.08, .02, body);
		for (const k of [-1, 1]) this.fan(f, cx, 2.175, k * W * .245, Math.min(.44, cw * .42), {
			rpm: o.rpm && o.rpm + k * 14,
			rot: k
		});
		const hx = -L / 2, hy = 1.955;
		this.poly(f, [
			V$1(hx, hy, -.76),
			V$1(hx - .62, 1.5350000000000001, -.76),
			V$1(hx - .62, 1.5350000000000001, W * .38),
			V$1(hx, hy, W * .38)
		], body);
		this.poly(f, [
			V$1(hx - .62, 1.5350000000000001, -.76),
			V$1(hx - .62, 1.235, -.76),
			V$1(hx - .62, 1.235, W * .38),
			V$1(hx - .62, 1.5350000000000001, W * .38)
		], body);
		for (const s of [-1, 1]) {
			const p = [
				V$1(hx, hy, s * W * .38),
				V$1(hx, 1.235, s * W * .38),
				V$1(hx - .62, 1.235, s * W * .38),
				V$1(hx - .62, 1.5350000000000001, s * W * .38)
			];
			this.poly(f, s > 0 ? p.reverse() : p, body);
		}
		f.box(hx - .31, 1.245, 0, .6, .01, W * .74, M.finCoil, { cast: false });
		f.rbox(-L * .1, 1.33, -1.09, .26, .38, .13, .015, M.painted.gray);
		f.box(-L * .1 + .15, 1.38, -1.09, .03, .14, .03, M.plasticRed, { cast: false });
		f.pipe([
			V$1(-L * .1, 1.15, -1.09),
			V$1(-L * .1, .12, -1.09),
			V$1(-L * .1, .12, -1.55)
		], .018, M.galvanized);
		f.pipe([
			V$1(L * .02, .78, W / 2),
			V$1(L * .02, .78, 1.1400000000000001),
			V$1(L * .02, .13, 1.1400000000000001),
			V$1(L * .02, .13, 1.6)
		], .022, M.painted.yellow);
		this.col(x, y, z, yaw, L / 2 + .05, 1.05, 2.33, "metal", { decal: true });
		if (!o.noHood) {
			const h = f.world(hx - .3, 0, 0);
			this.col(h.x, y, h.z, yaw, .34, W * .38, hy, "metal", {
				y0: .9,
				decal: true
			});
		}
	}
	/** induced-draught cooling tower: louvred casing on a steel base, fan stack, ladder, sump piping */
	coolingTower(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), S = 3.1, b = .5;
		for (const sx of [
			-1,
			0,
			1
		]) for (const sz of [-1, 1]) f.box(sx * (S / 2 - .12), b / 2, sz * (S / 2 - .12), .16, b, .16, M.hvacDark);
		for (const sz of [-1, 1]) f.box(0, .44, sz * (S / 2 - .12), S, .14, .14, M.hvacDark);
		f.rbox(0, .75, 0, S, .5, S, .03, M.hvac);
		f.box(0, 1.55, 0, 2.7600000000000002, 1.1, 2.7600000000000002, M.finCoil, { cast: true });
		f.rbox(0, 2.75, 0, S, 1.2999999999999998, S, .03, M.hvac);
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * (S / 2 - .05), 1.55, sz * (S / 2 - .05), .1, 1.12, .1, M.hvac);
		for (let i = 0; i < 7; i++) for (const k of [-1, 1]) {
			const yy = 1.1 + i * .155;
			f.box(0, yy, k * (S / 2 - .07), 2.9, .012, .17, M.galvanized, { rx: k * .75 });
			f.box(k * (S / 2 - .07), yy, 0, .17, .012, 2.9, M.galvanized, { rz: -k * .75 });
		}
		for (const k of [-1, 1]) for (const t of [-.33, .33]) {
			f.box(t * S, 2.75, k * 1.554, .014, 1.2, .006, M.plasticBlack, { cast: false });
			f.box(k * 1.554, 2.75, t * S, .006, 1.2, .014, M.plasticBlack, { cast: false });
		}
		const top = 3.4;
		f.put(geo$1("stack", () => new THREE.CylinderGeometry(1, 1.12, 1, 36, 1, true)), M.hvac, f._lm(0, 3.6799999999999997, 0, 1.18, .56, 1.18));
		this.fan(f, 0, 3.8, 0, 1.14, { rpm: o.rpm });
		const lz = 1.71;
		for (const s of [-1, 1]) f.tube(V$1(-.9 + s * .2, .1, lz), V$1(-.9 + s * .2, 4.3, lz), .02, M.galvanized);
		for (let i = 0; i < 12; i++) f.tube(V$1(-1.1, .35 + i * .28, lz), V$1(-.7, .35 + i * .28, lz), .012, M.galvanized, {
			seg: 6,
			cast: false
		});
		for (const s of [-1, 1]) {
			f.tube(V$1(-1.55, 4.35, s * S / 2 * .98), V$1(S / 2, 4.35, s * S / 2 * .98), .018, M.galvanized);
			f.tube(V$1(s * S / 2 * .98, 4.35, -1.55), V$1(s * S / 2 * .98, 4.35, S / 2), .018, M.galvanized);
			for (const t of [
				-1,
				0,
				1
			]) {
				f.tube(V$1(t * S / 2 * .98, top, s * S / 2 * .98), V$1(t * S / 2 * .98, 4.35, s * S / 2 * .98), .016, M.galvanized, { seg: 6 });
				if (!t) f.tube(V$1(s * S / 2 * .98, top, 0), V$1(s * S / 2 * .98, 4.35, 0), .016, M.galvanized, { seg: 6 });
			}
		}
		for (const [px, m] of [[.5, M.painted.green], [1, M.painted.blue]]) {
			f.pipe([
				V$1(px, .8, -1.55),
				V$1(px, .8, -1.9),
				V$1(px, 0, -1.9)
			], .1, m, { seg: 16 });
			f.cyl(px, .8, -1.67, .15, .03, M.darkSteel, {
				rx: PI$1 / 2,
				seg: 18
			});
			f.cyl(px, .03, -1.9, .18, .06, M.darkSteel, { seg: 18 });
		}
		this.col(x, y, z, yaw, 1.6, 1.6, 3.9, "metal", { decal: true });
	}
	/** rectangular duct through waypoints [x, z] at height h above y, flanged every 1.2 m, on strut frames */
	duct(pts, y, h = .45, w = .8, d = .55, o = {}) {
		const M = this.M, f = this.F(0, y, 0);
		for (let i = 0; i + 1 < pts.length; i++) {
			const [ax, az] = pts[i], [bx, bz] = pts[i + 1], alongX = Math.abs(bx - ax) > Math.abs(bz - az), L = Math.hypot(bx - ax, bz - az), len = L + (i + 2 < pts.length ? w / 2 : 0) + (i ? w / 2 : 0);
			const s0 = i ? -w / 2 : 0, ux = (bx - ax) / L, uz = (bz - az) / L, cx = ax + ux * (s0 + len / 2), cz = az + uz * (s0 + len / 2);
			f.box(cx, h + d / 2, cz, alongX ? len : w, d, alongX ? w : len, M.galvanized);
			for (let t = .3; t < L; t += 1.2) f.box(ax + ux * t, h + d / 2, az + uz * t, alongX ? .035 : w + .07, d + .07, alongX ? w + .07 : .035, M.galvanized);
			for (let t = .9; t < L; t += 2.4) {
				const px = ax + ux * t, pz = az + uz * t;
				for (const s of [-1, 1]) {
					const qx = px + (alongX ? 0 : s * (w / 2 + .07)), qz = pz + (alongX ? s * (w / 2 + .07) : 0);
					f.box(qx, h / 2 + .05, qz, .045, h + .1, .045, M.hvacDark);
					f.box(qx, .03, qz, .2, .06, .2, M.rubber);
				}
				f.box(px, h - .025, pz, alongX ? .045 : w + .2, .05, alongX ? w + .2 : .045, M.hvacDark);
			}
			const x0 = Math.min(ax, bx) - (alongX ? 0 : w / 2), x1 = Math.max(ax, bx) + (alongX ? 0 : w / 2), z0 = Math.min(az, bz) - (alongX ? w / 2 : 0), z1 = Math.max(az, bz) + (alongX ? w / 2 : 0);
			this.level.addBox(V$1(x0, y, z0), V$1(x1, y + h + d, z1), { kind: "metal" });
		}
		if (o.drop !== false) {
			for (const e of [pts[0], pts[pts.length - 1]]) if (e[2]) {
				f.box(e[0], (h + d) / 2, e[1], w, h + d, w, M.galvanized);
				f.box(e[0], .06, e[1], w + .24, .12, w + .24, M.hvacDark);
				this.level.addBox(V$1(e[0] - w / 2, y, e[1] - w / 2), V$1(e[0] + w / 2, y + h + d, e[1] + w / 2), { kind: "metal" });
			}
		}
	}
	/** mushroom exhaust ventilator on a curb */
	ventilator(x, y, z, s = 1) {
		const M = this.M, f = this.F(x, y, z);
		f.box(0, .16, 0, .8 * s, .32, .8 * s, M.galvanized);
		f.box(0, .335, 0, .9 * s, .03, .9 * s, M.galvanized);
		f.cyl(0, .46, 0, .27 * s, .24, M.finCoil, { seg: 22 });
		f.put(geo$1("dome", () => new THREE.SphereGeometry(1, 28, 10, 0, PI$1 * 2, 0, PI$1 / 2)), M.coping, f._lm(0, .58, 0, .52 * s, .32 * s, .52 * s));
		f.cyl(0, .56, 0, .53 * s, .05, M.coping, { seg: 28 });
		f.cyl(0, .58 + .33 * s, 0, .05, .06, M.darkSteel, { seg: 8 });
		this.col(x, y, z, 0, .45 * s, .45 * s, .6 + .3 * s, "metal", { decal: true });
	}
	/** plumbing stacks and a gooseneck: bare pipes in lead boots */
	stacks(x, y, z, n = 3, yaw = 0) {
		const M = this.M, f = this.F(x, y, z, yaw);
		for (let i = 0; i < n; i++) {
			const h = .45 + i * 37 % 5 * .09, px = (i - (n - 1) / 2) * .42;
			f.cyl(px, h / 2, 0, .055, h, M.rusty, { seg: 12 });
			f.put(geo$1("boot", () => new THREE.CylinderGeometry(.075, .19, .16, 16)), M.darkSteel, f._lm(px, .08, 0, 1, 1, 1));
		}
	}
	gooseneck(x, y, z, yaw = 0, r = .13) {
		const M = this.M, f = this.F(x, y, z, yaw), pts = [V$1(0, 0, 0), V$1(0, .75, 0)];
		for (let i = 1; i <= 7; i++) {
			const a = i / 7 * PI$1 * .94;
			pts.push(V$1(0, .75 + Math.sin(a) * .24, .24 - Math.cos(a) * .24));
		}
		f.pipe(pts, r, M.galvanized, { seg: 14 });
		f.cyl(0, .04, 0, r + .12, .08, M.darkSteel, { seg: 16 });
		this.col(x, y, z, yaw, .2, .3, 1);
	}
	/** pipes side by side on strut sleepers from a to b ([x, z], axis aligned). spec: [[radius, material]] */
	pipeRack(a, b, y, spec, h = .26) {
		const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = this.F(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]));
		const wd = spec.reduce((s, [r]) => s + r * 2 + .09, 0);
		let px = -wd / 2;
		for (const [r, m] of spec) {
			px += r + .045;
			f.cyl(px, h + r, L / 2, r, L, m, {
				rx: PI$1 / 2,
				seg: r > .06 ? 16 : 9
			});
			for (let t = 1.5; t < L; t += 3) f.cyl(px, h + r, t, r + .012, .05, M.darkSteel, {
				rx: PI$1 / 2,
				seg: 14,
				cast: false
			});
			px += r + .045;
		}
		for (let t = .6; t < L; t += 2.2) {
			f.box(0, h - .025, t, wd + .16, .05, .05, M.galvanized);
			for (const s of [-1, 1]) {
				f.box(s * wd / 2, h / 2, t, .05, h, .05, M.galvanized);
				f.box(s * wd / 2, .04, t, .13, .08, .26, M.rubber);
			}
		}
		const top = h + 2 * Math.max(...spec.map(([r]) => r)), alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
		const hx = alongX ? 0 : wd / 2, hz = alongX ? wd / 2 : 0;
		this.level.addBox(V$1(Math.min(a[0], b[0]) - hx, y, Math.min(a[1], b[1]) - hz), V$1(Math.max(a[0], b[0]) + hx, y + Math.min(top, .4), Math.max(a[1], b[1]) + hz), {
			kind: "metal",
			nav: false,
			ground: true
		});
	}
	/** glazed lantern over a hall: kerb, hipped aluminium frame, frosted panes lit from below, some smashed */
	skylight(x0, z0, x1, z1, y, o = {}) {
		const M = this.M, f = this.F(0, y, 0), k = .5, W = x1 - x0, D = z1 - z0, rise = 1.25, hip = D / 2 * .75, zm = (z0 + z1) / 2, r = rng(o.seed ?? 5);
		const mt = .18;
		for (const [cx, cz, sx, sz] of [
			[
				(x0 + x1) / 2,
				z0,
				W + mt,
				mt
			],
			[
				(x0 + x1) / 2,
				z1,
				W + mt,
				mt
			],
			[
				x0,
				zm,
				mt,
				D
			],
			[
				x1,
				zm,
				mt,
				D
			]
		]) {
			f.box(cx, k / 2, cz, sx, k, sz, M.hvacDark);
			f.box(cx, .52, cz, sx + .1, .045, sz + .1, M.coping);
		}
		const ra = V$1(x0 + hip, 1.75, zm), rb = V$1(x1 - hip, 1.75, zm), n = Math.max(3, Math.round(W / 1.05));
		f.box((ra.x + rb.x) / 2, 1.77, zm, rb.x - ra.x + .1, .08, .12, M.frameAlu);
		const bar = (a, b, w = .03) => f.tube(a, b, w, M.frameAlu, { seg: 6 });
		const ridgeAt = (x) => {
			const t = x < ra.x ? (x - x0) / hip : x > rb.x ? (x1 - x) / hip : 1;
			return Math.max(0, Math.min(1, t));
		};
		for (const s of [-1, 1]) {
			const ze = zm + s * D / 2;
			const pt = (x, t) => V$1(x, .54 + rise * t, ze + (zm - ze) * t);
			for (let i = 0; i < n; i++) {
				const xa = x0 + W * i / n, xb = x0 + W * (i + 1) / n, ta = ridgeAt(xa), tb = ridgeAt(xb);
				for (const [u, v] of [[0, .5], [.5, 1]]) {
					const a1 = Math.min(ta, v), b1 = Math.min(tb, v), a0 = Math.min(ta, u), b0 = Math.min(tb, u);
					if (a1 - a0 < .01 && b1 - b0 < .01) continue;
					const broken = r() < (o.broken ?? .12), P = [
						pt(xa, a0),
						pt(xb, b0),
						pt(xb, b1),
						pt(xa, a1)
					].filter((p, q, A) => !q || p.distanceTo(A[q - 1]) > .01);
					if (P.length > 2 && P[0].distanceTo(P[P.length - 1]) < .01) P.pop();
					this.poly(f, s > 0 ? P : P.reverse(), broken ? M.plasticBlack : M.skylight, {
						cast: false,
						tile: 3.2
					});
				}
				if (i) bar(pt(xa, 0), pt(xa, ta), .024);
			}
			bar(pt(x0, 0), pt(x1, 0));
			bar(pt(x0 + hip * .5, .5), pt(x1 - hip * .5, .5), .02);
			for (const [xe, rr] of [[x0, ra], [x1, rb]]) bar(V$1(xe, .54, ze), rr, .034);
		}
		for (const [xe, rr, s] of [[
			x0,
			ra,
			-1
		], [
			x1,
			rb,
			1
		]]) {
			const A = V$1(xe, .54, z0), B = V$1(xe, .54, z1), m = V$1(xe, .54, zm);
			this.poly(f, s < 0 ? [
				A,
				m,
				rr
			] : [
				m,
				A,
				rr
			], M.skylight, {
				cast: false,
				tile: 3.2
			});
			this.poly(f, s < 0 ? [
				m,
				B,
				rr
			] : [
				B,
				m,
				rr
			], M.skylight, {
				cast: false,
				tile: 3.2
			});
			bar(m, rr, .024);
			bar(A, B);
		}
		this.level.addBox(V$1(x0 - .1, y, z0 - .1), V$1(x1 + .1, y + k + .3, z1 + .1), {
			kind: "metal",
			noDecal: true
		});
		this.level.addBox(V$1(x0 + hip * .6, y + k, z0 + D * .28), V$1(x1 - hip * .6, y + k + rise * .85, z1 - D * .28), {
			kind: "metal",
			noDecal: true,
			nav: false
		});
	}
	/** banded steel water tank on a braced frame */
	waterTank(x, y, z, o = {}) {
		const M = this.M, f = this.F(x, y, z), R = 1.35, b = .9, H = 2.3;
		for (let i = 0; i < 4; i++) {
			const a = PI$1 / 4 + i * PI$1 / 2, a2 = a + PI$1 / 2, q = 1.05, p = V$1(Math.cos(a) * q * 1.2, 0, Math.sin(a) * q * 1.2), p2 = V$1(Math.cos(a2) * q * 1.2, 0, Math.sin(a2) * q * 1.2);
			f.box(p.x, b / 2, p.z, .14, b, .14, M.hvacDark);
			f.box(p.x, .02, p.z, .34, .04, .34, M.darkSteel);
			f.tube(V$1(p.x, .1, p.z), V$1(p2.x, .8, p2.z), .022, M.hvacDark);
			f.tube(V$1(p2.x, .1, p2.z), V$1(p.x, .8, p.z), .022, M.hvacDark);
			f.tube(V$1(p.x, b, p.z), V$1(p2.x, b, p2.z), .06, M.hvacDark);
		}
		f.cyl(0, .9500000000000001, 0, 1.4300000000000002, .1, M.hvacDark, { seg: 32 });
		f.cyl(0, 2.15, 0, R, H, o.mat || M.hvac, { seg: 40 });
		for (const t of [
			.04,
			.35,
			.68,
			.97
		]) f.cyl(0, 1 + H * t, 0, 1.372, .05, M.hvacDark, { seg: 40 });
		f.put(geo$1("cone", () => new THREE.CylinderGeometry(.12, 1, 1, 40)), M.galvanized, f._lm(0, 3.5, 0, 1.4400000000000002, .4, 1.4400000000000002));
		f.cyl(0, 3.75, 0, .17, .12, M.darkSteel, { seg: 14 });
		f.pipe([
			V$1(1.1500000000000001, b, .3),
			V$1(1.1500000000000001, .2, .3),
			V$1(2.25, .2, .3)
		], .055, M.painted.blue, { seg: 12 });
		for (const s of [-1, 1]) f.tube(V$1(s * .2, .05, 1.4700000000000002), V$1(s * .2, 3.4999999999999996, 1.4700000000000002), .018, M.galvanized);
		for (let i = 0; i < 11; i++) f.tube(V$1(-.2, .3 + i * .28, 1.4700000000000002), V$1(.2, .3 + i * .28, 1.4700000000000002), .011, M.galvanized, {
			seg: 6,
			cast: false
		});
		this.col(x, y, z, 0, R, R, 3.4999999999999996, "metal", { decal: true });
	}
	/** three-legged lattice mast with dishes, whips and an obstruction light */
	mast(x, y, z, H = 9, lights) {
		const M = this.M, f = this.F(x, y, z, .3), R = (t) => .42 - .22 * t, leg = (i, t) => V$1(Math.cos(i * 2.094) * R(t), H * t, Math.sin(i * 2.094) * R(t)), n = Math.round(H / .8);
		f.cyl(0, .06, 0, .62, .12, M.darkSteel, { seg: 6 });
		for (let i = 0; i < 3; i++) {
			f.tube(leg(i, 0), leg(i, 1), .026, M.galvanized);
			for (let k = 0; k < n; k++) {
				f.tube(leg(i, k / n), leg((i + 1) % 3, (k + 1) / n), .011, M.galvanized, { seg: 5 });
				f.tube(leg(i, (k + 1) / n), leg((i + 1) % 3, (k + 1) / n), .011, M.galvanized, {
					seg: 5,
					cast: false
				});
			}
		}
		for (const [h, a, r] of [
			[
				H * .55,
				.4,
				.42
			],
			[
				H * .68,
				2.6,
				.3
			],
			[
				H * .8,
				4.4,
				.36
			]
		]) {
			const d = V$1(Math.cos(a), .05, Math.sin(a)), c = V$1(d.x * .55, h, d.z * .55);
			f.tube(V$1(d.x * .2, h, d.z * .2), c, .03, M.galvanized);
			const q = new THREE.Quaternion().setFromUnitVectors(V$1(0, 1, 0), d.clone().normalize());
			f.put(geo$1("dish", () => new THREE.CylinderGeometry(1, .86, .5, 26)), M.plasticCream, new THREE.Matrix4().compose(c.clone().addScaledVector(d, .08), q, V$1(r, .34, r)));
		}
		for (const [a, h] of [
			[.9, 1.7],
			[3, 1.2],
			[5.1, 2.1]
		]) f.tube(V$1(Math.cos(a) * .24, H * .96, Math.sin(a) * .24), V$1(Math.cos(a) * .24, H * .96 + h, Math.sin(a) * .24), .009, M.plasticCream, {
			seg: 5,
			cast: false
		});
		f.cyl(0, H + .05, 0, .09, .1, M.darkSteel, { seg: 10 });
		f.cyl(0, H + .19, 0, .075, .2, M.lampRed, {
			seg: 12,
			cast: false
		});
		lights?.add("emergency", V$1(x, y + H + .1, z), {
			dir: V$1(0, -1, 0),
			intensity: 26,
			range: 14,
			angle: 1.4
		});
	}
	/** landing deck markings: ring, hospital cross with the H, weight limit, edge lights and tie-downs */
	helipad(x, y, z, R, yaw, lights) {
		const M = this.M, S = R * 2 + .6;
		this.paint("helipad", x, y, z, S, S, yaw, 1536, (g, w) => {
			const c = w / 2, k = w / S, u = R * k;
			g.lineWidth = .42 * k;
			g.strokeStyle = "#d9d8d0";
			g.beginPath();
			g.arc(c, c, u - .21 * k, 0, 7);
			g.stroke();
			g.lineWidth = .16 * k;
			g.strokeStyle = "#c79a1c";
			g.setLineDash([1.1 * k, .55 * k]);
			g.beginPath();
			g.arc(c, c, u * .8, 0, 7);
			g.stroke();
			g.setLineDash([]);
			const a = u * .56, b = u * .2;
			g.fillStyle = "#dedcd4";
			g.fillRect(c - a, c - b, a * 2, b * 2);
			g.fillRect(c - b, c - a, b * 2, a * 2);
			g.fillStyle = "#a3221a";
			const hw = u * .13, hh = u * .3, t = u * .075;
			g.fillRect(c - hw - t / 2, c - hh, t, hh * 2);
			g.fillRect(c + hw - t / 2, c - hh, t, hh * 2);
			g.fillRect(c - hw, c - t / 2, hw * 2, t);
			g.fillStyle = "#d9d8d0";
			g.textAlign = "center";
			g.textBaseline = "middle";
			g.font = `700 ${.95 * k}px Rajdhani, Arial Narrow, sans-serif`;
			g.fillText("ST. ALDRIC", c, c + u * .685);
			g.fillStyle = "#c79a1c";
			g.fillText("5.0 t", c + u * .46, c - u * .46);
		}, .52);
		for (let i = 0; i < 20; i++) {
			const a = i * PI$1 / 10, px = x + Math.cos(a) * (R + .35), pz = z + Math.sin(a) * (R + .35), dead = i % 7 === 3, f = this.F(px, y, pz);
			f.cyl(0, .02, 0, .13, .04, M.darkSteel, { seg: 14 });
			f.cyl(0, .07, 0, .07, .07, dead ? M.lampOff : lights.lampMat(px, pz, "cage", "lampGreen", false, y + 1), {
				seg: 12,
				cast: false
			});
			f.ring(0, .1, 0, .085, .006, M.galvanized, {
				rx: PI$1 / 2,
				ry: 0,
				cast: false
			});
		}
		for (let i = 0; i < 6; i++) {
			const a = .26 + i * PI$1 / 3, f = this.F(x + Math.cos(a) * R * .66, y, z + Math.sin(a) * R * .66, -a);
			f.cyl(0, .004, 0, .11, .008, M.darkSteel, {
				seg: 16,
				cast: false
			});
			f.ring(0, .018, 0, .06, .009, M.steel, {
				rx: PI$1 / 2 - .2,
				ry: 0,
				cast: false
			});
		}
		if (lights) for (const a of [
			.8,
			2.4,
			3.9,
			5.5
		]) lights.add("tank", V$1(x + Math.cos(a) * (R + .35), y + .16, z + Math.sin(a) * (R + .35)), {
			dir: V$1(-Math.cos(a), .12, -Math.sin(a)),
			intensity: 5,
			range: 6
		});
	}
	/** windsock on a tilting pole; the sock streams downwind and flutters */
	windsock(x, y, z, yaw = .7) {
		const M = this.M, f = this.F(x, y, z), H = 4.4;
		f.box(0, .05, 0, .45, .1, .45, M.darkSteel);
		f.cyl(0, H / 2, 0, .04, H, M.plasticCream, { seg: 12 });
		for (let i = 0; i < 3; i++) f.cyl(0, 1 + i * 1.1, 0, .042, .5, M.plasticRed, {
			seg: 12,
			cast: false
		});
		f.cyl(0, 4.5200000000000005, 0, .055, .12, M.lampRed, {
			seg: 10,
			cast: false
		});
		const sock = new THREE.Group(), segs = [];
		sock.position.set(x, y + H - .12, z);
		sock.rotation.y = yaw;
		let par = sock;
		for (let i = 0; i < 5; i++) {
			const r0 = .24 - i * .03, m = new THREE.Mesh(geo$1("sock" + i, () => new THREE.CylinderGeometry(r0 - .03, r0, .42, 16, 1, true).rotateZ(-PI$1 / 2).translate(.21 + (i ? 0 : .06), 0, 0)), i % 2 ? M.linen : M.windsock);
			m.castShadow = true;
			m.receiveShadow = true;
			m.position.x = i ? i === 1 ? .47 : .41 : 0;
			par.add(m);
			segs.push(m);
			par = m;
		}
		this.kit.scene.add(sock);
		this.kit.dynamic.push({
			obj: sock,
			update: (dt, t) => {
				sock.rotation.y = yaw + Math.sin(t * .31) * .35 + Math.sin(t * .83) * .12;
				segs.forEach((m, i) => {
					m.rotation.z = -.13 + Math.sin(t * 5.1 - i * 1.1) * .05;
					m.rotation.y = Math.sin(t * 4.3 - i * .9) * .06;
				});
			}
		});
		this.level.addBox(V$1(x - .1, y, z - .1), V$1(x + .1, y + H, z + .1), {
			kind: "metal",
			nav: false,
			noDecal: true
		});
	}
	/** wheeled generator floodlight: canopy, outriggers, telescoping mast, four heads aimed at [tx, tz] */
	floodTower(x, y, z, yaw, target, lights, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), H = o.H ?? 5.2;
		f.rbox(0, .72, 0, 1.7, .85, .95, .06, M.painted.yellow);
		f.box(0, .26, 0, 1.9, .1, .8, M.darkSteel);
		for (let i = 0; i < 8; i++) f.box(-.62 + i * .08, .76, .478, .03, .5, .008, M.plasticBlack, { cast: false });
		f.box(.45, .78, .478, .42, .36, .01, M.painted.dark, { cast: false });
		f.box(.36, .86, .486, .05, .03, .006, M.lampGreen, { cast: false });
		for (const s of [-1, 1]) {
			f.cyl(-.1, .24, s * .53, .24, .14, M.rubber, {
				rx: PI$1 / 2,
				seg: 18
			});
			f.cyl(-.1, .24, s * .6, .12, .03, M.steel, {
				rx: PI$1 / 2,
				seg: 12
			});
			f.box(.8, .3, s * .75, .07, .07, .7, M.darkSteel);
			f.cyl(.8, .15, s * 1.08, .025, .3, M.steel, { seg: 8 });
			f.cyl(.8, .015, s * 1.08, .1, .03, M.darkSteel, { seg: 12 });
		}
		f.tube(V$1(-.85, .3, 0), V$1(-1.5, .3, 0), .035, M.darkSteel);
		f.cyl(-1.5, .15, 0, .03, .3, M.steel, { seg: 8 });
		f.cyl(.62, 1.22, -.28, .035, .24, M.rusty, { seg: 10 });
		f.box(-.55, (1.1 + H * .6) / 2 + .3, 0, .11, H * .6 - .5, .11, M.galvanized);
		f.box(-.55, H * .7, 0, .075, H * .62, .075, M.galvanized);
		const top = f.world(-.55, H, 0), aim = V$1(target[0] - top.x, 0, target[1] - top.z), dist = aim.length();
		aim.normalize();
		const g = this.F(top.x, top.y, top.z, Math.atan2(aim.x, aim.z)), tilt = Math.atan2(H - .5, dist);
		g.box(0, 0, 0, 1.5, .06, .06, M.galvanized);
		for (const k of [
			-.56,
			-.19,
			.19,
			.56
		]) {
			g.rbox(k, .02, .1, .32, .26, .14, .02, M.darkSteel, { rx: tilt });
			g.box(k, .02 - Math.sin(tilt) * .076, .1 + Math.cos(tilt) * .076, .27, .21, .006, o.off ? M.lampOff : M.lampCold, {
				rx: tilt,
				cast: false
			});
		}
		this.col(x, y, z, yaw, .95, .5, 1.2, "metal", { decal: true });
		if (!o.off) lights.add(o.mains ? "padflood" : "mast", V$1(top.x + aim.x * .3, top.y, top.z + aim.z * .3), {
			dir: V$1(aim.x, -Math.tan(tilt), aim.z),
			intensity: o.intensity ?? 520,
			range: o.range ?? 26,
			angle: o.angle ?? .72
		});
	}
	/** metal cap on every parapet edge facing the roof, and the flashing strip where wall meets deck */
	flashing(y, H = 1.1) {
		const L = this.level, M = this.M, F = L.F - 1, f = this.F(0, y, 0);
		const sky = (x, z) => L.cell(x, z, F) === 1 && !!L.map.zones[L.zoneOf(x, z, F)].sky;
		const run = (hor, line, s) => {
			const N = hor ? L.W : L.D;
			let a = -1, tall = false;
			const flush = (b) => {
				if (a < 0) return;
				const len = b - a, c = (a + b) / 2, e = line + (s > 0 ? 0 : 1), o = -s;
				const put = (h, w, t, off, mat) => f.box(hor ? c : e + o * off, h, hor ? e + o * off : c, hor ? len : t, w, hor ? t : len, mat, { cast: false });
				if (!tall) {
					f.box(hor ? c : e - o * .5, H + .03, hor ? e - o * .5 : c, hor ? len : 1.12, .05, hor ? 1.12 : len, M.coping);
					put(H - .03, .12, .02, .065, M.coping);
					for (let q = a + 1.5; q < b; q += 3) f.box(hor ? q : e - o * .5, H + .034, hor ? e - o * .5 : q, hor ? .06 : 1.14, .055, hor ? 1.14 : .06, M.coping, { cast: false });
				}
				put(.13, .26, .014, .008, M.hvacDark);
				f.box(hor ? c : e + o * .05, .05, hor ? e + o * .05 : c, hor ? len : .1, .012, hor ? .1 : len, M.hvacDark, {
					rx: hor ? o * .78 : 0,
					rz: hor ? 0 : -o * .78,
					cast: false
				});
				a = -1;
			};
			for (let i = 0; i <= N; i++) {
				const [x, z] = hor ? [i, line] : [line, i], c = i < N ? L.capAt(x, z) : 1e400, edge = i < N && c < 1e400 && sky(hor ? x : x - s, hor ? z - s : z) && L.cell(x, z, F) !== 2, t = c > y + H + .2;
				if (!edge || a >= 0 && t !== tall) flush(i);
				if (edge && a < 0) {
					a = i;
					tall = t;
				}
			}
		};
		for (let z = 0; z < L.D; z++) for (const s of [-1, 1]) run(true, z, s);
		for (let x = 0; x < L.W; x++) for (const s of [-1, 1]) run(false, x, s);
	}
	sandbags(a, b, y, layers = 5) {
		const M = this.M, bag = geo$1("bag", () => new RoundedBoxGeometry(.58, .16, .34, 2, .06));
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .6)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
		for (let l = 0; l < layers; l++) for (let i = 0; i < n; i++) {
			const t = (i + .5 + l % 2 * .5) / n;
			if (t > 1) continue;
			_m.compose(V$1(a[0] + (b[0] - a[0]) * t, y + .08 + l * .15, a[1] + (b[1] - a[1]) * t), _q.setFromEuler(_e.set(0, yaw + Math.sin(i * 7.1 + l * 3.3) * .08, Math.sin(i * 3.7 + l) * .04)), _o);
			this.gb.add(bag, _m, M.sandbag, .8, {});
		}
		this.level.addBox(V$1(Math.min(a[0], b[0]) - .2, y, Math.min(a[1], b[1]) - .2), V$1(Math.max(a[0], b[0]) + .2, y + .15 * layers, Math.max(a[1], b[1]) + .2), { kind: "concrete" });
	}
	/** bulkhead lamp in a wire cage on a wall face; [nx, nz] points off the wall */
	bulkhead(x, y, z, nx, nz, lights, o = {}) {
		const M = this.M, f = this.F(x, y, z, Math.atan2(nx, nz));
		f.rbox(0, 0, .05, .34, .2, .1, .03, M.hvacDark);
		f.rbox(0, -.01, .12, .26, .14, .09, .04, M.lampWhite, { cast: false });
		for (const k of [
			-.08,
			0,
			.08
		]) f.pipe([
			V$1(k, .1, .06),
			V$1(k, .09, .19),
			V$1(k, -.09, .19),
			V$1(k, -.1, .06)
		], .006, M.galvanized, {
			cast: false,
			seg: 5
		});
		f.tube(V$1(0, .1, .03), V$1(0, .5, .03), .012, M.galvanized, {
			seg: 6,
			cast: false
		});
		lights.add("cage", V$1(x + nx * .24, y - .02, z + nz * .24), {
			dir: V$1(nx * .8, -.75, nz * .8),
			intensity: o.intensity ?? 46,
			range: o.range ?? 13,
			flicker: o.flicker
		});
	}
	/** a road flare still burning on the deck */
	flare(x, y, z, yaw, lights) {
		const f = this.F(x, y, z, yaw);
		f.cyl(0, .018, 0, .016, .26, this.M.plasticRed, {
			rx: PI$1 / 2,
			seg: 8,
			cast: false
		});
		f.cyl(0, .022, .15, .02, .05, this.M.lampRed, {
			rx: PI$1 / 2,
			seg: 8,
			cast: false
		});
		lights.add("emergency", V$1(x, y + .32, z), {
			dir: V$1(0, -1, 0),
			intensity: 9,
			range: 7,
			angle: 1.45,
			volMul: 1.6
		});
	}
	/** a body under a sheet, laid out on the roof */
	bagged(x, y, z, yaw, sheet = false) {
		const M = this.M, f = this.F(x, y, z, yaw), m = sheet ? M.linen : M.rubber;
		f.rbox(0, .12, .1, .5, .24, 1.25, .11, m);
		f.rbox(0, .13, -.62, .32, .24, .42, .11, m);
		f.rbox(0, .09, .82, .38, .18, .36, .08, m);
		if (sheet) f.box(0, .012, .05, .78, .014, 2, m, { cast: false });
		else f.box(0, .243, .05, .02, .006, 1.3, M.steel, { cast: false });
	}
};
var Sheet = class {
	constructor(size, height, material) {
		this.size = size;
		this.high = height;
		this.c = document.createElement("canvas");
		this.c.width = size;
		this.c.height = height;
		this.g = this.c.getContext("2d");
		this.x = this.y = this.row = 0;
		this.rects = /* @__PURE__ */ new Map();
		this.mat = material(this);
	}
	get tex() {
		if (!this._t) {
			this._t = new THREE.CanvasTexture(this.c);
			this._t.colorSpace = THREE.SRGBColorSpace;
			this._t.anisotropy = 8;
		}
		return this._t;
	}
	/** uv rectangle of a drawing, painted on first use */
	put(key, w, h, draw) {
		let r = this.rects.get(key);
		if (r) return r;
		if (this.x + w + 12 > this.size) {
			this.x = 0;
			this.y += this.row;
			this.row = 0;
		}
		if (this.y + h + 12 > this.high) {
			console.warn(`[hospital] art sheet full at "${key}"`);
			return this.rects.values().next().value;
		}
		const g = this.g;
		g.save();
		g.translate(this.x + 6, this.y + 6);
		g.beginPath();
		g.rect(-6, -6, w + 12, h + 12);
		g.clip();
		draw(g, w, h);
		g.restore();
		const S = this.size, T = this.high;
		r = {
			u0: (this.x + 6 + 1) / S,
			u1: (this.x + 6 + w - 1) / S,
			v0: 1 - (this.y + 6 + h - 1) / T,
			v1: 1 - (this.y + 6 + 1) / T
		};
		this.x += w + 12;
		this.row = Math.max(this.row, h + 12);
		this.rects.set(key, r);
		return r;
	}
};
var std = (p, o) => patchMaterial(new THREE.MeshStandardMaterial({
	metalness: 0,
	...p
}), o || {});
function artSheets(mats) {
	if (mats.artSheets) return mats.artSheets;
	return mats.artSheets = {
		print: new Sheet(2048, 3072, (s) => std({
			map: s.tex,
			roughness: .72
		})),
		lit: new Sheet(1024, 1024, (s) => std({
			color: 657930,
			map: s.tex,
			roughness: .18,
			emissive: 0xffffff,
			emissiveMap: s.tex,
			emissiveIntensity: 1.5
		})),
		ink: new Sheet(1024, 1536, (s) => std({
			map: s.tex,
			roughness: .5,
			transparent: true,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		}, { mapAlpha: true }))
	};
}
var rnd = (seed) => {
	let s = seed * 9301 + 49297;
	return () => (s = (s * 9301 + 49297) % 233280) / 233280;
};
var face = (g, px, wt = 600) => {
	g.font = `${wt} ${px}px Rajdhani, "Arial Narrow", Arial, sans-serif`;
};
var hand = (g, px, wt = 400) => {
	g.font = `${wt} ${px}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
};
var paper = (g, w, h, col = "#d9d4c4") => {
	g.fillStyle = col;
	g.fillRect(-6, -6, w + 12, h + 12);
};
/** stains, handling and fading so nothing looks freshly printed */
var age = (g, w, h, seed = 1, k = 1) => {
	const r = rnd(seed);
	for (let i = 0; i < 14 * k; i++) {
		const x = r() * w, y = r() * h, q = (.1 + r() * .35) * Math.max(w, h), a = g.createRadialGradient(x, y, 0, x, y, q);
		a.addColorStop(0, `rgba(58,44,22,${.03 + r() * .06})`);
		a.addColorStop(1, "rgba(58,44,22,0)");
		g.fillStyle = a;
		g.fillRect(-6, -6, w + 12, h + 12);
	}
	g.strokeStyle = "rgba(40,34,24,0.12)";
	for (let i = 0; i < 5 * k; i++) {
		g.lineWidth = 1 + r();
		g.beginPath();
		const x = r() * w, y = r() * h;
		g.moveTo(x, y);
		g.lineTo(x + (r() - .5) * w * .5, y + (r() - .5) * h * .5);
		g.stroke();
	}
};
var lines = (g, x, y, w, n, dy, seed, col = "rgba(40,40,44,0.6)", t = 2) => {
	const r = rnd(seed);
	g.fillStyle = col;
	for (let i = 0; i < n; i++) g.fillRect(x, y + i * dy, w * (i === n - 1 ? .5 : .8 + r() * .2), t);
};
var text = (g, s, x, y, col, max) => {
	g.fillStyle = col;
	g.fillText(s, x, y, max);
};
/** marker on a board: every word a little off the line */
var marker = (g, s, x, y, px, col, seed = 1) => {
	const r = rnd(seed + s.length * 7);
	hand(g, px);
	g.fillStyle = col;
	let cx = x;
	for (const word of s.split(" ")) {
		g.save();
		g.translate(cx, y + (r() - .5) * px * .12);
		g.rotate((r() - .5) * .05);
		g.fillText(word, 0, 0);
		g.restore();
		cx += g.measureText(word + " ").width;
	}
	return cx;
};
var cross = (g, x, y, s, col) => {
	g.fillStyle = col;
	g.fillRect(x - s / 2, y - s / 6, s, s / 3);
	g.fillRect(x - s / 6, y - s / 2, s / 3, s);
};
var pin = (g, x, y, col) => {
	g.fillStyle = "rgba(0,0,0,0.35)";
	g.beginPath();
	g.arc(x + 1.5, y + 2, 4, 0, 7);
	g.fill();
	g.fillStyle = col;
	g.beginPath();
	g.arc(x, y, 4, 0, 7);
	g.fill();
};
var board = (g, w, h) => {
	g.fillStyle = "#d6d9d6";
	g.fillRect(-6, -6, w + 12, h + 12);
	const r = rnd(5);
	for (let i = 0; i < 26; i++) {
		g.strokeStyle = `rgba(${90 + r() * 60},${100 + r() * 50},${120 + r() * 60},${.03 + r() * .05})`;
		g.lineWidth = 12 + r() * 30;
		g.beginPath();
		const x = r() * w, y = r() * h;
		g.moveTo(x, y);
		g.quadraticCurveTo(x + 60, y + 20, x + 130 * (r() - .3), y + 60 * (r() - .5));
		g.stroke();
	}
};
/** wall writing: several thinning passes with drips. pts in 0..1 */
var daub = (g, s, x, y, px, col, seed, drip = 1) => {
	const r = rnd(seed);
	g.textBaseline = "alphabetic";
	hand(g, px, 700);
	let cx = x;
	for (const ch of s) {
		const cw = g.measureText(ch).width;
		g.save();
		g.translate(cx, y + (r() - .5) * px * .13);
		g.rotate((r() - .5) * .12);
		g.lineJoin = "round";
		g.globalAlpha = .72 + r() * .28;
		g.fillStyle = g.strokeStyle = col;
		g.lineWidth = px * (.035 + r() * .045);
		g.fillText(ch, 0, 0);
		g.strokeText(ch, 0, 0);
		g.restore();
		if (ch !== " " && r() < .42 * drip) {
			const l = px * (.2 + r() * .9), dx = cx + cw * (.2 + r() * .6);
			g.globalAlpha = .7;
			g.strokeStyle = col;
			g.lineCap = "round";
			g.lineWidth = px * .035;
			g.beginPath();
			g.moveTo(dx, y - px * .1);
			g.lineTo(dx + (r() - .5) * 3, y + l);
			g.stroke();
			g.globalAlpha = 1;
		}
		cx += cw * .98;
	}
};
var strike = (g, x, y, w, col) => {
	g.strokeStyle = col;
	g.lineWidth = 4;
	g.beginPath();
	g.moveTo(x, y);
	g.lineTo(x + w * .5, y - 3);
	g.lineTo(x + w, y + 2);
	g.stroke();
};
var note = (g, x, y, w, h, rot, col, body, seed, title) => {
	g.save();
	g.translate(x, y);
	g.rotate(rot);
	g.fillStyle = "rgba(0,0,0,0.3)";
	g.fillRect(3, 4, w, h);
	g.fillStyle = col;
	g.fillRect(0, 0, w, h);
	if (title) {
		face(g, 13, 700);
		text(g, title, 7, 18, "#22282e", w - 14);
	}
	body ? body(g, w, h) : lines(g, 8, title ? 30 : 14, w - 16, Math.floor((h - (title ? 38 : 22)) / 9), 9, seed);
	pin(g, w / 2, 5, [
		"#a82a20",
		"#2b5f94",
		"#c8a024"
	][seed % 3]);
	g.restore();
};
var photo = (g, x, y, w, rot, seed, name, out) => {
	const r = rnd(seed);
	g.save();
	g.translate(x, y);
	g.rotate(rot);
	g.fillStyle = "rgba(0,0,0,0.3)";
	g.fillRect(3, 4, w, w * 1.25);
	g.fillStyle = "#d8d5cc";
	g.fillRect(0, 0, w, w * 1.25);
	const s = w - 10;
	g.fillStyle = [
		"#59646a",
		"#6a6256",
		"#4f5b52"
	][seed % 3];
	g.fillRect(5, 5, s, s);
	g.fillStyle = "#23272b";
	g.beginPath();
	g.ellipse(5 + s / 2, 5 + s, s * .4, s * .3, 0, Math.PI, 0);
	g.fill();
	g.fillStyle = [
		"#a58a76",
		"#8a6a55",
		"#b49a86"
	][Math.floor(r() * 3)];
	g.beginPath();
	g.ellipse(5 + s / 2, 5 + s * .45, s * .17, s * .23, 0, 0, 7);
	g.fill();
	g.fillStyle = [
		"#2a211b",
		"#4a3a2a",
		"#77706a"
	][Math.floor(r() * 3)];
	g.beginPath();
	g.ellipse(5 + s / 2, 5 + s * .32, s * .19, s * .15, 0, Math.PI, 0);
	g.fill();
	hand(g, w * .15);
	text(g, name, 6, w * 1.17, "#22262c", w - 12);
	if (out) {
		g.strokeStyle = "#a3201a";
		g.lineWidth = 4;
		g.beginPath();
		g.moveTo(6, 8);
		g.lineTo(w - 6, w - 4);
		g.moveTo(w - 8, 8);
		g.lineTo(8, w - 6);
		g.stroke();
	}
	g.restore();
};
var RED = "#8e1b14", INK = "#20304a", BLOOD = "#4a0806";
/** [sheet, pixel width, pixel height, draw] */
var ART = {
	hygiene: [
		"print",
		190,
		270,
		(g, w, h) => {
			paper(g, w, h, "#c9d8d6");
			g.fillStyle = "#1f5b62";
			g.fillRect(-6, -6, w + 12, 62);
			face(g, 30, 700);
			text(g, "CLEAN HANDS", 14, 28, "#e6efec", w - 28);
			face(g, 20);
			text(g, "SAVE LIVES", 14, 50, "#a9cfc9");
			for (let i = 0; i < 4; i++) {
				const y = 92 + i * 42;
				g.fillStyle = "#1f5b62";
				g.beginPath();
				g.arc(34, y, 14, 0, 7);
				g.fill();
				face(g, 20, 700);
				text(g, String(i + 1), 29, y + 7, "#e6efec");
				face(g, 17);
				text(g, [
					"WET",
					"SOAP 20 SECONDS",
					"RINSE",
					"DRY, THEN GEL"
				][i], 58, y + 6, "#1d3b40", w - 66);
			}
			age(g, w, h, 3);
		}
	],
	booster: [
		"print",
		190,
		270,
		(g, w, h) => {
			const q = g.createLinearGradient(0, 0, 0, h);
			q.addColorStop(0, "#dfe5e2");
			q.addColorStop(1, "#8fb0bd");
			g.fillStyle = q;
			g.fillRect(-6, -6, w + 12, h + 12);
			g.fillStyle = "#d6b04a";
			g.beginPath();
			g.arc(w * .68, 112, 42, 0, 7);
			g.fill();
			g.fillStyle = "#35607a";
			g.beginPath();
			g.moveTo(-6, 170);
			g.quadraticCurveTo(60, 120, 110, 160);
			g.quadraticCurveTo(150, 185, w + 6, 140);
			g.lineTo(w + 6, 215);
			g.lineTo(-6, 215);
			g.fill();
			face(g, 25, 700);
			text(g, "A HEALTHIER", 14, 34, "#1e4256");
			text(g, "TOMORROW", 14, 60, "#1e4256");
			g.fillStyle = "#17394c";
			g.fillRect(-6, 208, w + 12, 70);
			face(g, 16);
			text(g, "Free seasonal booster for all", 12, 229, "#d8e4e6", w - 24);
			text(g, "Halvard staff and families", 12, 246, "#d8e4e6", w - 24);
			face(g, 14, 700);
			text(g, "HALVARD BIOSCIENCES", 12, 265, "#d6b04a", w - 24);
			age(g, w, h, 8);
			marker(g, "LIARS", 30, 150, 48, "#9a1a14", 4);
		}
	],
	visiting: [
		"print",
		190,
		130,
		(g, w, h) => {
			paper(g, w, h);
			g.fillStyle = "#33506b";
			g.fillRect(-6, -6, w + 12, 36);
			face(g, 20, 700);
			text(g, "VISITING HOURS", 12, 22, "#e8e6dc");
			face(g, 18);
			text(g, "14:00 – 16:00", 12, 58, "#26323d");
			text(g, "18:30 – 20:00", 12, 80, "#26323d");
			face(g, 14);
			text(g, "Two visitors per bed, please.", 12, 104, "#4a5258", w - 24);
			age(g, w, h, 12);
			strike(g, 10, 54, 120, "#9a1a14");
			strike(g, 10, 76, 120, "#9a1a14");
			marker(g, "NONE", 128, 76, 24, "#9a1a14", 2);
		}
	],
	masks: [
		"print",
		190,
		130,
		(g, w, h) => {
			paper(g, w, h, "#c9a43a");
			face(g, 28, 700);
			text(g, "ISOLATION", 12, 32, "#1c1a14");
			face(g, 16, 700);
			text(g, "GOWN  ·  GLOVES  ·  MASK", 12, 56, "#1c1a14", w - 24);
			face(g, 15);
			text(g, "Report to the nurse in charge", 12, 82, "#2a2618", w - 24);
			text(g, "before you enter this ward.", 12, 99, "#2a2618", w - 24);
			g.strokeStyle = "#1c1a14";
			g.lineWidth = 4;
			g.strokeRect(4, 4, w - 8, h - 8);
			age(g, w, h, 17);
		}
	],
	firePlan: [
		"print",
		250,
		180,
		(g, w, h) => {
			paper(g, w, h, "#d9dad2");
			g.fillStyle = RED;
			g.fillRect(-6, -6, w + 12, 32);
			face(g, 18, 700);
			text(g, "FIRE PLAN  ·  LEVEL 2", 12, 19, "#eee9dd");
			g.strokeStyle = "#30383c";
			g.lineWidth = 3;
			g.strokeRect(16, 44, w - 32, h - 60);
			g.lineWidth = 2;
			g.beginPath();
			g.moveTo(16, 92);
			g.lineTo(w - 16, 92);
			g.moveTo(16, 112);
			g.lineTo(w - 16, 112);
			for (const x of [
				70,
				140,
				190
			]) {
				g.moveTo(x, 44);
				g.lineTo(x, 92);
				g.moveTo(x - 12, 112);
				g.lineTo(x - 12, h - 16);
			}
			g.stroke();
			g.strokeStyle = "#2e7d4a";
			g.lineWidth = 4;
			g.setLineDash([9, 6]);
			g.beginPath();
			g.moveTo(215, 102);
			g.lineTo(26, 102);
			g.stroke();
			g.setLineDash([]);
			g.fillStyle = "#b3241c";
			g.beginPath();
			g.arc(112, 102, 6, 0, 7);
			g.fill();
			age(g, w, h, 21);
		}
	],
	cork: [
		"print",
		470,
		300,
		(g, w, h) => {
			g.fillStyle = "#8a6a44";
			g.fillRect(-6, -6, w + 12, h + 12);
			const r = rnd(9);
			for (let i = 0; i < 2600; i++) {
				g.fillStyle = r() < .5 ? "rgba(60,40,20,0.28)" : "rgba(180,146,100,0.28)";
				g.fillRect(r() * w, r() * h, 2 + r() * 2, 2);
			}
			note(g, 18, 18, 104, 132, -.03, "#ded9ca", null, 3, "STAFF ROTA");
			note(g, 140, 26, 118, 84, .04, "#d8c96a", (q) => {
				marker(q, "WHO TOOK", 8, 32, 15, INK, 1);
				marker(q, "THE LAST", 8, 52, 15, INK, 2);
				marker(q, "ANTIVIRALS?", 8, 72, 15, RED, 3);
			}, 5);
			note(g, 276, 16, 172, 116, -.02, "#dcdcd4", null, 7, "MEMO: INFLUENZA CODING");
			note(g, 30, 166, 150, 112, .03, "#dcdcd4", (q, a, b) => {
				lines(q, 8, 30, a - 16, 5, 9, 4);
				q.strokeStyle = "#9a1a14";
				q.lineWidth = 3;
				q.strokeRect(6, 66, 92, 22);
				face(q, 15, 700);
				text(q, "DO NOT LOG", 14, 82, "#9a1a14");
				hand(q, 12);
				text(q, "— Marsh", 80, b - 8, INK);
			}, 8, "HALVARD STAFF ADMISSIONS");
			note(g, 200, 130, 92, 128, -.05, "#c7d4c2", null, 13, "UNION");
			photo(g, 312, 152, 72, .06, 4, "Ward A xmas");
			note(g, 398, 160, 58, 92, .05, "#dbb7a8", null, 14);
			age(g, w, h, 31);
		}
	],
	missing: [
		"print",
		430,
		300,
		(g, w, h) => {
			g.fillStyle = "#6d7276";
			g.fillRect(-6, -6, w + 12, h + 12);
			const N = [
				"Anna R.",
				"Joel",
				"Mrs. Pike",
				"Dana + Sam",
				"Theo, 9",
				"M. Keller",
				"Ruth",
				"Ivo",
				"Carl",
				"Nadia"
			];
			for (let i = 0; i < 10; i++) {
				const x = 12 + i % 5 * 83 + i * 37 % 11, y = 14 + Math.floor(i / 5) * 140 + i * 53 % 17;
				if (i % 4 === 2) note(g, x, y, 74, 104, (i * 29 % 13 - 6) * .014, "#dbd7c8", (q) => {
					face(q, 15, 700);
					text(q, "HAVE YOU", 6, 26, RED, 62);
					text(q, "SEEN HER?", 6, 42, RED, 62);
					lines(q, 6, 54, 60, 5, 9, i);
				}, i);
				else photo(g, x, y, 70, (i * 31 % 13 - 6) * .014, i + 2, N[i], i === 5 || i === 8);
			}
			age(g, w, h, 44);
		}
	],
	wardBoard: [
		"print",
		520,
		330,
		(g, w, h) => {
			board(g, w, h);
			face(g, 26, 700);
			text(g, "WARD A", 16, 32, INK);
			face(g, 16);
			text(g, "BED", 18, 60, "#4a5a6a");
			text(g, "PATIENT", 70, 60, "#4a5a6a");
			text(g, "TEMP", 226, 60, "#4a5a6a");
			text(g, "EMPLOYER", 300, 60, "#4a5a6a");
			text(g, "STATUS", 420, 60, "#4a5a6a");
			g.strokeStyle = "rgba(40,60,80,0.45)";
			g.lineWidth = 2;
			for (let i = 0; i < 7; i++) {
				g.beginPath();
				g.moveTo(12, 68 + i * 40);
				g.lineTo(w - 12, 68 + i * 40);
				g.stroke();
			}
			[
				[
					"1",
					"Keller M.",
					"40.9",
					"HALVARD",
					"moved"
				],
				[
					"2",
					"Osei B.",
					"41.2",
					"HALVARD",
					"awake?"
				],
				[
					"3",
					"Lindqvist",
					"41.0",
					"HALVARD",
					"RESTRAIN"
				],
				[
					"4",
					"Pike R.",
					"38.1",
					"—",
					"home"
				],
				[
					"5",
					"Hale D.",
					"41.4",
					"HALVARD",
					"no pulse"
				],
				[
					"5",
					"Hale D.",
					"29.0",
					"",
					"STANDING"
				]
			].forEach((q, i) => {
				const y = 96 + i * 40, bad = i === 2 || i === 5;
				marker(g, q[0], 22, y, 20, INK, i);
				marker(g, q[1], 68, y, 20, INK, i + 3);
				marker(g, q[2], 226, y, 20, bad ? RED : INK, i + 5);
				marker(g, q[3], 300, y, 19, q[3] === "HALVARD" ? RED : INK, i + 9);
				marker(g, q[4], 412, y, 19, bad || i === 4 ? RED : INK, i + 13);
			});
		}
	],
	erBoard: [
		"print",
		560,
		340,
		(g, w, h) => {
			board(g, w, h);
			g.fillStyle = "#2b4560";
			g.fillRect(-6, -6, w + 12, 40);
			face(g, 24, 700);
			text(g, "EMERGENCY  ·  TRIAGE", 16, 26, "#e4e8ea");
			g.strokeStyle = "rgba(40,60,80,0.45)";
			g.lineWidth = 2;
			for (const x of [150, 330]) {
				g.beginPath();
				g.moveTo(x, 44);
				g.lineTo(x, h - 8);
				g.stroke();
			}
			[
				[
					"Bay 1  Voss",
					"fever 41",
					"HALVARD"
				],
				[
					"Bay 2  Ruiz",
					"bite, L arm",
					"nurse!"
				],
				[
					"Bay 3  ----",
					"",
					""
				],
				[
					"Hall  x 11",
					"fever",
					"all HALVARD"
				],
				[
					"Hall  x 26",
					"bites",
					"who bit them?"
				]
			].forEach((q, i) => {
				const y = 74 + i * 38;
				marker(g, q[0], 14, y, 19, INK, i);
				marker(g, q[1], 162, y, 19, i === 1 || i === 4 ? RED : INK, i + 2);
				marker(g, q[2], 342, y, 19, RED, i + 4);
			});
			strike(g, 12, 68, 300, RED);
			strike(g, 12, 106, 300, RED);
			marker(g, "NO MORE BEDS", 20, 288, 34, RED, 5);
			marker(g, "send them UP", 300, 318, 24, INK, 8);
		}
	],
	orBoard: [
		"print",
		420,
		250,
		(g, w, h) => {
			board(g, w, h);
			face(g, 20, 700);
			text(g, "THEATRE LIST", 14, 26, INK);
			[
				[
					"07:30",
					"hip (R)",
					1
				],
				[
					"09:00",
					"appendix",
					1
				],
				[
					"10:15",
					"Halvard — biopsy",
					0
				],
				[
					"10:50",
					"Halvard — biopsy",
					0
				],
				[
					"11:20",
					"he woke up",
					2
				]
			].forEach((q, i) => {
				const y = 60 + i * 38;
				marker(g, q[0], 14, y, 20, INK, i);
				marker(g, q[1], 110, y, 20, q[2] === 2 ? RED : INK, i + 3);
				if (q[2] === 1) strike(g, 108, y - 6, 130, "#4a5a6a");
			});
		}
	],
	morgueBoard: [
		"print",
		420,
		280,
		(g, w, h) => {
			board(g, w, h);
			face(g, 20, 700);
			text(g, "COLD STORE", 14, 26, INK);
			marker(g, "capacity 24", 200, 26, 18, INK, 2);
			for (let i = 0; i < 14; i++) {
				const x = 20 + i % 7 * 54, y = 58 + Math.floor(i / 7) * 52;
				g.strokeStyle = INK;
				g.lineWidth = 4;
				for (let k = 0; k < 4; k++) {
					g.beginPath();
					g.moveTo(x + k * 9, y);
					g.lineTo(x + k * 9 + 2, y + 34);
					g.stroke();
				}
				g.beginPath();
				g.moveTo(x - 6, y + 28);
				g.lineTo(x + 36, y + 6);
				g.stroke();
			}
			marker(g, "FULL. use the corridor", 18, 188, 24, RED, 3);
			marker(g, "drawer 7 knocks", 18, 224, 24, INK, 6);
			marker(g, "DO NOT OPEN 7", 18, 262, 28, RED, 9);
		}
	],
	evidence: [
		"print",
		640,
		380,
		(g, w, h) => {
			g.fillStyle = "#7d5f3d";
			g.fillRect(-6, -6, w + 12, h + 12);
			const r = rnd(19);
			for (let i = 0; i < 3600; i++) {
				g.fillStyle = r() < .5 ? "rgba(50,32,16,0.3)" : "rgba(170,136,92,0.25)";
				g.fillRect(r() * w, r() * h, 2 + r() * 2, 2);
			}
			const P = [
				[
					24,
					26,
					"Voss"
				],
				[
					120,
					18,
					"Osei"
				],
				[
					218,
					30,
					"Keller"
				],
				[
					24,
					150,
					"Lindqvist"
				],
				[
					122,
					158,
					"Hale"
				],
				[
					220,
					152,
					"Marr"
				]
			];
			P.forEach(([x, y, n], i) => photo(g, x, y, 76, (i * 31 % 13 - 6) * .012, i + 7, n, i !== 5));
			note(g, 420, 20, 196, 130, .02, "#dedacb", (q, a) => {
				lines(q, 10, 34, a - 20, 4, 11, 5);
				q.fillStyle = "rgba(226,190,60,0.55)";
				q.fillRect(8, 52, a - 30, 14);
				q.strokeStyle = RED;
				q.lineWidth = 3;
				q.strokeRect(8, 88, 138, 26);
				face(q, 16, 700);
				text(q, "HALVARD STAFF PLAN", 14, 106, RED, 126);
			}, 3, "FIRST ADMISSIONS");
			note(g, 436, 176, 178, 92, -.03, "#d9cc72", (q) => {
				marker(q, "all from the", 10, 34, 18, INK, 1);
				marker(q, "SAME SHIFT", 10, 60, 22, RED, 2);
			}, 6);
			note(g, 318, 260, 104, 100, .05, "#dedacb", null, 9, "BOOSTER LOT 09");
			marker(g, "MARSH", 456, 336, 44, "#e6e0d0", 4);
			g.strokeStyle = "#a3201a";
			g.lineWidth = 3;
			g.beginPath();
			for (const [x, y] of P) {
				g.moveTo(x + 38, y + 6);
				g.lineTo(370, 266);
			}
			g.moveTo(370, 266);
			g.lineTo(520, 320);
			g.moveTo(516, 26);
			g.lineTo(370, 266);
			g.stroke();
			g.strokeStyle = "#a3201a";
			g.lineWidth = 4;
			g.beginPath();
			g.ellipse(526, 322, 88, 30, -.05, 0, 7);
			g.stroke();
			age(g, w, h, 51);
		}
	],
	directory: [
		"print",
		330,
		470,
		(g, w, h) => {
			g.fillStyle = "#22313f";
			g.fillRect(-6, -6, w + 12, h + 12);
			cross(g, 40, 44, 40, "#c8b27a");
			face(g, 34, 700);
			text(g, "ST. ALDRIC", 74, 42, "#e6e3d6");
			face(g, 18);
			text(g, "GENERAL HOSPITAL", 75, 64, "#a9b4ba");
			g.fillStyle = "#c8b27a";
			g.fillRect(20, 84, w - 40, 3);
			[
				[
					"3",
					"Roof  ·  Helipad",
					"Staff only"
				],
				[
					"2",
					"Wards A – B",
					"Theatres  ·  Records"
				],
				[
					"1",
					"Emergency  ·  Admitting",
					"Reception"
				],
				[
					"B",
					"Plant  ·  Mortuary",
					"Staff only"
				]
			].forEach((q, i) => {
				const y = 118 + i * 86;
				g.fillStyle = "#c8b27a";
				g.fillRect(20, y - 14, 50, 56);
				face(g, 44, 700);
				text(g, q[0], 34, y + 30, "#22313f");
				face(g, 25, 700);
				text(g, q[1], 86, y + 10, "#e6e3d6", w - 100);
				face(g, 19);
				text(g, q[2], 86, y + 34, "#a9b4ba", w - 100);
			});
			age(g, w, h, 61);
		}
	],
	donors: [
		"print",
		300,
		210,
		(g, w, h) => {
			const q = g.createLinearGradient(0, 0, w, h);
			q.addColorStop(0, "#8a7038");
			q.addColorStop(.5, "#b89a58");
			q.addColorStop(1, "#75602f");
			g.fillStyle = q;
			g.fillRect(-6, -6, w + 12, h + 12);
			face(g, 22, 700);
			text(g, "THE HALVARD WING", 20, 38, "#2a210f");
			face(g, 16);
			text(g, "Given to the people of the county", 20, 64, "#2a210f", w - 40);
			text(g, "by Halvard Biosciences", 20, 84, "#2a210f", w - 40);
			lines(g, 20, 104, w - 40, 7, 13, 3, "rgba(42,33,15,0.55)", 3);
			g.strokeStyle = "#4a3a1a";
			g.lineWidth = 4;
			g.strokeRect(8, 8, w - 16, h - 16);
		}
	],
	founder: [
		"print",
		250,
		320,
		(g, w, h) => {
			const q = g.createRadialGradient(w / 2, h * .4, 10, w / 2, h * .45, h * .7);
			q.addColorStop(0, "#6a5638");
			q.addColorStop(1, "#1b1610");
			g.fillStyle = q;
			g.fillRect(-6, -6, w + 12, h + 12);
			g.fillStyle = "#12151a";
			g.beginPath();
			g.moveTo(20, h + 6);
			g.quadraticCurveTo(40, h * .62, w / 2, h * .6);
			g.quadraticCurveTo(w - 40, h * .62, w - 20, h + 6);
			g.fill();
			g.fillStyle = "#cfc8b4";
			g.beginPath();
			g.moveTo(w / 2 - 22, h * .6);
			g.lineTo(w / 2 + 22, h * .6);
			g.lineTo(w / 2, h * .8);
			g.fill();
			g.fillStyle = "#a07e60";
			g.beginPath();
			g.ellipse(w / 2, h * .4, 42, 56, 0, 0, 7);
			g.fill();
			g.fillStyle = "rgba(40,24,14,0.45)";
			g.beginPath();
			g.ellipse(w / 2 + 18, h * .41, 26, 54, 0, 0, 7);
			g.fill();
			g.fillStyle = "#8f8a80";
			g.beginPath();
			g.ellipse(w / 2, h * .27, 45, 26, 0, Math.PI, 0);
			g.fill();
			g.beginPath();
			g.ellipse(w / 2, h * .52, 26, 14, 0, 0, Math.PI);
			g.fill();
			g.fillStyle = "#1c130d";
			for (const k of [-16, 16]) {
				g.beginPath();
				g.ellipse(w / 2 + k, h * .385, 7, 4, 0, 0, 7);
				g.fill();
			}
			age(g, w, h, 71, 2);
		}
	],
	banner: [
		"print",
		200,
		560,
		(g, w, h) => {
			g.fillStyle = "#26475a";
			g.fillRect(-6, -6, w + 12, h + 12);
			g.fillStyle = "#c8b27a";
			g.fillRect(-6, h - 60, w + 12, 8);
			cross(g, w / 2, 90, 100, "#d8d2c0");
			face(g, 46, 700);
			g.textAlign = "center";
			text(g, "ST. ALDRIC", w / 2, 220, "#e2ddcc", w - 16);
			face(g, 27);
			[
				"Caring",
				"for the",
				"county",
				"since 1931"
			].forEach((s, i) => text(g, s, w / 2, 290 + i * 38, "#a9bcc4"));
			g.textAlign = "left";
			age(g, w, h, 81, 2);
		}
	],
	livery: [
		"print",
		520,
		130,
		(g, w, h) => {
			paper(g, w, h, "#cdccc2");
			for (let i = 0; i < 16; i++) {
				g.fillStyle = i % 2 ? "#b8461a" : "#c9a52a";
				g.fillRect(i * 33 - 6, 88, 33, 24);
				g.fillStyle = i % 2 ? "#c9a52a" : "#b8461a";
				g.fillRect(i * 33 - 6, 112, 33, 24);
			}
			face(g, 54, 700);
			text(g, "AMBULANCE", 20, 54, "#a3301a");
			face(g, 21);
			text(g, "ST. ALDRIC GENERAL HOSPITAL", 22, 78, "#26384a");
			cross(g, 460, 44, 62, "#1f4c86");
			age(g, w, h, 91, 2);
		}
	],
	clock: [
		"print",
		120,
		120,
		(g, w) => {
			paper(g, w, w, "#d8d6cc");
			g.strokeStyle = "#1a1c1e";
			g.lineWidth = 3;
			for (let i = 0; i < 12; i++) {
				const a = i * Math.PI / 6;
				g.beginPath();
				g.moveTo(60 + Math.sin(a) * 44, 60 - Math.cos(a) * 44);
				g.lineTo(60 + Math.sin(a) * 52, 60 - Math.cos(a) * 52);
				g.stroke();
			}
			g.lineCap = "round";
			g.lineWidth = 6;
			g.beginPath();
			g.moveTo(60, 60);
			g.lineTo(60 + Math.sin(1.72) * 28, 60 - Math.cos(1.72) * 28);
			g.stroke();
			g.lineWidth = 4;
			g.beginPath();
			g.moveTo(60, 60);
			g.lineTo(60 + Math.sin(1.78) * 42, 60 - Math.cos(1.78) * 42);
			g.stroke();
		}
	],
	outlets: [
		"print",
		330,
		60,
		(g, w, h) => {
			g.fillStyle = "#b9bcb8";
			g.fillRect(-6, -6, w + 12, h + 12);
			[
				["O2", "#d9dad4"],
				["AIR", "#20242a"],
				["VAC", "#c8a62a"],
				["N2O", "#2a5a94"]
			].forEach(([s, c], i) => {
				const x = 34 + i * 52;
				g.fillStyle = c;
				g.beginPath();
				g.arc(x, 26, 17, 0, 7);
				g.fill();
				g.fillStyle = "#5a5e60";
				g.beginPath();
				g.arc(x, 26, 8, 0, 7);
				g.fill();
				g.fillStyle = "#101214";
				g.beginPath();
				g.arc(x, 26, 4, 0, 7);
				g.fill();
				face(g, 13, 700);
				text(g, s, x - 10, 56, "#22282c");
			});
			for (let i = 0; i < 3; i++) {
				const x = 232 + i * 32;
				g.fillStyle = i === 2 ? "#a83020" : "#dcdcd4";
				g.fillRect(x, 10, 26, 32);
				g.fillStyle = "#22262a";
				for (const [a, b] of [
					[7, 10],
					[16, 10],
					[11, 21]
				]) g.fillRect(x + a, 10 + b, 4, 5);
			}
		}
	],
	biohazard: [
		"print",
		150,
		150,
		(g, w, h) => {
			paper(g, w, h, "#c79a1c");
			g.strokeStyle = "#17150e";
			g.lineWidth = 9;
			for (let i = 0; i < 3; i++) {
				const a = i * 2.0944 - Math.PI / 2;
				g.beginPath();
				g.arc(75 + Math.cos(a) * 21, 66 + Math.sin(a) * 21, 23, a + .62, a - .62);
				g.stroke();
			}
			g.lineWidth = 5;
			g.beginPath();
			g.arc(75, 66, 17, 0, 7);
			g.stroke();
			face(g, 21, 700);
			g.textAlign = "center";
			text(g, "BIOHAZARD", 75, 138, "#17150e", 132);
			g.textAlign = "left";
			age(g, w, h, 23);
		}
	],
	halvardCrate: [
		"print",
		260,
		120,
		(g, w, h) => {
			paper(g, w, h, "#d4d2c8");
			face(g, 34, 700);
			text(g, "HALVARD", 14, 40, "#17394c");
			face(g, 16);
			text(g, "BIOSCIENCES  ·  TRIAL MATERIAL", 15, 62, "#17394c", w - 28);
			g.fillStyle = RED;
			g.fillRect(14, 74, 160, 30);
			face(g, 19, 700);
			text(g, "LOT 09 — KEEP COLD", 22, 96, "#eee6d8", 146);
			for (let i = 0; i < 18; i++) {
				g.fillStyle = "#17191b";
				g.fillRect(186 + i * 3.4, 74, 1 + i * 7 % 3, 30);
			}
			age(g, w, h, 29);
		}
	],
	exit: [
		"lit",
		240,
		90,
		(g, w, h) => {
			g.fillStyle = "#0e5a2c";
			g.fillRect(-6, -6, w + 12, h + 12);
			face(g, 74, 700);
			text(g, "EXIT", 84, 70, "#d8f0dc");
			g.fillStyle = "#d8f0dc";
			g.beginPath();
			g.moveTo(16, 45);
			g.lineTo(44, 20);
			g.lineTo(44, 36);
			g.lineTo(70, 36);
			g.lineTo(70, 54);
			g.lineTo(44, 54);
			g.lineTo(44, 70);
			g.fill();
		}
	],
	tv: [
		"lit",
		400,
		230,
		(g, w, h) => {
			g.fillStyle = "#101a2a";
			g.fillRect(-6, -6, w + 12, h + 12);
			g.fillStyle = "#7a1510";
			g.fillRect(-6, 26, w + 12, 44);
			face(g, 32, 700);
			text(g, "EMERGENCY BROADCAST", 18, 59, "#d8d0c4", w - 36);
			face(g, 23);
			[
				"STAY INDOORS. DO NOT TRAVEL TO",
				"HOSPITALS. ST. ALDRIC GENERAL IS",
				"CLOSED TO NEW PATIENTS."
			].forEach((s, i) => text(g, s, 18, 106 + i * 30, "#9fb4c4", w - 36));
			g.fillStyle = "#203248";
			g.fillRect(-6, 194, w + 12, 50);
			face(g, 18);
			text(g, "COUNTY EMERGENCY MANAGEMENT  ·  REPEATING", 18, 216, "#7d95a8", w - 36);
			g.fillStyle = "rgba(0,0,0,0.22)";
			for (let y = 0; y < h; y += 4) g.fillRect(-6, y, w + 12, 1.5);
		}
	],
	vitals: [
		"lit",
		200,
		150,
		(g, w, h) => {
			g.fillStyle = "#04080a";
			g.fillRect(-6, -6, w + 12, h + 12);
			g.lineWidth = 2.5;
			g.strokeStyle = "#2fae5c";
			g.beginPath();
			g.moveTo(6, 40);
			g.lineTo(132, 40);
			g.stroke();
			g.strokeStyle = "#3f9ab0";
			g.beginPath();
			g.moveTo(6, 84);
			for (let x = 6; x < 132; x += 3) g.lineTo(x, 84 + Math.sin(x * .02) * 2);
			g.stroke();
			g.strokeStyle = "#b09a30";
			g.beginPath();
			g.moveTo(6, 124);
			g.lineTo(132, 124);
			g.stroke();
			face(g, 38, 700);
			text(g, "--", 146, 50, "#2fae5c");
			text(g, "29", 146, 96, "#3f9ab0");
			face(g, 20, 700);
			text(g, "ASYST", 142, 132, "#c03020");
		}
	],
	vitalsLive: [
		"lit",
		200,
		150,
		(g, w, h) => {
			g.fillStyle = "#04080a";
			g.fillRect(-6, -6, w + 12, h + 12);
			g.lineWidth = 2.5;
			g.strokeStyle = "#2fae5c";
			g.beginPath();
			g.moveTo(6, 44);
			for (let k = 0; k < 3; k++) {
				const x = 10 + k * 42;
				g.lineTo(x + 12, 44);
				g.lineTo(x + 17, 50);
				g.lineTo(x + 21, 12);
				g.lineTo(x + 26, 56);
				g.lineTo(x + 30, 44);
				g.lineTo(x + 36, 38);
				g.lineTo(x + 41, 44);
			}
			g.stroke();
			g.strokeStyle = "#3f9ab0";
			g.beginPath();
			for (let x = 6; x < 132; x += 3) g[x === 6 ? "moveTo" : "lineTo"](x, 88 - Math.abs(Math.sin(x * .07)) * 14);
			g.stroke();
			face(g, 38, 700);
			text(g, "14", 146, 50, "#2fae5c");
			text(g, "31", 146, 96, "#3f9ab0");
			face(g, 17, 700);
			text(g, "NO LEADS?", 8, 134, "#b09a30");
		}
	],
	xray: [
		"lit",
		300,
		210,
		(g, w, h) => {
			g.fillStyle = "#c2d2dc";
			g.fillRect(-6, -6, w + 12, h + 12);
			for (let k = 0; k < 2; k++) {
				g.save();
				g.translate(16 + k * 142, 12);
				g.fillStyle = "#0b1218";
				g.fillRect(0, 0, 126, 186);
				g.strokeStyle = "rgba(168,196,212,0.75)";
				g.lineCap = "round";
				g.lineWidth = 9;
				g.beginPath();
				g.moveTo(63, 14);
				g.lineTo(63, 172);
				g.stroke();
				g.lineWidth = 4;
				for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
					g.beginPath();
					g.moveTo(63, 34 + i * 14);
					g.bezierCurveTo(63 + s * 34, 24 + i * 14, 63 + s * 54, 44 + i * 14, 63 + s * (30 + (k && i > 4 ? 14 : 0)), 60 + i * 13);
					g.stroke();
				}
				g.fillStyle = "rgba(150,180,196,0.4)";
				g.beginPath();
				g.ellipse(74, 98, 20, 26, .4, 0, 7);
				g.fill();
				if (k) {
					g.fillStyle = "rgba(214,232,240,0.55)";
					for (const [x, y, q] of [
						[
							34,
							70,
							12
						],
						[
							88,
							60,
							9
						],
						[
							42,
							118,
							14
						],
						[
							92,
							122,
							11
						],
						[
							30,
							96,
							7
						]
					]) {
						g.beginPath();
						g.arc(x, y, q, 0, 7);
						g.fill();
					}
				}
				face(g, 13, 700);
				text(g, k ? "DAY 3" : "DAY 1", 8, 180, "#a8c4d4");
				g.restore();
			}
		}
	],
	lightbox: [
		"lit",
		330,
		80,
		(g, w, h) => {
			g.fillStyle = "#7d1610";
			g.fillRect(-6, -6, w + 12, h + 12);
			face(g, 62, 700);
			text(g, "EMERGENCY", 16, 61, "#e8dccb", w - 32);
		}
	],
	sick: [
		"ink",
		620,
		210,
		(g) => {
			daub(g, "THEY CAME IN SICK", 10, 70, 58, BLOOD, 3);
			daub(g, "THEY WERE SENT", 60, 158, 58, BLOOD, 7);
		}
	],
	quiet: [
		"ink",
		420,
		200,
		(g) => {
			daub(g, "QUIET", 14, 84, 88, BLOOD, 11);
			daub(g, "it hears you", 40, 158, 44, BLOOD, 13, .4);
		}
	],
	exitUp: [
		"ink",
		420,
		180,
		(g) => {
			daub(g, "ROOF", 20, 80, 76, "#7d2413", 21, .5);
			g.strokeStyle = "#7d2413";
			g.lineWidth = 13;
			g.lineCap = "round";
			g.beginPath();
			g.moveTo(300, 140);
			g.lineTo(300, 30);
			g.moveTo(262, 66);
			g.lineTo(300, 26);
			g.lineTo(340, 68);
			g.stroke();
			daub(g, "helicopter", 20, 140, 36, "#7d2413", 25, .2);
		}
	],
	noGo: [
		"ink",
		420,
		210,
		(g) => {
			g.strokeStyle = "#a3301a";
			g.lineWidth = 20;
			g.lineCap = "round";
			g.globalAlpha = .85;
			g.beginPath();
			g.moveTo(24, 24);
			g.lineTo(150, 170);
			g.moveTo(146, 20);
			g.lineTo(22, 176);
			g.stroke();
			g.globalAlpha = 1;
			daub(g, "WARD B", 176, 86, 52, "#a3301a", 31, .6);
			daub(g, "is theirs", 180, 156, 42, "#a3301a", 33, .6);
		}
	],
	tally: [
		"ink",
		340,
		130,
		(g) => {
			g.strokeStyle = "rgba(30,24,20,0.8)";
			g.lineCap = "round";
			for (let i = 0; i < 9; i++) {
				const x = 14 + i % 5 * 64, y = 12 + Math.floor(i / 5) * 58;
				g.lineWidth = 3.5;
				const n = i === 8 ? 3 : 4;
				for (let k = 0; k < n; k++) {
					g.beginPath();
					g.moveTo(x + k * 10, y + k % 2 * 3);
					g.lineTo(x + k * 10 + 2, y + 40);
					g.stroke();
				}
				if (n === 4) {
					g.beginPath();
					g.moveTo(x - 6, y + 34);
					g.lineTo(x + 40, y + 8);
					g.stroke();
				}
			}
		}
	],
	handSmear: [
		"ink",
		190,
		300,
		(g, w, h) => {
			const r = rnd(41);
			for (let k = 0; k < 5; k++) {
				const x = 34 + k * 28;
				g.strokeStyle = BLOOD;
				g.lineCap = "round";
				g.globalAlpha = .85;
				g.lineWidth = 17 - Math.abs(k - 2) * 2;
				g.beginPath();
				g.moveTo(x, 44 + Math.abs(k - 2) * 12);
				g.lineTo(x + 2, 100);
				g.stroke();
				for (let q = 0; q < 6; q++) {
					g.globalAlpha = .5 - q * .07;
					g.lineWidth = 12 - q * 1.5;
					g.beginPath();
					g.moveTo(x + 2 + q * 2, 100 + q * 28);
					g.lineTo(x + 4 + q * 2 + (r() - .5) * 5, 130 + q * 28);
					g.stroke();
				}
			}
			g.globalAlpha = .8;
			g.fillStyle = BLOOD;
			g.beginPath();
			g.ellipse(92, 116, 44, 34, 0, 0, 7);
			g.fill();
			g.globalAlpha = 1;
		}
	]
};
/** a printed door plate or wall label with the given text */
var label = (s, o = {}) => [
	"print",
	o.pw || 256,
	o.ph || 64,
	(g, w, h) => {
		paper(g, w, h, o.bg || "#d6d5cb");
		if (o.bar) {
			g.fillStyle = o.bar;
			g.fillRect(-6, -6, 18, h + 12);
		}
		let px = h * .62;
		face(g, px, 700);
		const x = o.bar ? 26 : 12, max = w - x - 10;
		while (g.measureText(s).width > max && px > 10) {
			px -= 2;
			face(g, px, 700);
		}
		g.textBaseline = "middle";
		text(g, s, x, h / 2 + 2, o.fg || "#1d3550");
		g.textBaseline = "alphabetic";
		age(g, w, h, s.length + 2, .6);
	}
];
// src/world/wardprops.js
var V = (x, y, z) => new THREE.Vector3(x, y, z);
var PI = Math.PI;
var G = {};
var geo = (k, f) => G[k] || (G[k] = f());
var DOOR_H = 2.6;
var WardKit = class extends RoofKit {
	/** a drawing from wardart.js on a plane of width w (height follows), centred at the local point of frame f, facing +z */
	art(f, key, x, y, z, w, o = {}) {
		const [sheet, pw, ph, draw] = typeof key === "string" ? ART[key] : key, S = artSheets(this.M)[sheet];
		const id = typeof key === "string" ? key : o.id, r = S.put(id, pw, ph, draw), h = o.h || w * ph / pw;
		const g = geo("art_" + sheet + id, () => {
			const p = new THREE.PlaneGeometry(1, 1), u = p.attributes.uv;
			for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) ? r.u1 : r.u0, u.getY(i) ? r.v1 : r.v0);
			return p;
		});
		this.gb.add(g, new THREE.Matrix4().multiplyMatrices(f.m, f._lm(x, y, z, w, h, 1, o.rx, o.ry, o.rz)), S.mat, 1, {
			keepUV: true,
			cast: false
		});
		return h;
	}
	plate(f, s, x, y, z, w, o = {}) {
		const h = o.h || w / 4, k = 256 / w;
		this.art(f, label(s, {
			ph: Math.round(h * k),
			...o
		}), x, y, z, w, {
			id: "lb_" + s + (o.bg || ""),
			h,
			ry: o.ry
		});
	}
	/** poster or notice on a wall, thumb-tacked: a hair off the wall and slightly crooked */
	poster(x, y, z, yaw, key, w, o = {}) {
		const f = this.F(x, y, z, yaw), a = o.tilt ?? Math.sin(x * 7.3 + z * 3.1) * .025;
		this.art(f, key, 0, 0, .012, w, { rz: a });
	}
	/** framed board: whiteboard, cork, evidence wall */
	board(x, y, z, yaw, key, w, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), h = w * ART[key][2] / ART[key][1], m = o.frame || M.steel;
		f.box(0, 0, .012, w, h, .02, M.plasticBlack, { cast: false });
		this.art(f, key, 0, 0, .024, w);
		for (const s of [-1, 1]) {
			f.box(s * (w / 2 + .012), 0, .018, .03, h + .05, .034, m);
			f.box(0, s * (h / 2 + .012), .018, w + .05, .03, .034, m);
		}
		if (o.tray) {
			f.box(0, -h / 2 - .03, .05, w * .7, .012, .08, m);
			for (let i = 0; i < 3; i++) f.cyl(-.2 + i * .16, -h / 2 - .016, .05, .009, .12, [
				M.plasticRed,
				M.plasticBlue,
				M.plasticBlack
			][i], {
				rz: PI / 2,
				seg: 8,
				cast: false
			});
			f.rbox(.32, -h / 2 - .008, .05, .13, .035, .05, .01, M.plasticBlack, { cast: false });
		}
	}
	/** writing on a wall */
	scrawl(x, y, z, yaw, key, w) {
		this.art(this.F(x, y, z, yaw), key, 0, 0, .008, w);
	}
	/**
	* dress a door run [x0, z0, x1, z1, f] of the map: painted steel frame and architraves, a glazed
	* transom, the leaves folded back into the depth of the wall. o.kind: ward | steel | none;
	* o.into: +1 / -1, the side the leaves swing to; o.name: plate text; o.lean: leaf index torn off one hinge
	*/
	door(d, y, o = {}) {
		const M = this.M, alongX = d[1] === d[3], w = alongX ? d[2] - d[0] + 1 : d[3] - d[1] + 1, kind = o.kind || "ward", steel = kind === "steel";
		const f = this.F((d[0] + d[2] + 1) / 2, y, (d[1] + d[3] + 1) / 2, alongX ? 0 : PI / 2), fm = steel ? M.painted.gray : M.painted.cream, dir = o.into || 1;
		for (const s of [-1, 1]) {
			f.box(s * (w / 2 - .015), DOOR_H / 2, 0, .03, DOOR_H, 1.04, fm);
			f.box(s * (w / 2 - .04), 1.15, -dir * .3, .03, 2.3, .05, fm);
			for (const z of [-1, 1]) f.rbox(s * (w / 2 + .035), 1.33, z * .512, .11, 2.7, .03, .008, fm);
			for (const z of [-1, 1]) f.box(s * (w / 2 + .035), .09, z * .53, .115, .18, .012, M.stainless, { cast: false });
		}
		f.box(0, 2.585, 0, w, .03, 1.04, fm);
		for (const z of [-1, 1]) f.rbox(0, 2.6350000000000002, z * .512, w + .18, .11, .03, .008, fm);
		f.box(0, 2.3, -dir * .3, w, .07, .09, fm);
		f.box(0, 2.45, -dir * .3, w - .06, .24, .012, M.glassWired, {
			cast: false,
			tile: .25
		});
		for (let i = 1; i < w; i++) f.box(-w / 2 + i, 2.45, -dir * .3, .04, .26, .05, fm);
		f.box(0, .004, 0, w, .008, .16, M.stainless, { cast: false });
		if (kind === "none") return f;
		const lw = Math.min(w / 2 - .04, 1.42), skin = steel ? o.mat || M.painted.teal : o.mat || M.laminate;
		for (const s of [-1, 1]) {
			const torn = o.lean === (s > 0 ? 1 : 0), hx = s * (w / 2 - .085), hz = -dir * .27;
			const c = f.world(hx, torn ? -.02 : 0, hz), q = this.F(c.x, c.y, c.z, f.yaw + (dir > 0 ? -PI / 2 : PI / 2) + (dir > 0 ? -s : s) * (torn ? -.12 : .02), torn ? .05 : 0), k = dir > 0 ? s : -s;
			q.rbox(lw / 2, 1.12, 0, lw, 2.22, .045, .006, skin);
			for (const side of [-1, 1]) {
				const z = side * .0245;
				q.box(lw / 2, .2, z, lw - .05, .34, .004, M.stainless, { cast: false });
				if (steel) {
					q.box(lw / 2, 1.75, z, .5, .42, .006, M.painted.gray, { cast: false });
					for (let i = 0; i < 6; i++) q.box(lw / 2, 1.6 + i * .06, z + side * .006, .44, .03, .008, M.darkSteel, {
						rx: side * .5,
						cast: false
					});
				} else {
					q.box(lw / 2 + lw * .16, 1.5, z, .3, .72, .008, M.plasticBlack, { cast: false });
					q.box(lw / 2 + lw * .16, 1.5, z + side * .005, .24, .66, .003, M.glassWired, {
						cast: false,
						tile: .25
					});
				}
				q.box(lw - .1, 1.08, z, .09, .32, .004, M.stainless, { cast: false });
				q.pipe([
					V(lw - .1, .96, z),
					V(lw - .1, .96, z + side * .045),
					V(lw - .1, 1.2, z + side * .045),
					V(lw - .1, 1.2, z)
				], .009, M.chrome, { cast: false });
			}
			for (const hy of [
				.25,
				1.12,
				2
			]) q.cyl(-.006, hy, k * .02, .012, .11, M.steel, {
				seg: 8,
				cast: false
			});
			if (!torn) {
				q.rbox(.2, 2.16, k * .05, .26, .06, .06, .01, M.steel);
				q.pipe([
					V(.28, 2.18, k * .07),
					V(.1, 2.2, k * .2),
					V(-.02, 2.24, k * .05)
				], .008, M.steel, { cast: false });
			}
		}
		if (o.name) for (const z of o.nameSide ? [o.nameSide] : [-1, 1]) this.plate(f, o.name, z * (w / 2 + .5), 1.62, z * .506, .62, {
			h: .15,
			bar: "#5f7660",
			ry: z < 0 ? PI : 0
		});
		return f;
	}
	/** crash rail along an x-run of wall at height of the ward corridors, broken at every door in the list */
	railRun(z, x0, x1, y, n, doors, f) {
		const gaps = doors.filter((d) => d[4] === f && d[1] === d[3] && d[1] === (n > 0 ? z - 1 : z)).map((d) => [d[0] - .14, d[2] + 1.14]).sort((a, b) => a[0] - b[0]);
		let x = x0;
		for (const [a, b] of [...gaps, [x1, x1]]) {
			if (a - x > .3) this.bumperRail([x, z + n * .04], [a, z + n * .04], y, [0, n]);
			x = Math.max(x, b);
		}
	}
	/** medical supply unit behind a bed: gas outlets, sockets, reading lamp, call handset, monitor arm, bed card. o.lit: lamp on; o.monitor: art key or null */
	headwall(x, y, z, yaw, n, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 1.42, .035, 1.9, .26, .07, .015, M.plasticCream);
		f.box(0, 1.56, .05, 1.9, .02, .1, M.stainless);
		f.box(0, 1.285, .04, 1.9, .016, .085, M.stainless);
		this.art(f, "outlets", -.22, 1.42, .072, 1.05);
		f.rbox(.62, 1.42, .085, .3, .16, .03, .01, M.plasticWhite, { cast: false });
		f.pipe([
			V(.62, 1.36, .1),
			V(.6, 1, .13),
			V(.42, .86, .2),
			V(.36, .92, .3)
		], .006, M.plasticBlack, {
			cast: false,
			seg: 5
		});
		f.rbox(.36, .93, .32, .05, .035, .13, .012, M.plasticRed, { cast: false });
		f.cyl(-.8, 1.18, .11, .055, .17, M.ivBag, {
			seg: 14,
			cast: false
		});
		f.cyl(-.8, 1.275, .11, .058, .025, M.plasticBlue, {
			seg: 14,
			cast: false
		});
		f.cyl(-.64, 1.33, .1, .014, .16, M.ivBag, {
			seg: 8,
			cast: false
		});
		f.cyl(-.64, 1.23, .1, .02, .05, M.plasticWhite, {
			seg: 10,
			cast: false
		});
		f.pipe([
			V(.25, 1.95, .02),
			V(.25, 1.95, .22),
			V(.12, 1.98, .42)
		], .012, M.plasticCream);
		f.cyl(.12, 1.95, .45, .075, .06, M.plasticCream, {
			seg: 16,
			rx: .35
		});
		f.cyl(.12, 1.918, .438, .06, .006, o.lit ? M.lampWhite : M.lampOff, {
			seg: 16,
			rx: .35,
			cast: false
		});
		if (o.monitor !== null) {
			f.pipe([V(-.62, 1.86, .02), V(-.62, 1.86, .2)], .022, M.steel);
			f.rbox(-.62, 1.88, .26, .38, .3, .11, .02, M.plasticCream, { rx: .12 });
			if (o.monitor) this.art(f, o.monitor, -.62, 1.892, .322, .29, { rx: .12 });
			else f.box(-.62, 1.892, .32, .29, .21, .006, M.lampOff, {
				rx: .12,
				cast: false
			});
			for (const k of [
				0,
				1,
				2
			]) f.pipe([
				V(-.72 + k * .05, 1.74, .26),
				V(-.6 + k * .05, 1.2 - k * .1, .3),
				V(-.35, .95, .34 + k * .03)
			], .004, [
				M.plasticBlack,
				M.plasticBlue,
				M.plasticRed
			][k], {
				cast: false,
				seg: 5
			});
		}
		if (n) {
			f.rbox(0, 1.76, .012, .3, .2, .02, .006, M.plasticWhite, { cast: false });
			this.plate(f, "BED " + n, 0, 1.76, .024, .27, { h: .13 });
		}
	}
	/** bedside locker with a jug, cup, tissues. o.open: the drawer hangs out; o.fallen: on its face */
	locker(x, y, z, yaw, o = {}) {
		const M = this.M, r = rng(Math.floor(x * 71 + z * 37)), f = o.fallen ? this.F(x, y + .24, z, yaw, PI / 2) : this.F(x, y, z, yaw);
		f.rbox(0, .42, 0, .46, .68, .44, .012, M.laminate);
		f.rbox(0, .78, 0, .5, .035, .48, .012, M.plasticCream);
		for (const s of [-1, 1]) for (const k of [-1, 1]) f.cyl(s * .18, .04, k * .17, .035, .03, M.rubber, {
			rz: PI / 2,
			seg: 10
		});
		const dz = o.open ? .2 : 0;
		f.rbox(0, .67, .225 + dz, .42, .13, .018, .005, M.laminateDark);
		f.box(0, .67, .24 + dz, .14, .014, .018, M.chrome, { cast: false });
		if (dz) {
			f.box(0, .63, .12 + dz / 2, .38, .02, dz + .18, M.laminate);
			for (const s of [-1, 1]) f.box(s * .185, .67, .12 + dz / 2, .012, .1, dz + .18, M.laminate, { cast: false });
		}
		f.rbox(0, .35, .225, .42, .46, .018, .005, M.laminateDark);
		f.box(.16, .4, .24, .014, .12, .018, M.chrome, { cast: false });
		if (o.fallen) {
			this.col(x, y, z + 0, yaw, .26, .4, .5, "wood", { nav: false });
			return;
		}
		f.cyl(-.12, .87, -.06, .05, .15, M.ivBag, {
			seg: 14,
			cast: false
		});
		f.cyl(-.12, .84, -.06, .044, .08, M.ivLine, {
			seg: 12,
			cast: false
		});
		f.cyl(-.12, .95, -.06, .052, .015, M.plasticBlue, {
			seg: 14,
			cast: false
		});
		f.cyl(.02, .83, .06, .03, .07, M.plasticWhite, {
			seg: 12,
			cast: false
		});
		f.rbox(.13, .83, -.08, .13, .07, .2, .01, M.painted.teal, {
			ry: r() * .6,
			cast: false
		});
		f.box(.13, .875, -.08, .07, .04, .03, M.linen, {
			rx: .3,
			cast: false
		});
		if (o.flowers) {
			f.cyl(-.02, .87, -.14, .04, .14, M.glass, {
				seg: 12,
				cast: false
			});
			for (let i = 0; i < 7; i++) {
				const a = i * .9, q = .1 + r() * .08;
				f.pipe([
					V(-.02, .86, -.14),
					V(-.02 + Math.cos(a) * q * .5, 1.08, -.14 + Math.sin(a) * q * .5),
					V(-.02 + Math.cos(a) * q * 1.3, 1 + r() * .06, -.14 + Math.sin(a) * q * 1.3)
				], .004, M.painted.green, {
					cast: false,
					seg: 4
				});
				f.rbox(-.02 + Math.cos(a) * q * 1.3, .99 + r() * .05, -.14 + Math.sin(a) * q * 1.3, .035, .03, .035, .012, M.woodDark, { cast: false });
			}
		}
		this.col(x, y, z, yaw, .25, .25, .8, "wood", {
			nav: false,
			decal: true
		});
	}
	/** C-frame overbed table with a meal tray */
	overbed(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .05, 0, .62, .05, .05, .012, M.steel);
		for (const k of [-1, 1]) {
			f.rbox(k * .3, .05, 0, .05, .05, .4, .012, M.steel);
			for (const s of [-1, 1]) f.cyl(k * .3, .025, s * .18, .025, .03, M.rubber, {
				rz: PI / 2,
				seg: 8
			});
		}
		f.rbox(-.3, .48, 0, .05, .86, .07, .012, M.steel);
		f.rbox(.06, .93, 0, .8, .03, .42, .012, M.laminate);
		if (!o.bare) {
			f.rbox(.08, .955, 0, .42, .018, .3, .008, M.plasticBlue, { cast: false });
			f.cyl(.02, .972, 0, .1, .018, M.plasticWhite, {
				seg: 20,
				cast: false
			});
			f.cyl(.21, .995, -.07, .03, .07, M.plasticWhite, {
				seg: 12,
				cast: false
			});
			f.rbox(.03, .987, .01, .09, .02, .07, .008, M.woodDark, { cast: false });
			f.box(.17, .968, .06, .014, .004, .16, M.chrome, {
				ry: .3,
				cast: false
			});
		}
		this.col(x, y, z, yaw, .4, .2, .95, "metal", { nav: false });
	}
	/** padded visitor chair with wooden arms */
	chair(x, y, z, yaw, o = {}) {
		const M = this.M, f = o.tipped ? this.F(x, y + .3, z, yaw, -1.5) : this.F(x, y, z, yaw), m = o.mat || M.vinylPad;
		f.rbox(0, .42, 0, .5, .1, .48, .03, m);
		f.rbox(0, .76, -.25, .5, .5, .08, .03, m, { rx: -.14 });
		for (const s of [-1, 1]) {
			f.box(s * .28, .3, .2, .035, .6, .04, M.wood);
			f.box(s * .28, .48, -.27, .035, .96, .04, M.wood, { rx: -.1 });
			f.rbox(s * .28, .62, -.03, .05, .03, .52, .01, M.wood);
		}
		this.col(x, y, z, yaw, .3, .32, o.tipped ? .6 : .95, "wood", { nav: false });
	}
	/** patient monitor on a roll stand */
	vitals(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		for (let i = 0; i < 5; i++) {
			const a = i * 1.2566;
			f.tube(V(0, .08, 0), V(Math.cos(a) * .26, .06, Math.sin(a) * .26), .016, M.steel);
			f.cyl(Math.cos(a) * .26, .026, Math.sin(a) * .26, .026, .03, M.rubber, { seg: 8 });
		}
		f.cyl(0, .62, 0, .018, 1.1, M.steel, { seg: 10 });
		f.rbox(0, 1.3, 0, .36, .3, .14, .025, M.plasticCream, { rx: .1 });
		if (o.art !== null) this.art(f, o.art || "vitals", 0, 1.31, .078, .28, { rx: .1 });
		else f.box(0, 1.31, .075, .28, .21, .004, M.lampOff, {
			rx: .1,
			cast: false
		});
		f.pipe([
			V(-.1, 1.45, 0),
			V(-.1, 1.5, 0),
			V(.1, 1.5, 0),
			V(.1, 1.45, 0)
		], .012, M.plasticBlack);
		f.ring(0, .95, .05, .08, .008, M.plasticBlack, {
			ry: 0,
			cast: false
		});
		f.rbox(0, .72, .02, .26, .16, .2, .02, M.steel);
		f.pipe([
			V(.12, 1.18, .06),
			V(.24, .8, .14),
			V(.3, .3, .24),
			V(.46, .012, .36)
		], .005, M.plasticBlack, {
			cast: false,
			seg: 5
		});
		this.level.addBox(V(x - .14, y, z - .14), V(x + .14, y + 1.45, z + .14), {
			kind: "metal",
			nav: false,
			noDecal: true,
			porous: .3
		});
	}
	/** leather restraints left buckled on a bed's rails */
	restraints(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		for (const lz of [-.3, .55]) {
			f.rbox(0, .755, lz, .98, .012, .055, .005, M.woodDark, { cast: false });
			f.box(.1, .764, lz, .05, .008, .07, M.chrome, { cast: false });
			for (const s of [-1, 1]) f.ring(s * .34, .775, lz, .045, .012, M.woodDark, {
				ry: 0,
				rx: PI / 2,
				cast: false
			});
		}
	}
	/** hand-wash station: basin, elbow taps, splashback, soap and towel dispensers, bin */
	/** surgeons' scrub sink: a wall-hung steel trough with one bay per person, knee pads, elbow taps, brush and soap boxes */
	scrubSink(x, y, z, yaw, bays = 3, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), w = bays * .8, S = M.stainless;
		f.box(0, 1.22, .012, w, .86, .02, S, { tile: 1.6 });
		f.rbox(0, 1.66, .03, w + .02, .03, .06, .008, S);
		f.box(0, .8, .3, w - .04, .02, .5, S, { rx: .12 });
		f.box(0, .9, .565, w, .34, .022, S, {
			rx: .2,
			tile: 1.6
		});
		f.pipe([V(-w / 2, 1.07, .6), V(w / 2, 1.07, .6)], .016, M.chrome);
		for (const s of [-1, 1]) {
			f.box(s * (w / 2 - .01), .9, .29, .02, .36, .58, S);
			f.pipe([V(s * w / 2, 1.07, .6), V(s * w / 2, 1.1, .03)], .014, M.chrome);
			f.pipe([V(s * (w / 2 - .12), .36, .03), V(s * (w / 2 - .12), .74, .5)], .018, M.steel);
			f.box(s * (w / 2 - .12), .55, .02, .05, .5, .03, M.steel);
		}
		f.box(0, .7, .29, w - .1, .12, .42, M.darkSteel);
		for (let i = 0; i < bays; i++) {
			const cx = (i - (bays - 1) / 2) * .8;
			f.cyl(cx, 1.3, .04, .035, .03, M.chrome, {
				rx: PI / 2,
				seg: 16
			});
			f.pipe([
				V(cx, 1.3, .04),
				V(cx, 1.36, .1),
				V(cx, 1.4, .18),
				V(cx, 1.38, .26),
				V(cx, 1.29, .3)
			], .013, M.chrome);
			f.cyl(cx, 1.275, .302, .02, .035, M.chrome, {
				rx: -.3,
				seg: 12
			});
			for (const s of [-1, 1]) {
				f.cyl(cx + s * .13, 1.24, .05, .02, .06, M.chrome, {
					rx: PI / 2,
					seg: 12
				});
				f.rbox(cx + s * .13, 1.23, .17, .026, .014, .22, .006, M.chrome, { rx: .15 });
				f.cyl(cx + s * .13, 1.255, .05, .012, .004, s < 0 ? M.plasticRed : M.plasticBlue, {
					rx: PI / 2,
					seg: 10,
					cast: false
				});
			}
			f.cyl(cx, .815, .3, .035, .006, M.darkSteel, {
				seg: 16,
				cast: false
			});
			f.pipe([
				V(cx, .64, .29),
				V(cx, .45, .29),
				V(cx, .4, .22),
				V(cx, .46, .15),
				V(cx, .46, .02)
			], .022, M.chrome);
			f.rbox(cx, .66, .53, .3, .16, .035, .014, M.rubber);
			f.pipe([V(cx, .66, .5), V(cx, .66, .36)], .014, M.steel);
			if (i < bays - 1) {
				f.rbox(cx + .4, 1.46, .07, .11, .2, .09, .02, M.plasticWhite);
				f.rbox(cx + .4, 1.35, .1, .05, .02, .09, .006, M.plasticBlue);
				f.rbox(cx + .4, 1.2, .06, .13, .1, .08, .012, S);
				for (let k = 0; k < 3; k++) f.rbox(cx + .365 + k * .035, 1.255, .06, .028, .05, .06, .008, k === 1 ? M.plasticBlue : M.plasticCream, { cast: false });
			}
		}
		if (o.gown) {
			f.rbox(w / 2 - .5, 1.085, .59, .5, .03, .12, .014, M.curtain.green);
			f.rbox(w / 2 - .5, .86, .645, .48, .46, .03, .014, M.curtain.green, { rx: .06 });
		}
		const c = f.world(0, 0, .3);
		this.col(c.x, y, c.z, yaw, w / 2, .31, 1.1, "metal");
	}
	basin(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.box(0, 1.15, .008, .95, .62, .014, M.stainless, { cast: false });
		f.rbox(0, .84, .24, .58, .16, .44, .06, M.plasticWhite);
		f.rbox(0, .912, .25, .44, .03, .3, .012, M.plasticCream, { cast: false });
		f.cyl(0, .928, .25, .024, .004, M.darkSteel, {
			seg: 12,
			cast: false
		});
		f.pipe([
			V(0, 1, .015),
			V(0, 1.02, .1),
			V(0, 1.1, .17),
			V(0, 1.02, .24)
		], .013, M.chrome);
		for (const s of [-1, 1]) {
			f.cyl(s * .11, 1.02, .05, .018, .07, M.chrome, {
				rx: PI / 2,
				seg: 10
			});
			f.rbox(s * .15, 1.02, .1, .13, .014, .022, .006, M.chrome);
		}
		f.pipe([
			V(0, .78, .22),
			V(0, .55, .22),
			V(0, .48, .12),
			V(0, .48, 0)
		], .02, M.chrome);
		f.rbox(-.28, 1.36, .06, .11, .22, .1, .02, M.plasticWhite);
		f.box(-.28, 1.27, .115, .06, .03, .004, M.plasticBlue, { cast: false });
		f.rbox(.22, 1.45, .07, .3, .34, .13, .02, M.plasticWhite);
		f.box(.22, 1.26, .09, .2, .06, .004, M.paper, {
			rx: .2,
			cast: false
		});
		if (o.bin !== false) {
			f.cyl(.55, .3, .22, .15, .58, M.stainless, { seg: 18 });
			f.cyl(.55, .6, .22, .155, .03, o.binMat || M.plasticBlack, { seg: 18 });
		}
		if (o.poster !== false) this.art(f, "hygiene", -.72, 1.5, .012, .36);
		this.col(...f.world(0, 0, .25).toArray().map((v, i) => i === 1 ? y : v), yaw, .3, .24, .95, "metal", {
			nav: false,
			decal: true
		});
	}
	gel(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 1.3, .05, .12, .26, .1, .02, M.plasticWhite);
		f.box(0, 1.33, .102, .07, .1, .003, M.plasticBlue, { cast: false });
		f.rbox(0, 1.1, .06, .13, .012, .12, .005, M.plasticCream, { cast: false });
	}
	/** fire point: extinguisher on a bracket, sign, call point */
	firePoint(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		if (!o.gone) {
			f.cyl(0, .62, .12, .085, .5, M.plasticRed, { seg: 18 });
			f.cyl(0, .895, .12, .05, .05, M.plasticRed, { seg: 14 });
			f.cyl(0, .94, .12, .022, .06, M.darkSteel, { seg: 10 });
			f.rbox(.03, .985, .12, .16, .02, .03, .006, M.darkSteel);
			f.pipe([
				V(.03, .94, .13),
				V(.13, .86, .15),
				V(.12, .55, .16)
			], .011, M.rubber, { cast: false });
			f.box(0, .66, .206, .1, .16, .004, M.paper, { cast: false });
		}
		f.box(0, .8, .02, .1, .08, .05, M.darkSteel);
		this.plate(f, "FIRE", 0, 1.5, .01, .26, {
			h: .12,
			bg: "#9a1f1a",
			fg: "#ece6d8"
		});
		f.rbox(.28, 1.32, .025, .11, .11, .045, .01, M.plasticRed);
		f.box(.28, 1.32, .049, .06, .05, .003, M.plasticWhite, { cast: false });
	}
	clock(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.cyl(0, 0, .02, .165, .04, M.plasticBlack, {
			rx: PI / 2,
			seg: 30
		});
		const S = artSheets(M).print, r = S.put("clock", ...ART.clock.slice(1));
		const g = geo("clockface", () => {
			const c = new THREE.CircleGeometry(.152, 30), u = c.attributes.uv;
			for (let i = 0; i < u.count; i++) u.setXY(i, r.u0 + (r.u1 - r.u0) * u.getX(i), r.v0 + (r.v1 - r.v0) * u.getY(i));
			return c;
		});
		this.gb.add(g, new THREE.Matrix4().multiplyMatrices(f.m, f._lm(0, 0, .042, 1, 1, 1)), S.mat, 1, {
			keepUV: true,
			cast: false
		});
	}
	phone(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 1.42, .035, .16, .24, .07, .015, M.plasticCream);
		for (let i = 0; i < 12; i++) f.box(.02 + i % 3 * .026, 1.45 - Math.floor(i / 3) * .028, .072, .018, .018, .004, M.plasticBlack, { cast: false });
		if (o.off) {
			f.pipe([
				V(-.05, 1.32, .04),
				V(-.08, .95, .07),
				V(-.03, .62, .05),
				V(-.06, .58, .06)
			], .006, M.plasticBlack, {
				cast: false,
				seg: 5
			});
			f.rbox(-.06, .5, .06, .045, .2, .04, .015, M.plasticCream);
		} else f.rbox(-.05, 1.42, .09, .045, .21, .04, .015, M.plasticCream);
	}
	sharps(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 1.15, .08, .2, .26, .14, .02, M.plasticYellow);
		f.rbox(0, 1.29, .08, .21, .04, .15, .01, M.plasticRed);
		f.box(0, 1.15, .152, .12, .1, .003, M.paper, { cast: false });
		for (let i = 0; i < 3; i++) f.rbox(0, 1.44 + i * .105, .055, .25, .09, .09, .01, [
			M.plasticBlue,
			M.plasticWhite,
			M.painted.teal
		][i]);
	}
	/** glazed medicine cabinet: shelves of bottles and boxes. o.open: doors swung, half looted */
	medCabinet(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(Math.floor(x * 61 + z * 23)), W = .95, H = 1.95, D = .42;
		f.box(0, H / 2, .015, W, H, .03, M.painted.white);
		for (const s of [-1, 1]) f.box(s * (W / 2 - .012), H / 2, D / 2, .024, H, D, M.painted.white);
		for (const v of [
			.05,
			.78,
			1.938
		]) f.box(0, v, D / 2, W, .024, D, M.painted.white);
		for (const s of [-1, 1]) {
			f.box(s * W / 4, .42, .41, W / 2 - .012, .7, .02, M.painted.white);
			f.box(s * .05, .46, .43, .012, .12, .016, M.chrome, { cast: false });
		}
		for (let k = 0; k < 4; k++) {
			const sy = .82 + k * .28;
			if (k) f.box(0, sy - .01, D / 2, .8999999999999999, .01, .36, M.glass, { cast: false });
			for (let lx = -.475 + .07; lx < W / 2 - .07;) {
				const w = .05 + r() * .06;
				if (r() < (o.open ? .6 : .2)) {
					lx += w;
					continue;
				}
				if (r() < .5) {
					f.cyl(lx + w / 2, sy + .05, .2 + r() * .1, w * .42, .1, [
						M.plasticWhite,
						M.brass || M.plasticYellow,
						M.painted.blue
					][Math.floor(r() * 3)], {
						seg: 10,
						cast: false
					});
					f.cyl(lx + w / 2, sy + .11, .2, w * .3, .02, M.plasticWhite, {
						seg: 10,
						cast: false
					});
				} else f.box(lx + w / 2, sy + .06, .2 + r() * .08, w, .09 + r() * .06, .1, [
					M.plasticWhite,
					M.painted.teal,
					M.painted.cream,
					M.painted.red
				][Math.floor(r() * 4)], {
					cast: false,
					rz: r() < .1 ? .35 : 0
				});
				lx += w + .012;
			}
		}
		for (const s of [-1, 1]) {
			const a = o.open ? s * 1.9 : 0, dw = W / 2 - .01, hx = s * (W / 2 - .01), cx = hx - s * Math.cos(a) * dw / 2, cz = D + Math.abs(Math.sin(a)) * dw / 2;
			f.box(cx, 1.36, cz, .415, 1.06, .006, M.glass, {
				ry: a,
				cast: false
			});
			for (const v of [.82, 1.91]) f.box(cx, v, cz, dw, .045, .02, M.painted.white, { ry: a });
			f.box(hx, 1.36, D, .03, 1.12, .02, M.painted.white);
			f.box(hx - s * Math.cos(a) * dw, 1.36, D + Math.abs(Math.sin(a)) * dw, .03, 1.12, .02, M.painted.white, { ry: a });
		}
		this.col(...this._at(f, 0, D / 2, y), yaw, W / 2, D / 2, H, "metal", {
			decal: true,
			nav: false
		});
	}
	_at(f, x, z, y) {
		const p = f.world(x, 0, z);
		return [
			p.x,
			y,
			p.z
		];
	}
	/** chrome wire racking with boxes, linen and bins (len along x, back at z 0) */
	rack(x, y, z, yaw, len = 1.5, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(Math.floor(x * 43 + z * 67)), D = .5, H = 1.85, art = o.art;
		for (const s of [-1, 1]) for (const k of [.03, .47]) f.cyl(s * (len / 2 - .02), H / 2, k, .013, H, M.chrome, { seg: 8 });
		for (let k = 0; k < 4; k++) {
			const sy = .18 + k * .52;
			for (const q of [.03, .47]) f.box(0, sy, q, len, .02, .014, M.chrome);
			for (let i = 0; i < 6; i++) f.box(0, sy + .008, .06 + i * .075, len, .005, .005, M.chrome, { cast: false });
			for (let lx = -len / 2 + .06; lx < len / 2 - .2;) {
				const w = .22 + r() * .2, u = r();
				if (lx + w > len / 2 - .04) break;
				if (u < .15) {
					lx += w;
					continue;
				}
				const h = .16 + r() * .2;
				if (u < .45) f.box(lx + w / 2, sy + .012 + h / 2, D / 2, w, h, .34 + r() * .06, M.cardboard, { ry: (r() - .5) * .15 });
				else if (u < .7) for (let q = 0; q < 4; q++) f.rbox(lx + w / 2, sy + .04 + q * .055, D / 2, w, .05, .34, .02, q % 2 ? M.linen : M.scrubs, { cast: q === 3 });
				else f.rbox(lx + w / 2, sy + .1, D / 2, w, .17, .36, .015, [
					M.plasticBlue,
					M.plasticWhite,
					M.plasticYellow
				][Math.floor(r() * 3)]);
				if (art && u < .45 && w > .28) this.art(f, art, lx + w / 2, sy + .012 + h / 2, .46499999999999997, Math.min(w - .03, h * 1.9));
				lx += w + .03;
			}
		}
		this.col(...this._at(f, 0, D / 2, y), yaw, len / 2, D / 2, H, "metal", { porous: .5 });
	}
	/** row of steel lockers. o.open: indices with the door ajar */
	staffLockers(x, y, z, yaw, n = 4, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), w = .32, D = .45, H = 1.8, m = o.mat || M.painted.teal, op = new Set(o.open || []);
		f.box(0, .05, D / 2, n * w, .1, .41000000000000003, M.darkSteel);
		f.box(0, 1, .01, n * w, H, .02, m);
		f.box(0, 1.8900000000000001, D / 2, n * w, .02, D, m);
		for (let i = 0; i <= n; i++) f.box(-n * w / 2 + i * w, 1, D / 2, .014, H, D, m);
		for (let i = 0; i < n; i++) {
			const cx = -n * w / 2 + (i + .5) * w, a = op.has(i) ? 1.5 : 0, hx = cx - w / 2 + .012;
			if (a) {
				f.box(cx, 1, .03, .29000000000000004, H, .004, M.plasticBlack, { cast: false });
				f.box(cx, 1.55, D / 2, .29000000000000004, .012, .4, m);
				f.rbox(cx, 1.15, .12, .2, .62, .08, .03, M.scrubs);
			}
			const c = f.world(hx, 0, D), q = this.F(c.x, y, c.z, yaw - a);
			q.box(w / 2 - .012, 1, 0, .3, 1.77, .018, m);
			for (let k = 0; k < 4; k++) q.box(w / 2, 1.62 + k * .045, .011, .16, .012, .004, M.plasticBlack, { cast: false });
			q.box(.26, 1.05, .02, .024, .1, .022, M.chrome, { cast: false });
		}
		this.col(...this._at(f, 0, D / 2, y), yaw, n * w / 2, D / 2, 1.9000000000000001, "metal", { decal: true });
	}
	/** box sign hung from the ceiling or on a wall (o.wall), glowing on both faces */
	exitSign(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), D = o.wall ? .05 : 0;
		f.rbox(0, 0, D, .46, .2, .08, .012, M.plasticWhite);
		this.art(f, "exit", 0, 0, D + .043, .42, { h: .157 });
		if (!o.wall) {
			this.art(f, "exit", 0, 0, -.043, .42, {
				h: .157,
				ry: PI
			});
			for (const s of [-1, 1]) f.cyl(s * .15, (o.ceil - y) / 2 + .05, 0, .006, o.ceil - y - .1, M.chrome, {
				seg: 6,
				cast: false
			});
		}
	}
	/** lit film viewer with a chest series */
	xrayBox(x, y, z, yaw, lights) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 1.6, .05, 1, .72, .1, .015, M.plasticCream);
		this.art(f, "xray", 0, 1.6, .102, .92);
		if (lights) lights.add("cold", f.world(0, 1.6, .25), {
			dir: f.world(0, 1.3, 1).sub(f.world(0, 1.6, .25)),
			intensity: 7,
			range: 4.5,
			angle: 1.3
		});
	}
	tv(x, y, z, yaw, lights) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.box(0, .05, .08, .2, .2, .16, M.darkSteel);
		f.rbox(0, 0, .2, 1.06, .66, .07, .015, M.plasticBlack, { rx: .14 });
		this.art(f, "tv", 0, 0, .2375, .98, {
			rx: .14,
			h: .565
		});
		if (lights) lights.add("cold", f.world(0, -.05, .4), {
			dir: f.world(0, -.8, 1.4).sub(f.world(0, 0, .4)),
			intensity: 6,
			range: 5,
			angle: 1.3
		});
	}
	/** battery twin-head emergency light above a door */
	twinFlood(x, y, z, yaw, lights, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 0, .06, .36, .17, .11, .015, M.plasticCream);
		f.box(.1, -.03, .117, .02, .02, .004, M.lampRed, { cast: false });
		for (const s of [-1, 1]) {
			f.cyl(s * .12, .13, .07, .055, .08, M.plasticCream, {
				rx: PI / 2 + .4,
				seg: 16
			});
			f.cyl(s * .12, .112, .112, .046, .008, M.lampWhite, {
				rx: PI / 2 + .4,
				seg: 16,
				cast: false
			});
		}
		lights.add("flood", f.world(0, .08, .25), {
			dir: f.world(o.aim || 0, -.75, 1.25).sub(f.world(0, .08, .25)),
			intensity: o.intensity ?? 40,
			range: o.range ?? 11
		});
	}
	/** red bulkhead */
	redLamp(x, y, z, yaw, lights, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 0, .03, .26, .16, .06, .02, M.darkSteel);
		f.rbox(0, 0, .085, .2, .11, .07, .03, M.lampRed, { cast: false });
		for (const k of [-.05, .05]) f.pipe([
			V(k, .08, .04),
			V(k, .07, .14),
			V(k, -.07, .14),
			V(k, -.08, .04)
		], .005, M.steel, {
			cast: false,
			seg: 5
		});
		lights.add("emergency", f.world(0, 0, .24), {
			dir: f.world(0, -.7, 1.1).sub(f.world(0, 0, .24)),
			intensity: o.intensity ?? 26,
			range: o.range ?? 10
		});
	}
	/** build a lamp whose glow must follow its own light (flickering or dead) as a separate mesh */
	_lamp(lights, type, pos, o, build) {
		const sep = o.flicker || o.off, saved = this.kit.gb;
		let mesh;
		if (sep) this.kit.gb = new GeoBuilder(1e3);
		build(o.off ? this.M.lampOff : lights.lampMat(pos.x, pos.z, type, "lampWhite", false, pos.y - .3));
		if (sep) {
			mesh = new THREE.Group();
			this.kit.gb.build(mesh);
			this.kit.scene.add(mesh);
			this.kit.gb = saved;
			saved.vis?.trackGroup(mesh);
		}
		return lights.add(type, pos, {
			...o,
			mesh
		});
	}
	/** round caged bulkhead under a slab */
	cageLamp(lights, x, top, z, o = {}) {
		const M = this.M;
		this._lamp(lights, "cage", V(x, top - .24, z), o, (lit) => {
			const f = this.F(x, top, z);
			f.cyl(0, -.03, 0, .15, .06, M.darkSteel, { seg: 20 });
			f.cyl(0, -.1, 0, .1, .1, lit, {
				seg: 18,
				cast: false
			});
			for (let i = 0; i < 4; i++) {
				const a = i * PI / 4, c = Math.cos(a) * .125, s = Math.sin(a) * .125;
				f.pipe([
					V(c, -.05, s),
					V(c, -.16, s),
					V(-c, -.16, -s),
					V(-c, -.05, -s)
				], .005, M.steel, {
					cast: false,
					seg: 5
				});
			}
			f.ring(0, -.11, 0, .127, .005, M.steel, {
				rx: PI / 2,
				ry: 0,
				cast: false
			});
		});
	}
	/** drum pendant on a rod for the tall halls */
	pendant(lights, x, top, z, o = {}) {
		const M = this.M, drop = o.drop ?? 1.5, R = o.r ?? .42;
		this._lamp(lights, "fluoro", V(x, top - drop - .2, z), {
			intensity: 110,
			...o
		}, (lit) => {
			const f = this.F(x, top, z);
			f.cyl(0, -.02, 0, .09, .04, M.steel, { seg: 16 });
			f.cyl(0, -drop / 2, 0, .008, drop, M.darkSteel, {
				seg: 6,
				cast: false
			});
			f.cyl(0, -drop, 0, R, .2, M.painted.cream, { seg: 36 });
			f.cyl(0, -drop + .105, 0, R + .012, .018, M.brass || M.steel, {
				seg: 36,
				cast: false
			});
			f.cyl(0, -drop - .092, 0, R + .012, .018, M.brass || M.steel, {
				seg: 36,
				cast: false
			});
			f.cyl(0, -drop - .103, 0, R - .03, .008, lit, {
				seg: 36,
				cast: false
			});
		});
	}
	/** wall batten: a tube in a wire guard (stairs) */
	batten(lights, x, y, z, yaw, o = {}) {
		const M = this.M, p = this.F(x, y, z, yaw).world(0, -.05, .3);
		this._lamp(lights, "fluoro", p, {
			intensity: 40,
			...o
		}, (lit) => {
			const f = this.F(x, y, z, yaw);
			f.rbox(0, 0, .035, 1.25, .11, .07, .012, M.painted.white);
			f.cyl(0, 0, .095, .02, 1.16, lit, {
				rz: PI / 2,
				seg: 10,
				cast: false
			});
			for (let i = 0; i < 6; i++) f.pipe([
				V(-.5 + i * .2, .06, .03),
				V(-.5 + i * .2, .05, .14),
				V(-.5 + i * .2, -.05, .14),
				V(-.5 + i * .2, -.06, .03)
			], .003, M.steel, {
				cast: false,
				seg: 4
			});
		});
	}
	/** clear polythene hung from the ceiling between two points, taped to the floor. o.torn: 0..1 pulled aside */
	poly(a, b, y, ceilY, o = {}) {
		const M = this.M;
		M.polySheet ||= (() => {
			const m = M.glass.clone();
			m.color.setHex(0xb8c4c0);
			m.opacity = .3;
			m.roughness = .28;
			m.onBeforeCompile = M.glass.onBeforeCompile;
			m.customProgramCacheKey = M.glass.customProgramCacheKey;
			return m;
		})();
		const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, N = Math.ceil(L / .12), R = 7, pos = [], uv = [], idx = [], torn = o.torn || 0;
		for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) {
			const t = i / N, v = j / R, fall = 1 - v, s = (t - torn * v * v * t) * L, w = Math.sin(t * L * 5.1 + a[0]) * .035 * v + Math.sin(t * L * 13 + v * 3) * .015 * v;
			pos.push(a[0] + ux * s - uz * w, y + .02 + (ceilY - y - .04) * fall, a[1] + uz * s + ux * w);
			uv.push(t * L, v * 3);
		}
		for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
			const q = j * (N + 1) + i;
			idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
		g.setIndex(idx);
		g.computeVertexNormals();
		this.gb.add(g, new THREE.Matrix4(), M.polySheet, 1, { cast: false });
		const f = this.F(a[0], ceilY, a[1], Math.atan2(-dz, dx));
		f.box(L / 2, -.02, 0, L, .04, .05, M.plasticYellow, { cast: false });
		if (!torn) f.box(L / 2, y - ceilY + .004, 0, L, .006, .1, M.plasticYellow, { cast: false });
	}
	/** anaesthesia machine: gas block, ventilator bellows, monitor, vaporisers, breathing hoses */
	anaesthesia(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .42, 0, .7, .62, .56, .025, M.plasticCream);
		for (let i = 0; i < 3; i++) {
			f.box(0, .24 + i * .19, .282, .6, .006, .006, M.plasticBlack, { cast: false });
			f.box(0, .33 + i * .19, .29, .24, .016, .02, M.chrome, { cast: false });
		}
		for (const s of [-1, 1]) for (const k of [-1, 1]) f.cyl(s * .28, .06, k * .22, .06, .05, M.rubber, {
			rz: PI / 2,
			seg: 12
		});
		f.rbox(0, .86, .04, .78, .04, .6, .012, M.stainless);
		f.rbox(0, 1.22, -.16, .7, .68, .22, .025, M.plasticCream);
		this.art(f, o.art || "vitals", -.14, 1.38, -.047, .32);
		for (let i = 0; i < 5; i++) f.cyl(.14 + i * .045, 1.42, -.04, .012, .22, M.ivBag, {
			seg: 8,
			cast: false
		});
		for (let i = 0; i < 3; i++) f.cyl(.14 + i * .08, 1.24, -.035, .02, .03, [
			M.plasticBlue,
			M.plasticWhite,
			M.plasticBlack
		][i], {
			rx: PI / 2,
			seg: 12,
			cast: false
		});
		for (const [i, m] of [M.plasticYellow, M.painted.blue].entries()) {
			f.rbox(-.2 + i * .15, 1.04, 0, .11, .2, .13, .02, m);
			f.cyl(-.2 + i * .15, 1.16, 0, .045, .05, M.plasticBlack, { seg: 16 });
		}
		f.cyl(.24, 1.02, .12, .08, .26, M.ivBag, {
			seg: 18,
			cast: false
		});
		for (let i = 0; i < 6; i++) f.cyl(.24, .92 + i * .026, .12, .062, .014, M.rubber, {
			seg: 18,
			cast: false
		});
		for (const k of [0, 1]) f.pipe([
			V(.34, .95 + k * .05, .2),
			V(.55, .72, .34 + k * .08),
			V(.8, .8, .42 + k * .05),
			V(.96, 1.02, .44)
		], .02, k ? M.plasticBlue : M.ivBag, {
			cast: false,
			seg: 8
		});
		for (const [i, m] of [M.painted.green, M.painted.blue].entries()) {
			f.cyl(-.18 + i * .3, .72, -.36, .085, 1.05, m, { seg: 16 });
			f.cyl(-.18 + i * .3, 1.28, -.36, .035, .08, M.steel, { seg: 10 });
		}
		this.col(x, y, z, yaw, .4, .42, 1.55, "metal", { decal: true });
	}
	/** Mayo stand / instrument trolley with a draped tray */
	instruments(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(Math.floor(x * 19 + z * 83));
		for (const s of [-1, 1]) for (const k of [-1, 1]) {
			f.cyl(s * .36, .46, k * .2, .012, .86, M.chrome, { seg: 8 });
			f.cyl(s * .36, .03, k * .2, .03, .025, M.rubber, {
				rz: PI / 2,
				seg: 10
			});
		}
		for (const v of [.25, .88]) f.box(0, v, 0, .8, .018, .48, M.stainless);
		f.box(0, .893, 0, .72, .006, .42, M.scrubs, { cast: false });
		for (let i = 0; i < 11; i++) {
			const lx = -.3 + i * .058, l = .14 + r() * .08;
			f.box(lx, .9, .02, .009, .006, l, M.chrome, {
				ry: (r() - .5) * (o.mess ? 1.6 : .12),
				cast: false
			});
			if (i % 2) for (const s of [-1, 1]) f.ring(lx + s * .012, .9, .02 + l / 2, .012, .0025, M.chrome, {
				rx: PI / 2,
				ry: 0,
				cast: false
			});
		}
		f.rbox(.28, .92, -.13, .14, .05, .1, .02, M.stainless);
		f.box(-.18, .266, 0, .3, .012, .3, M.linen, { cast: false });
		if (o.blood) f.box(-.05, .898, .03, .22, .003, .16, M.blood, {
			ry: .5,
			cast: false
		});
		this.col(x, y, z, yaw, .4, .26, .92, "metal", { nav: false });
	}
	kickBucket(x, y, z) {
		const M = this.M, f = this.F(x, y, z);
		f.cyl(0, .2, 0, .16, .26, M.stainless, { seg: 20 });
		f.cyl(0, .325, 0, .145, .01, M.blood, {
			seg: 18,
			cast: false
		});
		f.ring(0, .08, 0, .2, .014, M.chrome, {
			rx: PI / 2,
			ry: 0
		});
		f.rbox(.03, .335, .02, .14, .04, .1, .02, M.linen, { cast: false });
	}
	stool(x, y, z, o = {}) {
		const M = this.M, f = o.tipped ? this.F(x, y + .2, z, o.yaw || 0, 1.5) : this.F(x, y, z);
		for (let i = 0; i < 5; i++) {
			const a = i * 1.2566;
			f.tube(V(0, .08, 0), V(Math.cos(a) * .24, .05, Math.sin(a) * .24), .014, M.chrome);
			f.cyl(Math.cos(a) * .24, .025, Math.sin(a) * .24, .024, .025, M.rubber, { seg: 8 });
		}
		f.cyl(0, .3, 0, .022, .42, M.chrome, { seg: 10 });
		f.cyl(0, .54, 0, .18, .07, M.vinylPad, { seg: 24 });
	}
	/** stainless bench with sinks, a scale and jars (len along x, back at z 0) */
	steelBench(x, y, z, yaw, len = 3, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), D = .68, r = rng(Math.floor(x * 11 + z * 5));
		f.rbox(0, .89, D / 2, len, .05, D, .012, M.stainless, { tile: 1.2 });
		f.box(0, 1.12, .015, len, .42, .02, M.stainless);
		f.box(0, .3, D / 2, len - .1, .025, .56, M.stainless);
		for (const s of [-1, 1]) for (const k of [.07, .6100000000000001]) f.cyl(s * (len / 2 - .06), .44, k, .02, .86, M.stainless, { seg: 10 });
		for (const sx of o.sinks || [-len / 4]) {
			f.box(sx, .918, .36000000000000004, .56, .006, .42, M.darkSteel, { cast: false });
			for (const s of [-1, 1]) {
				f.box(sx + s * .29, .922, .36000000000000004, .02, .014, .46, M.stainless, { cast: false });
				f.box(sx, .922, .36000000000000004 + s * .22, .6, .014, .02, M.stainless, { cast: false });
			}
			f.rbox(sx, .72, .36000000000000004, .56, .32, .42, .03, M.stainless);
			f.pipe([
				V(sx, .92, .06),
				V(sx, 1.28, .06),
				V(sx, 1.34, .16),
				V(sx, 1.28, .26)
			], .014, M.chrome);
			for (const s of [-1, 1]) f.rbox(sx + s * .13, .96, .07, .1, .018, .025, .008, M.chrome, { cast: false });
		}
		if (o.scale) {
			const sx = o.scale;
			f.pipe([
				V(sx, 1.33, .03),
				V(sx, 1.72, .03),
				V(sx, 1.72, .32)
			], .016, M.steel);
			f.cyl(sx, 1.58, .32, .13, .05, M.plasticWhite, {
				rx: PI / 2,
				seg: 26
			});
			f.box(sx, 1.6, .348, .008, .1, .004, M.plasticRed, {
				rz: -.7,
				cast: false
			});
			for (const s of [-1, 1]) f.tube(V(sx, 1.45, .32), V(sx + s * .13, 1.24, .32), .004, M.chrome, { cast: false });
			f.cyl(sx, 1.215, .32, .16, .05, M.stainless, { seg: 24 });
		}
		for (let i = 0; i < (o.jars || 0); i++) {
			const jx = len / 2 - .18 - i * .19;
			f.cyl(jx, 1.02, .18 + r() * .12, .06, .2, M.glass, {
				seg: 16,
				cast: false
			});
			f.cyl(jx, .99, .18, .052, .13, M.ivLine, {
				seg: 14,
				cast: false
			});
			f.rbox(jx, .98, .2, .05, .07, .05, .02, i % 2 ? M.blood : M.burlap, { cast: false });
			f.cyl(jx, 1.13, .2, .062, .02, M.plasticBlack, {
				seg: 16,
				cast: false
			});
		}
		f.rbox(len / 4, .94, D / 2, .32, .05, .22, .02, M.stainless, { cast: false });
		for (let i = 0; i < 4; i++) f.box(len / 4 - .1 + i * .06, .968, D / 2, .012, .006, .17, M.chrome, {
			ry: (r() - .5) * .5,
			cast: false
		});
		this.col(...this._at(f, 0, D / 2, y), yaw, len / 2, D / 2, .95, "metal", { decal: true });
	}
	/** pipes side by side under a slab along x: spec [[radius, material, drop]]; hangers every 2.4 m, valves and flow bands */
	pipeBank(x0, x1, z, top, spec, o = {}) {
		const M = this.M, L = x1 - x0, f = this.F(x0, top, z), dir = o.dir || 1;
		let zz = 0;
		const at = spec.map(([r]) => {
			zz += r + .05;
			const c = zz;
			zz += r + .03;
			return c * dir;
		});
		spec.forEach(([r, m, drop], i) => {
			const v = -(drop ?? .34);
			f.cyl(L / 2, v, at[i], r, L, m, {
				rz: PI / 2,
				seg: 18
			});
			for (let x = 2.3 + i * .7; x < L - .5; x += 7.3) f.cyl(x, v, at[i], r + .012, .05, M.steel, {
				rz: PI / 2,
				seg: 18,
				cast: false
			});
			for (let x = 1.2 + i * .4; x < L; x += 9.6) f.cyl(x, v, at[i], r + .004, .26, [
				M.plasticYellow,
				M.plasticRed,
				M.plasticBlue,
				M.painted.green
			][i % 4], {
				rz: PI / 2,
				seg: 18,
				cast: false
			});
			if (r > .06) for (let x = 6.4 + i * 3.1; x < L - 1; x += 14.5) {
				f.cyl(x, v, at[i], r + .045, .16, M.darkSteel, {
					rz: PI / 2,
					seg: 18
				});
				f.cyl(x, v - r - .1, at[i], .015, .16, M.steel, { seg: 8 });
				f.ring(x, v - r - .18, at[i], .11, .012, M.plasticRed, {
					rx: PI / 2,
					ry: 0
				});
				f.box(x, v - r - .18, at[i], .2, .01, .018, M.plasticRed, { cast: false });
			}
		});
		for (let x = .8; x < L; x += 2.4) {
			const d = Math.max(...spec.map(([r, , q]) => (q ?? .34) + r)) + .02;
			f.box(x, -d, zz * dir / 2, .045, .03, zz + .06, M.galvanized || M.steel);
			for (const e of [0, zz]) f.cyl(x, -d / 2, e * dir, .007, d, M.steel, {
				seg: 6,
				cast: false
			});
		}
	}
	/** ladder cable tray along x with bundled cables */
	cableTray(x0, x1, z, y) {
		const M = this.M, L = x1 - x0, f = this.F(x0, y, z);
		for (const s of [-1, 1]) f.box(L / 2, .03, s * .16, L, .07, .012, M.galvanized || M.steel);
		for (let x = .2; x < L; x += .4) f.box(x, 0, 0, .03, .012, .32, M.galvanized || M.steel, { cast: false });
		[
			[
				-.09,
				.024,
				M.plasticBlack
			],
			[
				-.03,
				.018,
				M.plasticBlack
			],
			[
				.02,
				.02,
				M.painted.orange
			],
			[
				.07,
				.015,
				M.plasticBlue
			],
			[
				.11,
				.02,
				M.plasticBlack
			]
		].forEach(([q, r, m], i) => {
			const pts = [V(0, r + .01, q)];
			for (let x = 3; x < L; x += 3) pts.push(V(x, r + .01, q + Math.sin(x * 1.3 + i) * .02));
			pts.push(V(L, r + .01, q));
			f.pipe(pts, r, m, {
				cast: false,
				seg: 7
			});
		});
		for (let x = 1; x < L; x += 3) f.cyl(x, .24, .15, .006, .42, M.steel, {
			seg: 6,
			cast: false
		});
	}
	/** oxygen cylinders chained to a wall rack (n across x, back at z 0) */
	cylinders(x, y, z, yaw, n = 5, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), L = n * .28;
		for (const v of [.45, 1.05]) f.box(0, v, .03, L, .05, .05, M.darkSteel);
		for (let i = 0; i < n; i++) {
			if ((o.gone || []).includes(i)) continue;
			const cx = -L / 2 + .14 + i * .28, m = i % 3 === 2 ? M.painted.gray : M.painted.green;
			f.cyl(cx, .7, .17, .115, 1.36, m, { seg: 20 });
			f.cyl(cx, 1.42, .17, .075, .1, m, { seg: 18 });
			f.cyl(cx, 1.5, .17, .035, .09, M.steel, { seg: 10 });
			f.rbox(cx, 1.56, .17, .12, .03, .03, .008, M.steel);
			f.box(cx, .95, .286, .09, .12, .003, M.paper, { cast: false });
		}
		for (const v of [.47, 1.07]) f.pipe([
			V(-L / 2, v, .05),
			V(-L / 2 + .03, v - .03, .29),
			V(0, v - .05, .3),
			V(L / 2 - .03, v - .03, .29),
			V(L / 2, v, .05)
		], .007, M.steel, {
			cast: false,
			seg: 5
		});
		this.col(...this._at(f, 0, .16, y), yaw, L / 2, .16, 1.55, "metal", { decal: true });
	}
	/** wheeled clinical waste bin. o.open: overfull, lid thrown back */
	wasteBin(x, y, z, yaw, o = {}) {
		const M = this.M, f = o.tipped ? this.F(x, y + .3, z, yaw, 1.5) : this.F(x, y, z, yaw), m = o.mat || M.plasticYellow;
		f.rbox(0, .6, 0, .58, .92, .68, .05, m);
		f.rbox(0, 1.05, 0, .64, .05, .76, .02, m);
		for (const s of [-1, 1]) f.cyl(s * .26, .1, -.28, .1, .05, M.rubber, {
			rz: PI / 2,
			seg: 16
		});
		if (o.open) {
			f.rbox(0, 1.22, -.42, .62, .05, .7, .02, m, { rx: 1.75 });
			f.rbox(.05, 1.12, .06, .46, .22, .5, .09, M.plasticRed);
			f.rbox(-.12, 1.22, .12, .26, .16, .3, .07, M.rubber);
		} else f.rbox(0, 1.095, .02, .62, .05, .74, .02, m);
		this.art(f, "biohazard", 0, .68, .343, .26);
		this.col(x, y, z, yaw, .32, .38, o.tipped ? .7 : 1.1, "metal", {
			decal: true,
			nav: o.nav
		});
	}
	/** electric tug with a string of linen trolleys, long axis z, the tug at -z */
	tug(x, y, z, yaw, n = 2) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .42, 0, .86, .44, 1.3, .05, M.plasticYellow);
		f.rbox(0, .72, .42, .8, .18, .4, .05, M.plasticBlack);
		f.rbox(0, .95, .62, .7, .5, .08, .03, M.plasticBlack);
		f.rbox(0, .78, -.5, .8, .34, .24, .04, M.plasticYellow);
		f.cyl(0, 1.02, -.36, .02, .34, M.darkSteel, {
			rx: .5,
			seg: 8
		});
		f.ring(0, 1.16, -.28, .17, .016, M.rubber, {
			ry: 0,
			rx: 1
		});
		for (const s of [-1, 1]) {
			for (const k of [-.42, .42]) f.cyl(s * .38, .18, k, .18, .12, M.rubber, {
				rz: PI / 2,
				seg: 18
			});
			f.cyl(s * .26, .6, -.655, .06, .03, M.lampOff, {
				rx: PI / 2,
				seg: 14,
				cast: false
			});
		}
		f.box(0, .3, -.66, .84, .1, .03, M.hazard);
		this.col(x, y, z, yaw, .45, .68, 1.2, "metal", { decal: true });
		for (let i = 0; i < n; i++) {
			const c = f.world(0, 0, 1.45 + i * 1.25);
			f.tube(V(0, .2, .65 + i * 1.25), V(0, .2, 1.05 + i * 1.25), .02, M.darkSteel);
			this.linenCart(c.x, y, c.z, yaw + (i ? .08 : 0));
		}
	}
	/** electrical switchboard: three cabinets, one open and burnt (back at z 0) */
	switchboard(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		for (let i = 0; i < 3; i++) {
			const cx = (i - 1) * .72;
			f.rbox(cx, 1, .17, .7, 1.9, .34, .012, M.painted.gray);
			f.box(cx, .05, .17, .7, .1, .3, M.darkSteel);
			if (i === 1 && o.open) {
				f.box(cx, 1.1, .342, .6, 1.5, .004, M.plasticBlack, { cast: false });
				for (let k = 0; k < 18; k++) f.box(cx - .2 + k % 6 * .08, .7 + Math.floor(k / 6) * .3, .352, .06, .13, .03, k % 5 ? M.plasticWhite : M.plasticBlack, { cast: false });
				for (let k = 0; k < 5; k++) f.pipe([
					V(cx - .22 + k * .1, 1.7, .35),
					V(cx - .2 + k * .09, 1.52, .4),
					V(cx - .18 + k * .08, 1.36, .36)
				], .006, [
					M.plasticRed,
					M.plasticBlack,
					M.plasticBlue,
					M.plasticYellow,
					M.painted.green
				][k], {
					cast: false,
					seg: 5
				});
				f.box(cx + .35 + .06, 1.1, .66, .62, 1.55, .02, M.painted.gray, { ry: -1.35 });
			} else {
				f.box(cx, 1.1, .345, .6, 1.56, .012, M.painted.gray);
				f.box(cx + .24, 1.1, .36, .03, .14, .03, M.chrome, { cast: false });
				for (let k = 0; k < 3; k++) f.cyl(cx - .16 + k * .13, 1.66, .358, .022, .02, k ? M.lampOff : o.dead ? M.lampOff : M.lampGreen, {
					rx: PI / 2,
					seg: 12,
					cast: false
				});
				f.cyl(cx - .05, 1.42, .356, .07, .014, M.plasticWhite, {
					rx: PI / 2,
					seg: 20,
					cast: false
				});
			}
		}
		this.plate(f, "DANGER  415 V", -.72, .8, .354, .4, {
			h: .12,
			bg: "#c79a1c",
			fg: "#17150e"
		});
		this.col(...this._at(f, 0, .18, y), yaw, 1.08, .18, 1.95, "metal", { decal: true });
	}
	/** round column from floor to ceiling with a stone base and a brass collar */
	column(x, y, z, h, r = .27) {
		const M = this.M, f = this.F(x, y, z);
		f.cyl(0, h / 2, 0, r, h, M.painted.cream, {
			seg: 32,
			tile: 2
		});
		f.cyl(0, .09, 0, r + .05, .18, M.painted.dark, { seg: 32 });
		f.cyl(0, 1.12, 0, r + .008, .05, M.steel, {
			seg: 32,
			cast: false
		});
		f.cyl(0, h - .06, 0, r + .06, .12, M.painted.cream, { seg: 32 });
		this.level.addBox(V(x - r, y, z - r), V(x + r, y + h, z + r), { kind: "concrete" });
	}
	/** built-in planter with a dead ornamental tree. w x d metres */
	planter(x, y, z, w, d, o = {}) {
		const M = this.M, f = this.F(x, y, z, o.yaw || 0), r = rng(Math.floor(x * 29 + z * 97 + y)), H = o.h ?? .52;
		for (const s of [-1, 1]) {
			f.rbox(s * (w / 2 - .05), H / 2, 0, .1, H, d, .02, M.painted.cream);
			f.rbox(0, H / 2, s * (d / 2 - .05), w, H, .1, .02, M.painted.cream);
		}
		f.box(0, H - .09, 0, w - .16, .05, d - .16, M.burlap, { tile: .5 });
		f.box(0, .04, 0, w - .06, .08, d - .06, M.painted.dark);
		for (let i = 0; i < w * d * 9; i++) f.box((r() - .5) * (w - .3), H - .055, (r() - .5) * (d - .3), .05 + r() * .05, .006, .04, r() < .6 ? M.woodDark : M.wood, {
			ry: r() * 6,
			rx: r() * .4,
			cast: false
		});
		const limb = (p, v, l, q, n) => {
			const e = p.clone().addScaledVector(v, l);
			f.tube(p, e, q, M.woodDark, {
				seg: n > 2 ? 9 : 5,
				cast: n > 1
			});
			if (n <= 0) {
				for (let i = 0; i < 2; i++) f.box(e.x + (r() - .5) * .08, e.y - .05, e.z + (r() - .5) * .08, .05, .07, .004, M.wood, {
					ry: r() * 6,
					rx: r(),
					cast: false
				});
				return;
			}
			const k = n > 2 ? 3 : 2;
			for (let i = 0; i < k; i++) limb(e, v.clone().add(V((r() - .5) * 1.3, .12 + r() * .25, (r() - .5) * 1.3)).normalize(), l * (.62 + r() * .2), q * .62, n - 1);
		};
		for (const [tx, tz, l] of o.trees || [[
			0,
			0,
			.9
		]]) limb(V(tx, H - .1, tz), V((r() - .5) * .2, 1, (r() - .5) * .2).normalize(), l, .055 * l + .012, 4);
		this.col(x, y, z, o.yaw || 0, w / 2, d / 2, H, "concrete", { decal: true });
	}
	/** free-standing directory totem */
	totem(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, 1.05, 0, 1.04, 2.06, .16, .02, M.painted.dark);
		f.box(0, .03, 0, 1.2, .06, .42, M.stainless);
		this.art(f, "directory", 0, 1.2, .083, .96, { h: 1.42 });
		this.art(f, "directory", 0, 1.2, -.083, .96, {
			h: 1.42,
			ry: PI
		});
		this.col(x, y, z, yaw, .55, .14, 2.06, "metal", { decal: true });
	}
	/** raised metal lettering on a wall, letters h metres high */
	letters(x, y, z, yaw, s, h, o = {}) {
		const F5 = {
			S: [
				"01111",
				"10000",
				"01110",
				"00001",
				"11110"
			],
			T: [
				"11111",
				"00100",
				"00100",
				"00100",
				"00100"
			],
			".": [
				"0",
				"0",
				"0",
				"0",
				"1"
			],
			A: [
				"01110",
				"10001",
				"11111",
				"10001",
				"10001"
			],
			L: [
				"1000",
				"1000",
				"1000",
				"1000",
				"1111"
			],
			D: [
				"11110",
				"10001",
				"10001",
				"10001",
				"11110"
			],
			R: [
				"11110",
				"10001",
				"11110",
				"10010",
				"10001"
			],
			I: [
				"1",
				"1",
				"1",
				"1",
				"1"
			],
			C: [
				"01111",
				"10000",
				"10000",
				"10000",
				"01111"
			],
			" ": [
				"00",
				"00",
				"00",
				"00",
				"00"
			],
			G: [
				"01111",
				"10000",
				"10011",
				"10001",
				"01111"
			],
			E: [
				"1111",
				"1000",
				"1110",
				"1000",
				"1111"
			],
			N: [
				"10001",
				"11001",
				"10101",
				"10011",
				"10001"
			],
			H: [
				"10001",
				"10001",
				"11111",
				"10001",
				"10001"
			],
			O: [
				"01110",
				"10001",
				"10001",
				"10001",
				"01110"
			],
			P: [
				"11110",
				"10001",
				"11110",
				"10000",
				"10000"
			]
		};
		const M = this.M, f = this.F(x, y, z, yaw), u = h / 5;
		let cx = -[...s].reduce((a, c) => a + (F5[c][0].length + 1) * u, -u) / 2;
		const t = u * .62;
		[...s].forEach((c, i) => {
			const g = F5[c], gone = (o.gone || []).includes(i), droop = i === o.droop;
			if (!gone) {
				const ox = cx, L = f.world(ox, 0, 0), q = droop ? new f.constructor(this.kit.gb, L.x, L.y - .1, L.z, yaw) : f, bx = droop ? 0 : ox;
				const on = (a, b) => g[b]?.[a] === "1";
				for (let b = 0; b < 5; b++) for (let a = 0; a < g[0].length; a++) if (on(a, b)) {
					const px = bx + (a + .5) * u, py = (4.5 - b) * u, k = droop ? .16 : 0;
					const put = (X, Y, w, hh, rz = 0) => q.box(X * Math.cos(k) + Y * Math.sin(k) * (droop ? 1 : 0), Y * Math.cos(k) - X * Math.sin(k), .05, w, hh, .06, M.painted.cream, { rz: rz - k });
					put(px, py, t, t);
					if (on(a + 1, b)) put(px + u / 2, py, u, t);
					if (on(a, b + 1)) put(px, py - u / 2, t, u);
					if (on(a + 1, b + 1) && !on(a + 1, b) && !on(a, b + 1)) put(px + u / 2, py - u / 2, u * 1.35, t * .92, -PI / 4);
					if (on(a - 1, b + 1) && !on(a - 1, b) && !on(a, b + 1)) put(px - u / 2, py - u / 2, u * 1.35, t * .92, PI / 4);
				}
			}
			cx += (g[0].length + 1) * u;
		});
	}
	/** the locked main entrance, set against a wall: aluminium door screen, papered glass, planks and seats piled up. w metres wide */
	entrance(x, y, z, yaw, w = 6) {
		const M = this.M, f = this.F(x, y, z, yaw), H = 2.9, n = Math.round(w / 1.2), r = rng(77);
		f.box(0, H / 2, .02, w, H, .02, M.plasticBlack, { cast: false });
		f.rbox(0, 3, .12, w + .2, .24, .26, .02, M.steel);
		for (let i = 0; i <= n; i++) f.box(-w / 2 + i * w / n, H / 2, .1, .07, H, .12, M.steel);
		for (const v of [
			.05,
			1.05,
			2.25
		]) f.box(0, v, .1, w, v > 1 ? .06 : .1, .1, M.steel);
		for (let i = 0; i < n; i++) {
			const cx = -w / 2 + (i + .5) * w / n;
			f.box(cx, H / 2, .09, w / n - .06, 2.8, .008, M.glass, { cast: false });
			for (let k = 0; k < 5; k++) if (r() < .8) f.box(cx + (r() - .5) * .5, .5 + r() * 1.6, .075, .42, .56, .002, M.paper, {
				rz: (r() - .5) * .25,
				cast: false
			});
			if (i === n / 2 - 1 || i === n / 2) f.pipe([
				V(cx + (i < n / 2 ? .42 : -.42), .9, .17),
				V(cx + (i < n / 2 ? .42 : -.42), .9, .22),
				V(cx + (i < n / 2 ? .42 : -.42), 1.25, .22),
				V(cx + (i < n / 2 ? .42 : -.42), 1.25, .17)
			], .014, M.chrome);
		}
		f.pipe([
			V(-.2, 1.05, .23),
			V(-.1, .92, .25),
			V(.1, .92, .25),
			V(.2, 1.05, .23),
			V(0, 1.12, .25),
			V(-.2, 1.05, .23)
		], .016, M.darkSteel);
		f.rbox(0, .86, .26, .07, .09, .035, .01, M.brass || M.steel);
		for (const [px, py, l, a] of [
			[
				-.9,
				1.5,
				3.4,
				.07
			],
			[
				1.1,
				1.75,
				3.1,
				-.1
			],
			[
				.2,
				.62,
				3.8,
				.03
			],
			[
				-1.6,
				2.2,
				2.2,
				-.16
			]
		]) f.box(px, py, .2, l, .19, .035, M.wood, { rz: a });
		this.col(...this._at(f, 0, .13, y), yaw, w / 2, .14, H, "metal", { decal: true });
	}
	/** coffee kiosk: counter, awning on posts, machine, cups, menu */
	kiosk(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.box(0, .5, .35, 2.4, 1, .06, M.wood);
		f.rbox(0, 1.03, .2, 2.6, .05, .62, .012, M.laminateDark);
		for (const s of [-1, 1]) {
			f.box(s * 1.18, .5, -.05, .05, 1, .8, M.wood);
			f.cyl(s * 1.2, 1.35, .4, .022, 2.7, M.steel, { seg: 10 });
			f.cyl(s * 1.2, 1.35, -.75, .022, 2.7, M.steel, { seg: 10 });
		}
		for (let i = 0; i < 10; i++) f.box(-1.17 + i * .26, 2.62, -.1, .258, .02, 1.5, i % 2 ? M.linen : M.curtain.green, { rx: .18 });
		for (let i = 0; i < 10; i++) f.box(-1.17 + i * .26, 2.4, .64, .258, .2, .012, i % 2 ? M.linen : M.curtain.green);
		f.rbox(-.55, 1.29, .05, .75, .46, .44, .03, M.stainless);
		for (const k of [-.2, .2]) {
			f.cyl(-.55 + k, 1.2, .3, .035, .05, M.chrome, { seg: 12 });
			f.box(-.55 + k, 1.17, .38, .025, .02, .16, M.plasticBlack);
		}
		f.box(-.55, 1.42, .275, .3, .04, .004, M.lampOff, { cast: false });
		for (let i = 0; i < 4; i++) f.cyl(.15 + i * .1, 1.05 + .09 + i % 2 * .05, .12, .04, .18 + i % 2 * .1, M.paper, {
			seg: 14,
			cast: false
		});
		f.rbox(.85, 1.17, .1, .36, .24, .34, .02, M.plasticBlack);
		f.box(0, .62, .386, 1.3, .36, .01, M.plasticBlack, { cast: false });
		this.plate(f, "COFFEE  ·  NEWS", 0, .62, .395, 1.2, {
			h: .28,
			bg: "#22313f",
			fg: "#c8b27a"
		});
		this.col(...this._at(f, 0, .1, y), yaw, 1.3, .45, 1.05, "wood", { decal: true });
	}
	/** cloth banner hanging from a railing */
	hangBanner(x, y, z, yaw, w = .9) {
		const M = this.M, f = this.F(x, y, z, yaw), h = w * 2.8;
		f.cyl(0, 0, .03, .016, w + .12, M.steel, {
			rz: PI / 2,
			seg: 8
		});
		f.box(0, -h / 2, .026, w, h, .004, M.curtain.blue, { cast: false });
		this.art(f, "banner", 0, -h / 2, .032, w, { h });
	}
	/** plain table: steel legs, laminate top. o.bench: a workbench with a vice and tools */
	table(x, y, z, yaw, w = 1.4, d = .7, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), h = o.h || .75;
		f.rbox(0, h - .018, 0, w, .036, d, .012, o.top || (o.bench ? M.wood : M.laminate));
		for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(a * (w / 2 - .05), (h - .03) / 2, b * (d / 2 - .05), .04, h - .03, .04, M.darkSteel);
		for (const b of [-1, 1]) f.box(0, h - .06, b * (d / 2 - .05), w - .1, .04, .03, M.darkSteel);
		if (o.bench) {
			f.box(0, .22, 0, w - .1, .025, d - .1, M.darkSteel);
			f.rbox(-w / 2 + .22, h + .09, d / 2 - .12, .13, .15, .24, .015, M.painted.blue);
			f.cyl(-w / 2 + .22, h + .08, d / 2 + .06, .012, .18, M.steel, {
				rx: PI / 2,
				seg: 8
			});
			f.rbox(.3, h + .09, -.08, .46, .18, .22, .015, M.plasticRed);
			f.pipe([
				V(.14, h + .18, -.08),
				V(.14, h + .23, -.08),
				V(.46, h + .23, -.08),
				V(.46, h + .18, -.08)
			], .01, M.steel);
			for (let i = 0; i < 4; i++) f.box(-.25 + i * .09, h + .008, .12, .02, .012, .24, M.steel, {
				ry: (i * 7 % 5 - 2) * .15,
				cast: false
			});
			f.rbox(-.3, .33, 0, .4, .2, .3, .015, M.cardboard);
		}
		this.col(x, y, z, yaw, w / 2, d / 2, h, "wood", {
			decal: true,
			nav: h > .5
		});
	}
	/** roller shutter set against a wall: slats, guides, hood, hazard edge. o.dent: hit from outside */
	shutter(x, y, z, yaw, w, h, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), n = Math.round(h / .11);
		for (let i = 0; i < n; i++) {
			const v = (i + .5) * h / n, bulge = o.dent ? Math.exp(-(((v - 1.1) / .7) ** 2)) * .16 : 0;
			if (!bulge) {
				f.cyl(0, v, .03, .06, w - .1, M.painted.gray, {
					rz: PI / 2,
					seg: 8,
					tile: 2
				});
				continue;
			}
			const seg = 7;
			for (let k = 0; k < seg; k++) {
				const a = -w / 2 + .05 + k * (w - .1) / seg, b = a + (w - .1) / seg, q = (u) => .03 + bulge * Math.exp(-(((u - .4) / .9) ** 2));
				f.tube(V(a, v, q(a)), V(b, v, q(b)), .06, M.painted.gray, { seg: 8 });
			}
		}
		for (const s of [-1, 1]) f.box(s * w / 2, h / 2, .08, .12, h, .18, M.darkSteel);
		f.rbox(0, h + .16, .18, w + .3, .36, .36, .03, M.painted.gray);
		f.box(0, .07, .07, w - .1, .13, .1, M.hazard, { tile: .8 });
		f.rbox(w / 2 + .3, 1.35, .05, .16, .28, .09, .015, M.painted.yellow);
		for (const k of [
			-1,
			0,
			1
		]) f.cyl(w / 2 + .3, 1.35 + k * .08, .1, .022, .02, [
			M.plasticRed,
			M.plasticBlack,
			M.painted.green
		][k + 1], {
			rx: PI / 2,
			seg: 12,
			cast: false
		});
	}
	/** scatter medical litter in a rectangle: gloves, wrappers, bandage rolls, vials, syringes, papers, trays. Cells must be open */
	litter(x0, z0, x1, z1, fl, y, n, seed = 1) {
		const M = this.M, L = this.level, r = rng(Math.floor(seed * 977 + x0 * 13 + z0 * 7));
		for (let i = 0; i < n; i++) {
			const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
			if (L.cell(Math.floor(x), Math.floor(z), fl) !== 1) continue;
			const f = this.F(x, y, z, r() * 6.28), k = r(), n0 = { cast: false };
			if (k < .3) f.box(0, .003 + i * 2e-4, 0, .21, .002, .297, M.paper, n0);
			else if (k < .45) {
				f.rbox(0, .012, 0, .09, .02, .11, .009, M.plasticBlue, n0);
				for (let q = 0; q < 4; q++) f.rbox(-.033 + q * .022, .009, .085, .017, .014, .075, .006, M.plasticBlue, {
					ry: (r() - .5) * .5,
					cast: false
				});
				f.rbox(.06, .009, .02, .018, .014, .065, .006, M.plasticBlue, {
					ry: .8,
					cast: false
				});
			} else if (k < .58) {
				f.cyl(0, .03, 0, .03, .075, M.linen, {
					rz: PI / 2,
					seg: 14
				});
				f.box(0, .003, .2, .07, .002, .4, M.linen, n0);
			} else if (k < .72) {
				f.cyl(0, .008, 0, .007, .08, M.ivBag, {
					rz: PI / 2,
					seg: 8,
					cast: false
				});
				f.cyl(-.05, .008, 0, .0015, .04, M.chrome, {
					rz: PI / 2,
					seg: 5,
					cast: false
				});
				f.cyl(.055, .008, 0, .004, .04, M.plasticWhite, {
					rz: PI / 2,
					seg: 6,
					cast: false
				});
				f.cyl(.076, .008, 0, .009, .003, M.plasticWhite, {
					rz: PI / 2,
					seg: 8,
					cast: false
				});
			} else if (k < .82) for (let q = 0; q < 3; q++) f.cyl(q * .05 - .03, .016, q * .03, .013, .045, q % 2 ? M.plasticWhite : M.ivBag, {
				rz: PI / 2,
				ry: q,
				seg: 8,
				cast: false
			});
			else if (k < .9) {
				f.rbox(0, .012, 0, .3, .018, .2, .008, M.stainless, n0);
				f.box(0, .026, 0, .012, .004, .15, M.chrome, {
					ry: .6,
					cast: false
				});
			} else {
				f.rbox(0, .035, 0, .1, .06, .26, .025, M.plasticBlack);
				f.box(0, .006, 0, .095, .012, .27, M.rubber, n0);
			}
		}
	}
	/** extract grille / air vent in a drop ceiling, and sprinkler heads */
	vent(x, top, z) {
		const M = this.M, f = this.F(x, top, z);
		f.box(0, -.008, 0, .58, .016, .58, M.painted.white, { cast: false });
		f.box(0, -.018, 0, .48, .004, .48, M.plasticBlack, { cast: false });
		for (let i = 0; i < 7; i++) f.box(0, -.022, -.2 + i * .066, .48, .004, .034, M.painted.white, {
			rx: .5,
			cast: false
		});
	}
	/** cooler, copier, shredder: office machines in one call */
	copier(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .52, 0, .72, .96, .66, .03, M.plasticCream);
		f.rbox(0, 1.06, -.02, .74, .09, .62, .025, M.plasticWhite, { rx: -.06 });
		f.rbox(.2, 1.05, .32, .3, .04, .14, .012, M.plasticBlack, { rx: .5 });
		f.box(.14, 1.075, .32, .12, .004, .07, M.screen, {
			rx: .5,
			cast: false
		});
		for (let i = 0; i < 3; i++) {
			f.box(0, .18 + i * .19, .333, .64, .006, .006, M.plasticBlack, { cast: false });
			f.box(0, .27 + i * .19, .336, .22, .03, .01, M.plasticBlack, { cast: false });
		}
		f.rbox(-.47, .82, 0, .28, .025, .44, .01, M.plasticCream, { rz: -.25 });
		for (let i = 0; i < 5; i++) f.box(-.46, .845 + i * .003, .02, .21, .002, .297, M.paper, {
			ry: i * .12,
			rz: -.25,
			cast: false
		});
		this.col(x, y, z, yaw, .38, .35, 1.1, "metal", { decal: true });
	}
	waterCooler(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .5, 0, .32, .98, .32, .025, M.plasticWhite);
		f.rbox(0, .86, .165, .22, .2, .01, .004, M.plasticBlack, { cast: false });
		for (const s of [-1, 1]) f.rbox(s * .05, .88, .19, .03, .05, .05, .008, s < 0 ? M.plasticRed : M.plasticBlue, { cast: false });
		f.cyl(0, 1.2, 0, .13, .34, M.ivBag, {
			seg: 22,
			cast: false
		});
		f.cyl(0, 1.06, 0, .12, .06, M.ivLine, {
			seg: 20,
			cast: false
		});
		f.cyl(.2, .7, .05, .034, .36, M.plasticWhite, { seg: 12 });
		this.col(x, y, z, yaw, .18, .18, 1.35, "metal", { nav: false });
	}
	/** box ambulance, rear doors open towards +z, cab at -z. 6.1 x 2.15 m */
	ambulance(x, y, z, yaw, lights) {
		const M = this.M, f = this.F(x, y, z, yaw), body = M.painted.white, W = 2.15, fl = .72, H = 1.98, z1 = 3.05, zc = 1.15, L = 3.8;
		const cab = geo("ambcab", () => {
			const s = new THREE.Shape([
				[-3.02, .5],
				[-3.06, .86],
				[-2.96, 1.14],
				[-2.05, 1.32],
				[-1.42, 2.14],
				[-.7, 2.2],
				[-.7, .5]
			].map(([a, b]) => new THREE.Vector2(a, b)));
			const g = new THREE.ExtrudeGeometry(s, {
				depth: 1.84,
				bevelEnabled: true,
				bevelThickness: .07,
				bevelSize: .07,
				bevelSegments: 4
			});
			g.translate(0, 0, -.92);
			g.rotateY(-PI / 2);
			return g;
		});
		f.put(cab, body, new THREE.Matrix4());
		const glassAt = (a, b, w, m = M.carGlass || M.plasticBlack) => {
			const d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
			f.box(0, (a[1] + b[1]) / 2 + Math.cos(t) * .075, (a[0] + b[0]) / 2 - Math.sin(t) * .075, w, .012, d * .86, m, {
				rx: -t,
				cast: false
			});
		};
		glassAt([-2.05, 1.32], [-1.42, 2.14], 1.66);
		for (const s of [-1, 1]) {
			const sx = s * .995;
			f.put(geo("ambwin" + s, () => {
				const g = new THREE.ShapeGeometry(new THREE.Shape([
					[-1.86, 1.36],
					[-1.38, 1.98],
					[-.98, 2.02],
					[-.98, 1.36]
				].map(([a, b]) => new THREE.Vector2(a, b))));
				g.rotateY(-PI / 2);
				if (s > 0) {
					const ix = g.index.array;
					for (let i = 0; i < ix.length; i += 3) {
						const t = ix[i];
						ix[i] = ix[i + 2];
						ix[i + 2] = t;
					}
					g.computeVertexNormals();
				}
				return g;
			}), M.plasticBlack, f._lm(sx, 0, 0, 1, 1, 1), false);
			for (const zz of [-1.95, -.9]) f.box(sx, 1, zz, .008, .9, .012, M.plasticBlack, { cast: false });
			f.rbox(sx, 1.16, -1.06, .03, .03, .14, .01, M.plasticBlack, { cast: false });
			f.rbox(s * 1.2, 1.5, -1.86, .2, .32, .08, .03, M.plasticBlack);
			f.tube(V(s * .98, 1.4, -1.82), V(s * 1.12, 1.48, -1.86), .014, M.plasticBlack);
			f.rbox(s * .72, .95, -3.09, .34, .2, .05, .02, M.plasticWhite, { cast: false });
			f.cyl(s * .72, .95, -3.118, .07, .008, M.chrome, {
				rx: PI / 2,
				seg: 18,
				cast: false
			});
			f.rbox(s * .95, .95, -3.06, .1, .18, .05, .02, M.painted.orange, { cast: false });
		}
		f.rbox(0, .58, -3.12, 2.04, .26, .16, .04, M.plasticBlack);
		f.box(0, .93, -3.125, .86, .22, .012, M.plasticBlack, { cast: false });
		for (let i = 0; i < 4; i++) f.box(0, .86 + i * .05, -3.133, .84, .014, .012, M.steel, { cast: false });
		f.box(0, .58, -3.205, .46, .11, .004, M.paper, { cast: false });
		f.rbox(0, 2.7, zc, W, .09, L, .04, body);
		f.box(0, .69, zc, W, .1, L, M.painted.gray);
		f.box(0, 1.71, -.72, W, H, .06, body);
		for (const s of [-1, 1]) {
			f.rbox(s * (W / 2 - .03), 1.71, zc, .07, 2.04, L, .025, body);
			const a = f.world(s * 1.0819999999999999, 0, 0), q = this.F(a.x, y, a.z, yaw + s * PI / 2);
			this.art(q, "livery", s * -1.15, 1.62, 0, 3.4, { h: .85 });
			f.rbox(s * 1.087, 2.36, zc, .03, .12, .34, .01, M.plasticRed, { cast: false });
			f.box(s * 1.081, .86, zc, .01, .2, 3.6999999999999997, M.painted.orange, { cast: false });
		}
		f.box(0, .744, zc, 2.01, .008, 3.6999999999999997, M.floorDiamond, {
			cast: false,
			tile: 1
		});
		f.box(0, 1.71, -.6839999999999999, 2.01, 1.88, .01, M.plasticCream, { cast: false });
		f.rbox(-.72, .96, zc, .52, .46, 3.1999999999999997, .02, M.plasticCream);
		f.rbox(-.72, 1.23, zc, .52, .09, 3.1799999999999997, .03, M.vinylPad);
		f.rbox(.82, 2.1399999999999997, zc, .34, .6, 3.5, .02, M.plasticCream);
		for (let i = 0; i < 4; i++) f.box(.644, 2.1399999999999997, -.19999999999999996 + i * .86, .006, .5, .76, M.glass, { cast: false });
		f.rbox(.86, 1.22, .6499999999999999, .26, .95, 2.2, .02, M.plasticCream);
		for (const k of [.1, .44]) f.box(k, .765, 1.45, .04, .035, 2.6, M.chrome, { cast: false });
		f.box(0, 2.645, zc, .22, .02, 2.4, M.lampCold, { cast: false });
		f.pipe([V(.3, 2.64, 1.75), V(.3, 2.7 - .3, 1.75)], .008, M.chrome, { cast: false });
		f.rbox(.3, 2.7 - .42, 1.75, .13, .24, .03, .012, M.ivBag, { cast: false });
		f.box(-.1, .751, 2.1, .5, .003, .9, M.blood, {
			ry: .3,
			cast: false
		});
		for (const s of [-1, 1]) {
			const c = f.world(s * (W / 2 - .02), 0, z1), q = this.F(c.x, y, c.z, yaw + (s > 0 ? -1 : 1) * -1.95 * 1);
			q.rbox(-s * .52, 1.69, 0, 1.02, 1.9, .05, .015, body);
			q.box(-s * .52, 2.1399999999999997, 0, .62, .62, .056, M.plasticBlack, { cast: false });
			q.box(-s * .94, 1.44, 0, .05, .3, .09, M.chrome, { cast: false });
			for (const v of [.35, .55]) q.box(-s * .52, fl + v, 0, .98, .1, .054, v < .5 ? M.painted.orange : M.plasticYellow, { cast: false });
			f.rbox(s * .94, .62, 3.07, .16, .12, .05, .015, M.plasticRed, { cast: false });
			for (const zz of [-2.2, 2]) {
				f.cyl(s * .98, .4, zz, .47, .05, M.plasticBlack, {
					rz: PI / 2,
					seg: 26,
					cast: false
				});
				f.cyl(s * .93, .38, zz, .38, .26, M.rubber, {
					rz: PI / 2,
					seg: 28
				});
				f.cyl(s * 1.045, .38, zz, .23, .05, M.steel, {
					rz: PI / 2,
					seg: 22
				});
				f.cyl(s * 1.07, .38, zz, .07, .03, M.darkSteel, {
					rz: PI / 2,
					seg: 14,
					cast: false
				});
			}
		}
		f.box(0, .48, zc, 1.5, .3, 4, M.darkSteel);
		f.rbox(0, .44, 3.25, 1.9, .06, .36, .015, M.floorDiamond, { tile: 1 });
		f.rbox(0, 2.31, -1.05, 1.5, .16, .3, .05, M.plasticBlack);
		for (const s of [-1, 1]) f.rbox(s * .48, 2.33, -1.05, .46, .13, .27, .05, s < 0 ? M.lampRed : M.plasticBlue, { cast: false });
		lights.add("emergency", f.world(-.48, 2.62, -1.05), {
			dir: f.world(-1, 2.2, -2.6).sub(f.world(-.48, 2.62, -1.05)),
			intensity: 40,
			range: 12,
			flicker: 2
		});
		lights.add("cold", f.world(0, 2.5, 2.7), {
			dir: f.world(0, .2, 4.6).sub(f.world(0, 2.5, 2.7)),
			intensity: 34,
			range: 8,
			angle: 1.1
		});
		this.col(...this._at(f, 0, 0, y), yaw, W / 2, 3.15, 2.7, "metal", { decal: true });
	}
};
export { daub as a, paper as c, text as d, RoofKit as f, cross as i, rnd as l, Sheet as n, face as o, age as r, lines as s, WardKit as t, std as u };
