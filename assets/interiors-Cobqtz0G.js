import * as THREE from "three";
// src/world/interiors.js
var rng = (seed) => () => ((seed = seed * 16807 % 0x7fffffff) - 1) / 0x7ffffffe;
var InteriorKit = class {
	constructor(kit) {
		this.kit = kit;
		this.M = kit.M;
		this.L = kit.level;
		this.r = rng(4242);
	}
	/** placer for a piece at (x, z) facing yaw: b(u, y, v, w, h, d, mat, o) */
	_at(x, z, yaw) {
		const c = Math.cos(yaw), s = Math.sin(yaw), k = this.kit;
		const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
		const b = (u, y, v, w, h, d, mat, o = {}) => {
			const [px, pz] = P(u, v);
			k.box(px, y, pz, w, h, d, mat, {
				...o,
				rot: o.rx || o.rz ? {
					x: o.rx || 0,
					y: yaw + (o.ry || 0),
					z: o.rz || 0
				} : yaw + (o.ry || 0),
				col: false
			});
		};
		const cy = (u, y, v, r, h, mat, o = {}) => {
			const [px, pz] = P(u, v);
			k.cyl(px, y, pz, r, h, mat, {
				...o,
				col: false
			});
		};
		return {
			b,
			cy,
			P
		};
	}
	/** one axis-aligned collision box covering a w x d footprint at (x, z) turned by yaw */
	_solid(x, z, yaw, w, d, h, kind = "wood") {
		const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
		const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
		this.L.addBox(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, h, z + hz), { kind });
	}
	/** one product (or a short facing of them) standing on a shelf at u..u+w, depth v; returns the
	*  width used. Cartons carry a printed label band, cans and bottles come two or three deep. */
	_item(b, cy, u, y, v, maxW, depth = .3) {
		const M = this.M, r = this.r, c = M.stock[r() * M.stock.length | 0], t = r();
		if (t < .36) {
			const w = Math.min(maxW, .05 + r() * .13), h = .1 + r() * .2, d = Math.min(depth, .06 + r() * .12);
			const ry = (r() - .5) * .25, tip = r() < .06;
			b(u + w / 2, y, v, w, h, d, c, {
				ry,
				cast: false,
				rz: tip ? .5 : 0
			});
			if (!tip) b(u + w / 2, y + h * (.3 + r() * .3), v, w + .004, h * .22, d + .004, r() < .7 ? M.stockLabel : M.stock[r() * M.stock.length | 0], {
				ry,
				cast: false
			});
			return w;
		}
		if (t < .66) {
			const rr = .028 + r() * .012, h = .08 + r() * .06, n = 1 + (r() * 3 | 0);
			for (let k = 0; k < n; k++) for (const dv of [-rr * 1.1, rr * 1.1]) {
				if (2 * rr * (k + 1) > maxW) break;
				const cu = u + rr + k * 2 * rr, cv = v + dv;
				cy(cu, y, cv, rr, h, c, {
					seg: 10,
					cast: false
				});
				cy(cu, y + h, cv, rr * .96, .006, M.stockTin, {
					seg: 10,
					cast: false
				});
			}
			return Math.min(maxW, 2 * rr * n);
		}
		if (t < .86) {
			const rr = .026 + r() * .014, h = .14 + r() * .1, n = 1 + (r() * 2 | 0), glass = r() < .35;
			for (let k = 0; k < n && 2 * rr * (k + 1) <= maxW; k++) {
				const cu = u + rr + k * 2 * rr;
				cy(cu, y, v, rr, h, glass ? M.stockGlass : c, {
					seg: 10,
					cast: false
				});
				if (!glass) cy(cu, y + h * .35, v, rr * 1.02, h * .35, M.stockLabel, {
					seg: 10,
					cast: false
				});
				cy(cu, y + h, v, rr * .55, .03, glass ? M.stockGlass : c, {
					seg: 8,
					cast: false
				});
				cy(cu, y + h + .03, v, rr * .38, .03, glass ? M.stockGlass : c, {
					seg: 8,
					cast: false
				});
				cy(cu, y + h + .06, v, rr * .42, .014, M.stock[r() * M.stock.length | 0], {
					seg: 8,
					cast: false
				});
			}
			return Math.min(maxW, 2 * rr * n);
		}
		const rr = Math.min(maxW / 2, .04 + r() * .03), h = .06 + r() * .06;
		cy(u + rr, y, v, rr, h, r() < .5 ? M.stockGlass : c, {
			seg: 12,
			cast: false
		});
		cy(u + rr, y + h, v, rr * 1.02, .018, M.stock[r() * M.stock.length | 0], {
			seg: 12,
			cast: false
		});
		return 2 * rr;
	}
	/** fill a shelf from u0 to u1 at height y; fill = chance a facing is still stocked */
	_shelfRow(b, cy, u0, u1, y, v, fill, depth) {
		let u = u0;
		while (u < u1 - .05) {
			if (this.r() > fill) {
				u += .08 + this.r() * .22;
				continue;
			}
			u += this._item(b, cy, u, y, v, u1 - u, depth) + .008;
		}
	}
	sofa(x, z, yaw, mat, len = 2) {
		const { b } = this._at(x, z, yaw);
		b(0, 0, 0, len, .12, .86, this.M.woodDark);
		b(0, .12, .04, len - .3, .3, .74, mat);
		const n = len > 1.6 ? 3 : 2, cw = (len - .34) / n;
		for (let i = 0; i < n; i++) b(-len / 2 + .17 + cw * (i + .5), .42, .08, cw - .03, .12, .62, mat, { ry: (this.r() - .5) * .04 });
		b(0, .12, -.33, len - .04, .68, .2, mat);
		for (let i = 0; i < n; i++) b(-len / 2 + .17 + cw * (i + .5), .5, -.2, cw - .04, .36, .12, mat, { rx: -.18 });
		for (const sg of [-1, 1]) b(sg * (len / 2 - .09), .12, 0, .18, .48, .86, mat);
		this._solid(x, z, yaw, len, .86, .8, "wood");
	}
	armchair(x, z, yaw, mat) {
		const { b } = this._at(x, z, yaw);
		b(0, 0, 0, .86, .1, .84, this.M.woodDark);
		b(0, .1, .04, .56, .34, .72, mat);
		b(0, .44, .08, .54, .1, .6, mat);
		b(0, .1, -.32, .86, .76, .2, mat);
		for (const sg of [-1, 1]) b(sg * .34, .1, 0, .18, .5, .84, mat);
		this._solid(x, z, yaw, .86, .84, .86);
	}
	coffeeTable(x, z, yaw, w = 1.1, d = .6) {
		const { b, P } = this._at(x, z, yaw), M = this.M;
		b(0, .38, 0, w, .05, d, M.woodDark);
		for (const [u, v] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		]) b(u * (w / 2 - .06), 0, v * (d / 2 - .06), .05, .38, .05, M.woodDark);
		b(0, .12, 0, w - .14, .02, d - .14, M.woodDark);
		b(-w * .2, .43, .05, .24, .012, .3, M.paper, {
			ry: .3,
			cast: false
		});
		const [mx, mz] = P(w * .25, -.08);
		this.kit.cyl(mx, .43, mz, .04, .09, M.enamel, {
			col: false,
			seg: 10
		});
	}
	tvStand(x, z, yaw, crt = true) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, 0, 0, 1.3, .55, .45, M.woodDark);
		b(-.32, .08, .226, .56, .38, .004, M.laminateDark, { cast: false });
		b(.32, .08, .226, .56, .38, .004, M.laminateDark, { cast: false });
		if (crt) {
			b(0, .55, -.02, .62, .5, .5, M.plasticBlack);
			b(0, .6, .232, .5, .38, .01, M.screen);
		} else {
			b(0, .55, 0, .3, .03, .2, M.plasticBlack);
			b(0, .58, 0, .06, .12, .05, M.plasticBlack);
			b(0, .66, 0, 1, .6, .05, M.plasticBlack);
			b(0, .69, .026, .95, .55, .004, M.screen);
		}
		this._solid(x, z, yaw, 1.3, .5, 1.1);
	}
	rug(x, z, yaw, w, d, mat) {
		const { b } = this._at(x, z, yaw);
		b(0, 0, 0, w, .012, d, mat, { cast: false });
	}
	bookshelf(x, z, yaw, w = .9, h = 1.9) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, 0, -.14, w, h, .02, M.woodDark);
		for (const sg of [-1, 1]) b(sg * (w / 2 - .01), 0, 0, .02, h, .3, M.woodDark);
		const shelves = 5;
		for (let i = 0; i <= shelves; i++) {
			const y = .05 + i * (h - .08) / shelves;
			b(0, y, 0, w - .04, .02, .28, M.woodDark);
			if (i === shelves) break;
			let u = -w / 2 + .04;
			while (u < w / 2 - .08) {
				const bw = .025 + this.r() * .04, bh = .16 + this.r() * .12;
				if (this.r() < .12) {
					u += .08;
					continue;
				}
				const tilt = this.r() < .1 ? .25 : 0;
				b(u + bw / 2, y + .02, .01, bw, bh, .17 + this.r() * .06, M.stock[this.r() * M.stock.length | 0], {
					rz: tilt,
					cast: false
				});
				u += bw + .004;
			}
		}
		this._solid(x, z, yaw, w, .32, h);
	}
	woodChair(x, z, yaw, tipped = false) {
		const { b } = this._at(x, z, yaw), M = this.M;
		if (tipped) {
			b(0, .02, .1, .42, .04, .42, M.wood);
			b(0, .2, -.22, .42, .04, .5, M.wood, { rx: Math.PI / 2 });
			for (const u of [-.18, .18]) b(u, .02, .32, .04, .42, .04, M.wood, { rx: Math.PI / 2 });
			return;
		}
		b(0, .44, 0, .42, .04, .42, M.wood);
		for (const [u, v] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		]) b(u * .18, 0, v * .18, .04, .44, .04, M.wood);
		for (const u of [-.18, .18]) b(u, .48, -.19, .04, .46, .04, M.wood);
		b(0, .82, -.19, .4, .1, .03, M.wood);
		b(0, .62, -.19, .36, .05, .02, M.wood);
	}
	diningTable(x, z, yaw, w = 1.6, d = .9, chairs = 4, mess = 0) {
		const { b, P } = this._at(x, z, yaw), M = this.M;
		b(0, .72, 0, w, .04, d, M.wood);
		for (const [u, v] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		]) b(u * (w / 2 - .07), 0, v * (d / 2 - .07), .06, .72, .06, M.wood);
		for (let i = 0; i < chairs; i++) {
			const side = i % 2 ? 1 : -1, u = (Math.floor(i / 2) - (Math.ceil(chairs / 2) - 1) / 2) * (w / Math.ceil(chairs / 2));
			const [cx, cz] = P(u, side * (d / 2 + .25));
			const tip = mess && this.r() < mess;
			this.woodChair(cx + (this.r() - .5) * .12, cz, yaw + (side > 0 ? Math.PI : 0) + (this.r() - .5) * .3, tip);
			b(u, .76, side * (d / 2 - .2), .26, .012, .26, M.enamel, { cast: false });
		}
		this._solid(x, z, yaw, w, d, .76);
	}
	/** a run of base cabinets with a counter (length along u), optional sink/stove; uppers above */
	counterRun(x, z, yaw, len, o = {}) {
		const { b, cy } = this._at(x, z, yaw), M = this.M;
		const top = o.top || M.laminate, front = o.front || M.woodDark;
		b(0, 0, .02, len, .1, .52, M.laminateDark);
		b(0, .1, 0, len, .76, .58, front);
		for (let u = -len / 2 + .3; u < len / 2; u += .6) b(u, .16, .292, .56, .64, .01, front, { cast: false });
		b(0, .86, .02, len + .02, .04, .64, top);
		if (o.sink != null) {
			b(o.sink, .88, .04, .6, .006, .42, M.steel, { cast: false });
			cy(o.sink, .9, -.2, .012, .25, M.chrome, { seg: 8 });
			b(o.sink, 1.13, -.13, .03, .03, .16, M.chrome);
		}
		if (o.stove != null) {
			b(o.stove, .1, .01, .76, .8, .62, M.enamel);
			b(o.stove, .2, .32, .6, .44, .01, M.plasticBlack, { cast: false });
			for (const [du, dv] of [
				[-.18, -.12],
				[.18, -.12],
				[-.18, .14],
				[.18, .14]
			]) cy(o.stove + du, .9, dv, .09, .012, M.plasticBlack, { seg: 12 });
			b(o.stove, .9, -.29, .76, .16, .04, M.enamel);
		}
		if (o.uppers !== false) {
			b(0, 1.45, -.12, len, .7, .34, front);
			for (let u = -len / 2 + .3; u < len / 2; u += .6) b(u, 1.48, .052, .56, .64, .01, front, { cast: false });
		}
		this._solid(x, z, yaw, len, .62, .9);
	}
	fridge(x, z, yaw, open = false) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, 0, 0, .76, 1.75, .7, M.enamel);
		b(0, 1.15, .352, .74, .008, .01, M.laminateDark, { cast: false });
		b(.3, .6, .37, .03, .4, .04, M.chrome);
		b(.3, 1.25, .37, .03, .3, .04, M.chrome);
		if (open) b(-.6, 0, .35, .05, 1.12, .72, M.enamel, { ry: -1.2 });
		this._solid(x, z, yaw, .76, .7, 1.75, "metal");
	}
	bed(x, z, yaw, w = 1.5, mat, messy = true) {
		const { b } = this._at(x, z, yaw), M = this.M, L = 2.05;
		b(0, 0, 0, w, .32, L, M.woodDark);
		b(0, 0, -1.025 + .03, w + .06, 1, .06, M.woodDark);
		b(0, .32, 0, w - .06, .22, 1.9699999999999998, M.mattress);
		for (const u of w > 1.2 ? [-w / 4, w / 4] : [0]) b(u, .54, -1.025 + .3, w > 1.2 ? w / 2 - .1 : w - .2, .12, .36, M.paper);
		b(messy ? .08 : 0, .54, .2, w - .02, .06, L * .62, mat, { ry: messy ? .12 : 0 });
		if (messy) b(-w / 2 - .1, 0, .5, .5, .05, .9, mat, {
			ry: .4,
			cast: false
		});
		this._solid(x, z, yaw, w, L, .6);
	}
	dresser(x, z, yaw, w = 1) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, 0, 0, w, .85, .48, M.woodDark);
		for (let i = 0; i < 3; i++) {
			b(0, .06 + i * .27, .242, w - .06, .24, .01, M.wood, { cast: false });
			b(0, .17 + i * .27, .252, .14, .02, .02, M.chrome, { cast: false });
		}
		b(0, .85, 0, w + .02, .025, .5, M.wood);
		if (this.r() < .5) b(0, .85 - .54 + .06, .38, w - .08, .24, .3, M.wood);
		this._solid(x, z, yaw, w, .5, .88);
	}
	/** double-sided gondola shelving with stock (length along u) */
	gondola(x, z, yaw, len, h = 1.5, stockK = .7) {
		const { b, cy } = this._at(x, z, yaw), M = this.M;
		b(0, 0, 0, len, .12, .9, M.shelf);
		b(0, .12, 0, len, h - .12, .04, M.shelf);
		for (const sg of [-1, 1]) b(sg * len / 2, 0, 0, .04, h, .9, M.shelf);
		b(0, h - .02, 0, len + .06, .04, .1, M.shelf);
		for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) {
			const y = .14 + i * (h - .2) / 3.4;
			b(0, y, sg * .24, len, .025, .42, M.shelf);
			b(0, y - .02, sg * .452, len, .05, .006, M.stockLabel, { cast: false });
			if (i === 3 && h < 1.6) continue;
			this._shelfRow(b, cy, -len / 2 + .05, len / 2 - .05, y + .025, sg * .26, stockK, .3);
		}
		for (let i = 0; i < 6; i++) {
			const sg = this.r() < .5 ? -1 : 1;
			b((this.r() - .5) * len, 0, sg * (.62 + this.r() * .4), .06 + this.r() * .1, .06 + this.r() * .04, .12 + this.r() * .1, M.stock[this.r() * M.stock.length | 0], {
				ry: this.r() * 3,
				cast: false
			});
		}
		this._solid(x, z, yaw, len, .9, h, "metal");
	}
	/** wall shelving, single-sided */
	wallShelf(x, z, yaw, len, h = 1.9, stockK = .6) {
		const { b, cy } = this._at(x, z, yaw), M = this.M;
		b(0, 0, -.2, len, h, .03, M.shelf);
		for (let i = 0; i < 5; i++) {
			const y = .1 + i * (h - .2) / 4.5;
			b(0, y, 0, len, .025, .4, M.shelf);
			b(0, y - .02, .202, len, .05, .006, M.stockLabel, { cast: false });
			this._shelfRow(b, cy, -len / 2 + .05, len / 2 - .05, y + .025, .04, stockK, .3);
		}
		for (const sg of [-1, 1]) b(sg * len / 2, 0, -.01, .03, h, .42, M.shelf);
		this._solid(x, z, yaw, len, .44, h, "metal");
	}
	/** glass-door drink coolers along a wall (doors along u) */
	coolers(x, z, yaw, n = 3) {
		const { b, cy } = this._at(x, z, yaw), M = this.M, w = .76;
		const len = n * w;
		b(0, 0, -.05, len + .06, 2.05, .7, M.painted.dark);
		for (let i = 0; i < n; i++) {
			const u = -len / 2 + w * (i + .5);
			b(u, .1, .32, .7, 1.85, .01, M.coolerGlass, { cast: false });
			for (const sg of [-1, 1]) b(u + sg * (w / 2 - .04), .1, .33, .03, 1.85, .03, M.chrome, { cast: false });
			for (let s = 0; s < 5; s++) {
				const y = .2 + s * .36;
				b(u, y - .015, 0, .68, .015, .55, M.shelf, { cast: false });
				this._shelfRow(b, cy, u - w / 2 + .05, u + w / 2 - .05, y, .1, .5, .2);
			}
			b(u + w / 2 - .08, .8, .35, .03, .5, .03, M.chrome, { cast: false });
		}
		b(0, 1.98, .31, len, .07, .02, M.lampOff, { cast: false });
		this._solid(x, z, yaw, len + .06, .75, 2.05, "metal");
	}
	/** sales counter with a register (length along u); the clerk side is -v */
	counter(x, z, yaw, len, o = {}) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, 0, 0, len, .95, .6, o.front || M.laminateDark);
		b(0, .95, .02, len + .04, .04, .66, o.top || M.laminate);
		b(0, .06, .302, len, .12, .01, M.plasticBlack, { cast: false });
		if (o.register !== false) {
			const ru = o.registerAt ?? -len / 2 + .45;
			b(ru, .99, -.05, .4, .12, .42, M.plasticBlack);
			b(ru, 1.11, -.12, .38, .22, .05, M.plasticBlack, { rx: -.4 });
			b(ru + .05, .99, .2, .3, .09, .14, M.plasticBlack);
			b(ru, 1.18, -.12, .3, .12, .005, M.screen, {
				rx: -.4,
				cast: false
			});
			if (o.drawerOpen) b(ru, .86, -.42, .36, .08, .3, M.plasticBlack);
		}
		this._solid(x, z, yaw, len, .6, 1);
	}
	booth(x, z, yaw, mat) {
		const { b, cy } = this._at(x, z, yaw), M = this.M, W = 1.2;
		for (const sg of [-1, 1]) {
			b(0, 0, sg * .8, W, .34, .46, M.laminateDark);
			b(0, .34, sg * .82, 1.18, .1, .46, mat);
			cy(W / 2 - .01, .39, sg * .59, .05, 1.18, mat, {
				rz: Math.PI / 2,
				ry: yaw,
				seg: 10,
				cast: false
			});
			b(0, 0, sg * 1.08, W, 1.12, .08, M.laminateDark);
			for (let k = -1; k <= 1; k++) b(k * W / 3, .46, sg * 1, W / 3 - .02, .62, .1, mat, { rx: sg * .1 });
			b(0, .44, sg * 1.02, W, .03, .1, M.chrome, { cast: false });
			b(0, 1.12, sg * 1.08, 1.22, .04, .12, M.chrome);
		}
		b(0, .72, 0, 1.1, .035, .75, M.laminate);
		b(0, .715, 0, 1.12, .03, .77, M.chrome, { cast: false });
		cy(0, 0, 0, .035, .72, M.chrome, { seg: 10 });
		cy(0, 0, 0, .22, .02, M.chrome, {
			seg: 16,
			cast: false
		});
		cy(.3, .755, .1, .028, .15, M.vinylRed, {
			seg: 10,
			cast: false
		});
		cy(.22, .755, .12, .026, .14, M.stock[2], {
			seg: 10,
			cast: false
		});
		cy(-.25, .755, -.15, .12, .012, M.enamel, {
			seg: 16,
			cast: false
		});
		this._solid(x, z, yaw, W, 2.24, 1.12);
	}
	stool(x, z, toppled = false) {
		const M = this.M, k = this.kit;
		if (toppled) {
			k.box(x, .18, z, .36, .08, .36, M.vinylRed, {
				rot: {
					x: 1.4,
					y: this.r() * 3,
					z: 0
				},
				col: false
			});
			k.box(x + .2, .04, z, .7, .06, .06, M.chrome, {
				rot: this.r() * 3,
				col: false
			});
			return;
		}
		k.cyl(x, 0, z, .2, .03, M.chrome, {
			col: false,
			seg: 14
		});
		k.cyl(x, .03, z, .035, .68, M.chrome, {
			col: false,
			seg: 10
		});
		k.cyl(x, .7, z, .19, .08, M.vinylRed, {
			col: false,
			seg: 16
		});
	}
	officeDesk(x, z, yaw, paper = true) {
		this.kit.desk(x, z, yaw);
		const { b } = this._at(x, z, yaw), M = this.M;
		if (paper) for (let i = 0; i < 3; i++) b((this.r() - .5) * .8, .765, (this.r() - .5) * .3, .21, .004, .3, M.paper, {
			ry: this.r() * 3,
			cast: false
		});
	}
	fileCabinet(x, z, yaw, open = false) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, 0, 0, .46, 1.32, .62, M.painted.gray);
		for (let i = 0; i < 4; i++) {
			b(0, .04 + i * .32, .312, .42, .29, .01, M.painted.gray, { cast: false });
			b(0, .24 + i * .32, .322, .12, .02, .02, M.chrome, { cast: false });
		}
		if (open) {
			b(0, .68, .52, .42, .28, .45, M.painted.gray);
			for (let i = 0; i < 3; i++) b(0, 0, .6 + i * .3, .24, .005, .32, M.paper, {
				ry: this.r() * 3,
				cast: false
			});
		}
		this._solid(x, z, yaw, .46, .62, 1.32, "metal");
	}
	/** cell bars between two points on a wall line (with a barred door gap left open or shut) */
	bars(x0, z0, x1, z1, h = 2.6, doorAt = null, doorOpen = true) {
		const M = this.M, k = this.kit, len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
		const yaw = Math.atan2(dx, dz) + Math.PI / 2;
		for (let t = .06; t < len; t += .14) {
			if (doorAt != null && t > doorAt && t < doorAt + .95 && doorOpen) continue;
			k.cyl(x0 + dx * t, 0, z0 + dz * t, .014, h, M.bars, {
				col: false,
				seg: 8
			});
		}
		for (const y of [
			.05,
			1.05,
			h - .05
		]) k.box((x0 + x1) / 2, y - .03, (z0 + z1) / 2, len, .06, .05, M.bars, {
			rot: yaw,
			col: false
		});
		if (doorAt != null && doorOpen) {
			const hx = x0 + dx * doorAt, hz = z0 + dz * doorAt, a = Math.atan2(dx, dz) + 1.3;
			for (let t = .07; t < .9; t += .14) k.cyl(hx + Math.sin(a) * t, 0, hz + Math.cos(a) * t, .014, h - .1, M.bars, {
				col: false,
				seg: 8
			});
		}
		const seg = (a, b2) => {
			const ax = x0 + dx * a, az = z0 + dz * a, bx = x0 + dx * b2, bz = z0 + dz * b2;
			this.L.addBox(new THREE.Vector3(Math.min(ax, bx) - .05, 0, Math.min(az, bz) - .05), new THREE.Vector3(Math.max(ax, bx) + .05, h, Math.max(az, bz) + .05), { kind: "metal" });
		};
		if (doorAt == null || !doorOpen) seg(0, len);
		else {
			seg(0, doorAt);
			seg(doorAt + .95, len);
		}
	}
	cot(x, z, yaw) {
		const { b } = this._at(x, z, yaw), M = this.M;
		b(0, .35, 0, .75, .06, 1.9, M.painted.gray);
		b(0, .41, 0, .7, .1, 1.85, M.mattress);
		for (const [u, v] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		]) b(u * .33, 0, v * .88, .05, .35, .05, M.painted.gray);
		this._solid(x, z, yaw, .75, 1.9, .5, "metal");
	}
	gunRack(x, z, yaw, empty = .7) {
		const { b, cy } = this._at(x, z, yaw), M = this.M;
		b(0, 0, -.12, 1.4, 1.8, .04, M.rackSteel);
		b(0, 0, .05, 1.4, .06, .34, M.rackSteel);
		b(0, .06, .2, 1.4, .16, .03, M.rackSteel);
		b(0, 1.24, 0, 1.4, .05, .22, M.rackSteel);
		b(0, 1.29, 0, 1.4, .03, .2, M.rubber, { cast: false });
		for (const sg of [-1, 1]) b(sg * .69, 0, 0, .03, 1.8, .36, M.rackSteel);
		b(.58, 1.55, -.095, .1, .13, .012, M.paper, { cast: false });
		for (let i = 0; i < 6; i++) {
			const u = -.55 + i * .22;
			if (this.r() < empty) {
				b(u, 1.3, .09, .02, .03, .03, M.darkSteel, { cast: false });
				continue;
			}
			const tilt = (this.r() - .5) * .06, shotgun = this.r() < .4, bo = {
				rz: tilt,
				cast: false
			};
			b(u, .06, .06, .045, .32, .13, shotgun ? M.woodDark : M.plasticBlack, bo);
			b(u, .38, .05, .05, .34, .08, M.darkSteel, bo);
			if (!shotgun) b(u, .48, .12, .035, .18, .06, M.darkSteel, {
				rz: tilt,
				rx: -.2,
				cast: false
			});
			b(u, .72, .05, .045, shotgun ? .28 : .3, .06, shotgun ? M.woodDark : M.plasticBlack, bo);
			cy(u, .72, .05, .011, shotgun ? .62 : .5, M.darkSteel, {
				seg: 6,
				cast: false
			});
			if (!shotgun) b(u, .72, .01, .02, .04, .04, M.darkSteel, bo);
		}
		this._solid(x, z, yaw, 1.4, .4, 1.8, "metal");
	}
	pew(x, z, yaw, len = 3.4, broken = false) {
		const { b } = this._at(x, z, yaw), M = this.M;
		const r = broken ? { rz: .06 } : {};
		b(0, .42, 0, len, .05, .42, M.woodDark, r);
		b(0, .45, -.22, len, .5, .05, M.woodDark, { rx: -.1 });
		b(0, .3, .3, len, .05, .2, M.woodDark);
		for (const sg of [-1, 1]) b(sg * (len / 2 - .03), 0, -.02, .06, .98, .52, M.woodDark);
		this._solid(x, z, yaw, len, .6, .95);
	}
};
export { InteriorKit as t };
