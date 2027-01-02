import * as THREE from "three";
import { Uint16BufferAttribute, Uint32BufferAttribute } from "three";
import { a as GeoBuilder, i as HEAD, n as rng, r as RoundedBoxGeometry } from "./index-B3rVRZfj.js";
// node_modules/three/examples/jsm/utils/BufferGeometryUtils.js
var _hashFloat64 = /* @__PURE__ */ new Float64Array(1);
var _hashInt32 = new Int32Array(_hashFloat64.buffer);
/**
* Returns a new geometry with vertices for which all similar vertex attributes (within tolerance) are merged.
*
* @param {BufferGeometry} geometry - The geometry to merge vertices for.
* @param {number} [tolerance=1e-4] - The tolerance value.
* @return {BufferGeometry} - The new geometry with merged vertices.
*/
function mergeVertices(geometry, tolerance = 1e-4) {
	tolerance = Math.max(tolerance, Number.EPSILON);
	const indices = geometry.getIndex();
	const attributes = Object.values(geometry.attributes);
	let stride = 0;
	for (const attr of attributes) stride += attr.itemSize;
	const sourceCount = attributes.length > 0 ? attributes[0].count : 0;
	const vertexCount = indices ? indices.count : sourceCount;
	const halfTolerance = tolerance * .5;
	const hashMultiplier = Math.pow(10, Math.log10(1 / tolerance));
	const hashAdditive = halfTolerance * hashMultiplier;
	const quantized = new Float64Array(sourceCount * stride);
	let offset = 0;
	for (const attr of attributes) {
		const itemSize = attr.itemSize;
		for (let i = 0; i < sourceCount; i++) for (let k = 0; k < itemSize; k++) {
			const v = Math.trunc(attr.getComponent(i, k) * hashMultiplier + hashAdditive) + 0;
			quantized[i * stride + offset + k] = v === v ? v : .5;
		}
		offset += itemSize;
	}
	let tableSize = 1;
	while (tableSize < sourceCount * 2) tableSize <<= 1;
	const tableMask = tableSize - 1;
	const table = new Uint32Array(tableSize).fill(0xffffffff);
	const remap = new Uint32Array(sourceCount).fill(0xffffffff);
	const sourceIndicesAll = new Uint32Array(sourceCount);
	const newIndices = new Uint32Array(vertexCount);
	let nextIndex = 0;
	for (let i = 0; i < vertexCount; i++) {
		const index = indices ? indices.getX(i) : i;
		let merged = remap[index];
		if (merged === 0xffffffff) {
			const base = index * stride;
			let hash = -0x7ee3623b;
			for (let k = 0; k < stride; k++) {
				_hashFloat64[0] = quantized[base + k];
				hash ^= _hashInt32[0] ^ _hashInt32[1];
				hash = Math.imul(hash, 0x9e3779b1);
				hash ^= hash >>> 16;
			}
			hash = Math.imul(hash, 0x85ebca6b);
			hash ^= hash >>> 13;
			hash = Math.imul(hash, 0xc2b2ae35);
			hash ^= hash >>> 16;
			let slot = hash & tableMask;
			while (true) {
				const entry = table[slot];
				if (entry === 0xffffffff) {
					sourceIndicesAll[nextIndex] = index;
					merged = nextIndex++;
					table[slot] = index;
					break;
				}
				const otherBase = entry * stride;
				let match = true;
				for (let k = 0; k < stride; k++) if (quantized[otherBase + k] !== quantized[base + k]) {
					match = false;
					break;
				}
				if (match) {
					merged = remap[entry];
					break;
				}
				slot = slot + 1 & tableMask;
			}
			remap[index] = merged;
		}
		newIndices[i] = merged;
	}
	const sourceIndices = sourceIndicesAll.subarray(0, nextIndex);
	const buffers = /* @__PURE__ */ new Map();
	const result = geometry.clone();
	for (const name in geometry.attributes) result.setAttribute(name, remapAttribute(geometry.attributes[name], sourceIndices, buffers));
	for (const name in geometry.morphAttributes) result.morphAttributes[name] = geometry.morphAttributes[name].map((attribute) => remapAttribute(attribute, sourceIndices, buffers));
	result.setIndex(nextIndex > 65535 ? new Uint32BufferAttribute(newIndices.buffer, 1) : new Uint16BufferAttribute(newIndices, 1));
	return result;
}
/**
* Copies attribute entries in the order specified by the source vertex indices.
* Preserves raw values, attribute type and metadata. Reuse the same buffer map
* across calls to preserve shared interleaved buffers for the same mapping.
*
* @param {BufferAttribute|InterleavedBufferAttribute} attribute - The source attribute.
* @param {Array<number>|TypedArray} sourceIndices - The source index for each output vertex.
* @param {Map<InterleavedBuffer, InterleavedBuffer>} [buffers] - Shared interleaved buffer copies.
* @return {BufferAttribute|InterleavedBufferAttribute} The remapped attribute.
*/
function remapAttribute(attribute, sourceIndices, buffers = /* @__PURE__ */ new Map()) {
	const interleaved = attribute.isInterleavedBufferAttribute;
	const source = interleaved ? attribute.data : attribute;
	const stride = interleaved ? source.stride : attribute.itemSize;
	let data = interleaved ? buffers.get(source) : void 0;
	if (data === void 0) {
		const array = new source.array.constructor(sourceIndices.length * stride);
		for (let i = 0; i < sourceIndices.length; i++) for (let j = 0; j < stride; j++) array[i * stride + j] = source.array[sourceIndices[i] * stride + j];
		data = interleaved ? new source.constructor(array, stride, source.meshPerAttribute) : new attribute.constructor(array, attribute.itemSize, attribute.normalized, attribute.meshPerAttribute);
		data.setUsage(source.usage);
		if (interleaved) buffers.set(source, data);
	}
	const result = interleaved ? new attribute.constructor(data, attribute.itemSize, attribute.offset, attribute.normalized) : data;
	result.name = attribute.name;
	if (!interleaved) result.gpuType = attribute.gpuType;
	return result;
}
// src/world/hospitalprops.js
var V = (x, y, z) => new THREE.Vector3(x, y, z);
var Y = V(0, 1, 0);
var _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _p = new THREE.Vector3();
var GEO = {};
var geo = (k, f) => GEO[k] || (GEO[k] = f());
var BOX = () => geo("box", () => new THREE.BoxGeometry(1, 1, 1));
var CYL = (seg) => geo("cyl" + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1));
var RBOX = (sx, sy, sz, r) => geo(`rb${sx.toFixed(3)}_${sy.toFixed(3)}_${sz.toFixed(3)}_${r}`, () => mergeVertices(new RoundedBoxGeometry(sx, sy, sz, Math.max(sx, sy, sz) < .16 ? 1 : 2, Math.min(r, sx / 2, sy / 2, sz / 2) * .999)));
var TORUS = (k) => geo("tor" + k, () => new THREE.TorusGeometry(1, k, 8, 28));
/** a local frame: put primitives relative to (x, y, z, yaw) */
var Frame = class {
	constructor(gb, x, y, z, yaw = 0, roll = 0) {
		this.gb = gb;
		this.yaw = yaw;
		this.m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, yaw, 0, "YXZ")), V(1, 1, 1));
	}
	put(g, mat, lm, cast = true, tile = 1.5) {
		_l.multiplyMatrices(this.m, lm);
		this.gb.add(g, _l, mat, tile, { cast });
	}
	_lm(cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
		return new THREE.Matrix4().compose(_p.set(cx, cy, cz), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
	}
	/** centred box */
	box(cx, cy, cz, sx, sy, sz, mat, o = {}) {
		this.put(BOX(), mat, this._lm(cx, cy, cz, sx, sy, sz, o.rx, o.ry, o.rz), o.cast !== false, o.tile ?? 1.5);
	}
	/** centred rounded box (radius in metres) */
	rbox(cx, cy, cz, sx, sy, sz, r, mat, o = {}) {
		this.put(RBOX(sx, sy, sz, r), mat, this._lm(cx, cy, cz, 1, 1, 1, o.rx, o.ry, o.rz), o.cast !== false, o.tile ?? 1.5);
	}
	/** centred cylinder along y (rx / rz turn it) */
	cyl(cx, cy, cz, r, h, mat, o = {}) {
		this.put(CYL(o.seg || 14), mat, this._lm(cx, cy, cz, r, h, r, o.rx, o.ry, o.rz), o.cast !== false, o.tile ?? 1.5);
	}
	/** tube between two local points */
	tube(a, b, r, mat, o = {}) {
		const d = new THREE.Vector3().subVectors(b, a), L = d.length();
		if (L < 1e-4) return;
		const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
		this.put(CYL(o.seg || 8), mat, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V(r, L, r)), o.cast !== false, 1);
	}
	/** polyline of tubes with a ball at each joint */
	pipe(pts, r, mat, o = {}) {
		for (let i = 0; i + 1 < pts.length; i++) this.tube(pts[i], pts[i + 1], r, mat, o);
	}
	/** torus (wheel) in the plane perpendicular to the local x axis by default */
	ring(cx, cy, cz, R, r, mat, o = {}) {
		this.put(TORUS(+(r / R).toFixed(3)), mat, this._lm(cx, cy, cz, R, R, R, o.rx || 0, o.ry ?? Math.PI / 2, o.rz || 0), o.cast !== false, 1);
	}
	/** a local point in world space */
	world(lx, ly, lz) {
		return V(lx, ly, lz).applyMatrix4(this.m);
	}
};
var HospitalKit = class {
	constructor(kit) {
		this.kit = kit;
		this.M = kit.M;
		this.level = kit.level;
	}
	get gb() {
		return this.kit.gb;
	}
	F(x, y, z, yaw = 0, roll = 0) {
		return new Frame(this.kit.gb, x, y, z, yaw, roll);
	}
	/** collider: the axis-aligned bounds of a local box (hx, hz half extents) turned by yaw */
	col(x, y, z, yaw, hx, hz, h, kind = "metal", o = {}) {
		const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
		const ax = hx * c + hz * s, az = hx * s + hz * c;
		this.level.addBox(V(x - ax, y + (o.y0 || 0), z - az), V(x + ax, y + h, z + az), {
			kind,
			nav: o.nav,
			noDecal: !o.decal,
			porous: o.decal ? void 0 : o.porous ?? .25
		});
	}
	/** collider along a straight segment (thin barriers: rails, counters) */
	colLine(a, b, y0, y1, t = .05, kind = "metal") {
		t = Math.max(t, .16);
		this.level.addBox(V(Math.min(a[0], b[0]) - t, y0, Math.min(a[1], b[1]) - t), V(Math.max(a[0], b[0]) + t, y1, Math.max(a[1], b[1]) + t), {
			kind,
			noDecal: true,
			porous: .3
		});
	}
	/**
	* Electric ward bed. o.sheet: 'made' | 'messy' | 'stripped'; o.rails: 'up' | 'down' | 'half';
	* o.back: backrest angle (rad); o.body: a covered body under the sheet; o.blood: a stain.
	*/
	bed(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 97 + z * 31 + y * 7));
		const L = 2.12, Wd = .98, deck = .56, back = o.back ?? (r() < .5 ? .35 : .08);
		if (!o.body && this.level) (this.level.beds ||= []).push({
			x,
			y,
			z,
			yaw,
			top: y + deck + .17,
			back
		});
		const rails = o.rails ?? (r() < .6 ? "up" : "down");
		f.rbox(0, .2, 0, .8, .12, 1.77, .03, M.plasticCream);
		f.box(0, .12, 0, .12, .06, 1.82, M.darkSteel);
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
			const cx = sx * (Wd / 2 - .13), cz = sz * (L / 2 - .16);
			f.cyl(cx, .13, cz, .035, .1, M.darkSteel, { seg: 10 });
			f.cyl(cx, .062, cz + .03, .062, .05, M.rubber, {
				rz: Math.PI / 2,
				seg: 14
			});
			f.box(cx, .1, cz - sz * .08, .05, .02, .09, M.plasticRed, { cast: false });
		}
		f.box(0, .38, -.25, .16, .3, .16, M.steel);
		f.box(0, .51, .25, .9199999999999999, .04, L * .55, M.darkSteel);
		const hipZ = -.12, backLen = .8600000000000001;
		const mH = .15;
		f.rbox(0, .635, .42000000000000004, .86, mH, L / 2 - .1 - hipZ, .05, M.vinylPad);
		const bz = hipZ - Math.cos(back) * backLen / 2, by = .635 + Math.sin(back) * backLen / 2;
		f.rbox(0, by, bz, .86, mH, backLen, .05, M.vinylPad, { rx: back });
		f.box(0, .5800000000000001 + Math.sin(back) * backLen / 2, bz, .88, .04, backLen * .98, M.darkSteel, { rx: back });
		if (o.sheet !== "stripped") {
			f.rbox(0, .7180000000000001, .42000000000000004, .9199999999999999, .02, L / 2 - .08 - hipZ, .01, M.linen, { cast: false });
			f.rbox(0, by + Math.cos(back) * .08299999999999999, bz + Math.sin(back) * .08299999999999999, .9199999999999999, .02, backLen, .01, M.linen, {
				rx: back,
				cast: false
			});
			for (const sx of [-1, 1]) f.box(sx * (Wd / 2 - .03), .5980000000000001, .42000000000000004, .012, .22, L / 2 - .12 - hipZ, M.linen, { cast: false });
			const pz = hipZ - Math.cos(back) * .6100000000000001, py = .7100000000000001 + Math.sin(back) * .6100000000000001 + .06;
			f.rbox(0, py, pz, .62, .12, .38, .05, M.linen, { rx: back + .15 });
			if (o.sheet === "messy") {
				f.rbox(.05, .778, .55, .88, .09, .5, .04, M.curtain.sand, { ry: .12 });
				const ds = rails === "up" ? 0 : -1;
				if (ds) {
					f.rbox(ds * (Wd / 2 - .02), .7530000000000001, .6, .14, .05, .46, .02, M.curtain.sand, {
						rz: -.5 * ds,
						cast: false
					});
					f.rbox(ds * .54, .4780000000000001, .62, .03, .5, .44, .015, M.curtain.sand, {
						rz: .06 * ds,
						cast: false
					});
				}
			} else f.rbox(0, .7530000000000001, L / 2 - .42, .94, .06, .42, .03, M.curtain.sand);
			if (o.body) {
				f.rbox(0, .8180000000000001, .35, .42, .16, 1, .07, M.linen);
				f.rbox(0, by + .16, bz + .2, .46, .2, .62, .09, M.linen, { rx: back });
			}
			if (o.blood) f.box(.12, .7300000000000001, .05, .36, .004, .42, M.blood, {
				cast: false,
				ry: .4
			});
		}
		f.rbox(0, .8400000000000001, -1.03, Wd, .62, .06, .03, M.plasticCream);
		f.rbox(0, .7300000000000001, L / 2 - .03, Wd, .36, .06, .03, M.plasticCream);
		f.box(0, .8, L / 2 - .065, Wd * .55, .1, .012, M.laminateDark, { cast: false });
		for (const sx of [-1, 1]) f.box(sx * (Wd / 2 - .14), 1.03, -1.03, .18, .08, .07, M.plasticBlack, { cast: false });
		for (const sx of [-1, 1]) {
			const up = rails === "up" || rails === "half" && sx > 0;
			const rx = sx * .52, y0 = up ? .66 : .4600000000000001, y1 = up ? .9400000000000001 : .6000000000000001;
			for (const [cz, len] of [[-.42, .72], [.48, .7]]) {
				f.rbox(rx, y1, cz, .04, .05, len, .018, M.plasticCream);
				f.rbox(rx, y0, cz, .03, .035, len - .04, .012, M.plasticCream);
				for (const e of [-1, 1]) f.rbox(rx, (y0 + y1) / 2, cz + e * (len / 2 - .04), .03, y1 - y0, .06, .012, M.plasticCream);
				if (up) f.box(rx + sx * .012, y1 - .07, cz - len * .2, .01, .05, .12, M.laminateDark, { cast: false });
			}
		}
		if (o.pole !== false && r() < .5) this.ivPole(...f.world(-.74, 0, -1.06 + .35).toArray(), { seed: r() * 999 });
		this.col(x, y, z, yaw, .54, L / 2, .81, "metal", { porous: .6 });
	}
	/** emergency stretcher: pad on a scissor base, fold-down rails, push bars. o.tipped knocks it on its side */
	gurney(x, y, z, yaw, o = {}) {
		const M = this.M;
		const f = this.F(x, y + (o.tipped ? .37 : 0), z, yaw, o.tipped ? 1.45 : 0), L = 1.95, top = .78;
		for (const sx of [-1, 1]) f.box(sx * .22, .12, 0, .05, .05, 1.7, M.steel);
		for (const sz of [-1, 1]) {
			f.box(0, .12, sz * (L / 2 - .16), .5, .05, .05, M.steel);
			for (const sx of [-1, 1]) {
				f.cyl(sx * .22, .09, sz * (L / 2 - .16), .025, .06, M.darkSteel, { seg: 8 });
				f.cyl(sx * .22, .055, sz * (L / 2 - .16), .055, .045, M.rubber, {
					rz: Math.PI / 2,
					seg: 12
				});
			}
		}
		for (const sx of [-1, 1]) for (const k of [-1, 1]) f.tube(V(sx * .2, .14, k * .45), V(sx * .2, .7000000000000001, -k * .45), .018, M.steel);
		f.box(0, .72, 0, .56, .04, 1.83, M.steel);
		f.rbox(0, .81, .25, .54, .08, L * .62, .035, o.pad || M.padGreen);
		f.rbox(0, .9400000000000001, -.62, .54, .08, .62, .035, o.pad || M.padGreen, { rx: -.42 });
		for (const zz of [0, .55]) f.box(0, .855, zz, .58, .012, .05, M.plasticBlack, { cast: false });
		for (const sx of [-1, 1]) {
			const down = o.railsDown;
			f.pipe([V(sx * .33, top + (down ? -.02 : .22), -.5), V(sx * .33, top + (down ? -.02 : .22), .55)], .014, M.chrome);
			for (const zz of [-.45, .5]) f.tube(V(sx * .33, .74, zz), V(sx * .33, top + (down ? -.02 : .22), zz), .012, M.chrome);
		}
		for (const sz of [-1, 1]) f.pipe([
			V(-.25, .8, sz * .995),
			V(-.25, 1.08, sz * 1.075),
			V(.25, 1.08, sz * 1.075),
			V(.25, .8, sz * .995)
		], .014, M.chrome);
		if (o.sheet) f.rbox(0, .86, .2, .58, .015, L * .55, .006, M.linen, { cast: false });
		if (o.bag) f.rbox(.02, .9400000000000001, .15, .48, .2, 1.6, .09, M.rubber);
		if (o.tipped) this.col(x, y, z, yaw, .55, 1.075, .75);
		else this.col(x, y, z, yaw, .36, 1.075, .9);
	}
	/** IV stand: five-star base on casters, chrome pole, hook crown, bags, drip lines, a pump */
	ivPole(x, y, z, o = {}) {
		const M = this.M, r = rng(o.seed ?? Math.floor(x * 53 + z * 29)), f = this.F(x, y, z, r() * 6.28);
		const H = 2.05;
		for (let i = 0; i < 5; i++) {
			const a = i * 1.2566, ex = Math.cos(a) * .3, ez = Math.sin(a) * .3;
			f.tube(V(0, .1, 0), V(ex, .07, ez), .016, M.chrome);
			f.cyl(ex, .03, ez, .026, .04, M.plasticBlack, {
				seg: 8,
				cast: false
			});
		}
		f.cyl(0, .11, 0, .035, .05, M.plasticBlack, { seg: 10 });
		f.cyl(0, 1.075, 0, .013, 1.9499999999999997, M.chrome, { seg: 8 });
		for (let i = 0; i < 4; i++) {
			const a = i * Math.PI / 2;
			f.pipe([
				V(0, 1.9999999999999998, 0),
				V(Math.cos(a) * .12, H, Math.sin(a) * .12),
				V(Math.cos(a) * .14, 1.9999999999999998, Math.sin(a) * .14)
			], .006, M.chrome, { cast: false });
		}
		const bags = o.bags ?? 1 + Math.floor(r() * 2);
		for (let i = 0; i < bags; i++) {
			const a = i * Math.PI, bx = Math.cos(a) * .14, bz = Math.sin(a) * .14, fill = .3 + r() * .7;
			f.rbox(bx, 1.8499999999999999, bz, .13, .24, .03, .012, M.ivBag, { cast: false });
			f.box(bx, 1.7299999999999998 + fill * .1, bz, .11, .18 * fill, .02, M.ivLine, { cast: false });
			f.cyl(bx, 1.67, bz, .01, .06, M.ivLine, {
				seg: 6,
				cast: false
			});
			const sw = (r() - .5) * .3;
			f.pipe([
				V(bx, 1.64, bz),
				V(bx * .6 + sw, 1.35, bz * .6),
				V(.18 + sw, .85, .1),
				V(.35 + sw, .75, .25)
			], .003, M.ivLine, {
				cast: false,
				seg: 5
			});
		}
		if (o.pump !== false && r() < .7) {
			f.rbox(0, 1.25, .07, .16, .22, .12, .02, M.plasticCream);
			f.box(0, 1.3, .132, .1, .05, .004, M.screenLit || M.screen, { cast: false });
			f.box(0, 1.2, .132, .1, .06, .004, M.plasticBlack, { cast: false });
		}
		this.level.addBox(V(x - .08, y, z - .08), V(x + .08, y + 1.9, z + .08), {
			kind: "metal",
			nav: false,
			noDecal: true,
			porous: .15
		});
	}
	/** folding wheelchair. o.tipped lays it on its side */
	wheelchair(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y + (o.tipped ? .33 : 0), z, yaw, o.tipped ? 1.5 : 0);
		const Wd = .62, R = .3;
		for (const sx of [-1, 1]) {
			const wx = sx * .33999999999999997;
			f.ring(wx, R, .12, R, .018, M.rubber);
			f.ring(wx + sx * .035, R, .12, .27, .007, M.chrome, { cast: false });
			f.cyl(wx, R, .12, .03, .06, M.darkSteel, {
				rz: Math.PI / 2,
				seg: 10
			});
			for (let i = 0; i < 6; i++) {
				const a = i * Math.PI / 6;
				f.box(wx, R, .12, .004, .54, .008, M.chrome, {
					rx: a,
					cast: false
				});
			}
			const fx = sx * (Wd / 2 - .02);
			f.pipe([
				V(fx, .52, .18),
				V(fx, .5, -.28),
				V(fx, .18, -.36)
			], .012, M.chrome);
			f.pipe([
				V(fx, .5, .2),
				V(fx, .95, .24),
				V(fx, .97, .34)
			], .012, M.chrome);
			f.rbox(fx, .72, -.02, .05, .035, .3, .012, M.plasticBlack);
			f.tube(V(fx, .52, -.1), V(fx, .7, -.1), .01, M.chrome);
			f.cyl(fx, .07, -.38, .065, .03, M.rubber, {
				rz: Math.PI / 2,
				seg: 12
			});
			f.tube(V(fx, .18, -.36), V(fx, .08, -.38), .01, M.chrome);
			f.box(fx - sx * .06, .16, -.44, .14, .012, .12, M.plasticBlack);
			f.rbox(fx, .96, .36, .03, .03, .12, .01, M.rubber);
		}
		f.box(0, .5, -.05, .58, .02, .42, M.fabric);
		f.box(0, .75, .2, .58, .4, .015, M.fabric, { rx: -.12 });
		for (const k of [-1, 1]) f.tube(V(-.28, .3, k * .12), V(Wd / 2 - .03, .48, -k * .12), .008, M.chrome);
		this.col(x, y, z, yaw, .37, .45, o.tipped ? .7 : .95);
	}
	/** resuscitation trolley: red drawer stack, top tray, defibrillator, oxygen cylinder, CPR board */
	crashCart(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), Wd = .78, D = .52;
		f.rbox(0, .57, 0, Wd, .88, D, .025, M.plasticRed);
		const dh = [
			.12,
			.12,
			.16,
			.2,
			.22
		];
		let yy = .9199999999999999;
		dh.forEach((h, i) => {
			yy -= h;
			const open = o.open === i ? .22 : 0;
			f.rbox(0, yy + h / 2, .265 + open, .72, h - .012, .02, .006, M.plasticRed);
			f.box(0, yy + h - .035, .28200000000000003 + open, Wd * .5, .018, .018, M.chrome, { cast: false });
			if (open) f.box(0, yy + h / 2, D / 2 - open / 2 + .005, .68, h - .03, open, M.plasticRed, { cast: false });
		});
		f.rbox(0, 1.03, 0, .8400000000000001, .05, .5800000000000001, .02, M.plasticCream);
		for (const sx of [-1, 1]) f.box(sx * .42000000000000004, 1.08, 0, .02, .06, .5800000000000001, M.plasticCream);
		f.rbox(-.12, 1.18, -.02, .36, .24, .28, .03, M.plasticYellow);
		f.box(-.12, 1.22, .125, .2, .12, .005, M.screenLit || M.screen, { cast: false });
		for (const k of [-1, 1]) f.rbox(.2 + k * .06, 1.1, .05, .08, .06, .14, .02, M.plasticBlack);
		f.cyl(.47000000000000003, .55, .05, .07, .8, M.painted.green, { seg: 14 });
		f.cyl(.47000000000000003, .98, .05, .045, .06, M.steel, { seg: 10 });
		f.box(.42000000000000004, .55, .05, .02, .04, .18, M.darkSteel);
		f.rbox(0, .62, -.26 - .03, .68, .7, .025, .01, M.plasticYellow);
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(sx * (Wd / 2 - .06), .04, sz * (D / 2 - .06), .045, .04, M.rubber, {
			rz: Math.PI / 2,
			seg: 12
		});
		this.col(x, y, z, yaw, .51, .3, 1.28, "metal", { decal: true });
	}
	/** procedure light: ceiling mount, articulated arms and two dished heads. Returns the head centres (world) */
	orLamp(x, ceilY, z, yaw = 0, o = {}) {
		const M = this.M, f = this.F(x, ceilY, z, yaw);
		f.cyl(0, -.05, 0, .2, .1, M.plasticCream, { seg: 20 });
		f.cyl(0, -.4, 0, .04, .6, M.plasticCream, { seg: 12 });
		const heads = [];
		for (const [a, len, drop] of [[
			.3,
			.9,
			1.15
		], [
			2.6,
			.75,
			1
		]]) {
			const ex = Math.cos(a) * len, ez = Math.sin(a) * len;
			f.pipe([
				V(0, -.7, 0),
				V(ex * .9, -.72, ez * .9),
				V(ex, -drop + .15, ez)
			], .032, M.plasticCream);
			const tilt = .35;
			f.cyl(ex, -drop, ez, .36, .12, M.plasticCream, {
				seg: 28,
				rx: tilt * Math.sin(a),
				rz: -.35 * Math.cos(a)
			});
			f.cyl(ex, -drop - .065, ez, .3, .012, o.off ? M.lampOff : M.lampCold, {
				seg: 28,
				rx: tilt * Math.sin(a),
				rz: -.35 * Math.cos(a),
				cast: false
			});
			f.cyl(ex, -drop - .13, ez, .03, .12, M.chrome, { seg: 8 });
			heads.push(f.world(ex, -drop - .08, ez));
		}
		return heads;
	}
	/** operating table on its column */
	orTable(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .05, 0, .6, .1, .9, .04, M.plasticCream);
		f.rbox(0, .45, 0, .3, .7, .24, .05, M.plasticCream);
		f.box(0, .83, 0, .56, .06, 2, M.stainless);
		f.rbox(0, .9, .1, .52, .08, 1.4, .035, M.padGreen);
		f.rbox(0, .9, -.72, .52, .08, .5, .035, M.padGreen);
		for (const sx of [-1, 1]) f.box(sx * .3, .83, 0, .02, .04, 1.9, M.chrome);
		f.rbox(.75, .86, -.25, .12, .05, .6, .02, M.padGreen, { ry: .5 });
		this.col(x, y, z, yaw, .34, 1.02, 1);
	}
	/** cold-room cabinet face: cols x rows stainless doors; o.open: [[c, r], ...] pulled out with a tray */
	morgueCabinet(x, y, z, yaw, cols = 3, rows = 3, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		const dw = .78, dh = .62, Wd = cols * dw + .1, H = rows * dh + .3, D = o.depth || 2.3;
		f.box(0, H / 2, -D / 2, Wd, H, D, M.stainless, { tile: 2 });
		f.box(0, .08, .01, Wd, .16, .04, M.darkSteel);
		for (let c = 0; c <= cols; c++) f.box(-Wd / 2 + .05 + dw * c, .2 + rows * dh / 2, .004, .03, rows * dh, .01, M.darkSteel, { cast: false });
		for (let r = 0; r <= rows; r++) f.box(0, .2 + dh * r, .004, Wd - .08, .03, .01, M.darkSteel, { cast: false });
		f.box(0, H - .05, .02, Wd, .1, .04, M.stainless);
		f.box(0, H - .05, .042, Wd * .5, .05, .004, M.paper, { cast: false });
		const open = new Set((o.open || []).map((q) => q.join(",")));
		for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
			const cx = -Wd / 2 + .05 + dw * (c + .5), cy = .2 + dh * (r + .5);
			if (open.has(c + "," + r)) {
				f.box(cx, cy, 0, .72, .56, .01, M.plasticBlack, { cast: false });
				f.box(cx - dw / 2 + .02, cy, .36, .05, .56, .72, M.stainless, { ry: .08 });
				f.box(cx, cy - dh / 2 + .12, .6, .64, .03, 1.2, M.stainless);
				for (const k of [-1, 1]) f.box(cx + k * (dw / 2 - .09), cy - dh / 2 + .06, .95, .025, .1, .025, M.chrome);
				if (!o.empty) f.rbox(cx, cy - dh / 2 + .22, .55, .52, .18, 1.1, .08, M.rubber);
				const t = f.world(cx, 0, .6);
				this.col(t.x, y, t.z, yaw, dw / 2 - .05, .6, cy - dh / 2 + .32, "metal", { y0: cy - dh / 2 + .05 });
			} else {
				f.rbox(cx, cy, .02, .71, .55, .035, .012, M.stainless);
				f.box(cx + dw / 2 - .1, cy, .05, .05, .2, .035, M.chrome);
				f.box(cx + dw / 2 - .1, cy + .07, .045, .07, .04, .03, M.darkSteel);
				f.box(cx - dw / 2 + .06, cy + dh / 2 - .12, .03, .03, .06, .02, M.darkSteel);
				f.box(cx - dw / 2 + .06, cy - dh / 2 + .12, .03, .03, .06, .02, M.darkSteel);
				f.box(cx - .12, cy + dh / 2 - .1, .03, .14, .06, .004, M.paper, { cast: false });
			}
		}
		const c = f.world(0, 0, -D / 2);
		this.col(c.x, y, c.z, yaw, Wd / 2, D / 2, H, "metal", { decal: true });
	}
	/** autopsy table: fluted stainless top with a drain, pedestal, the sink at its foot */
	autopsyTable(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.rbox(0, .4, -.5, .36, .8, .36, .04, M.stainless);
		f.box(0, .86, 0, .78, .04, 2.3, M.stainless, { tile: 1 });
		for (const sx of [-1, 1]) f.box(sx * .38, .92, 0, .03, .1, 2.3, M.stainless);
		for (let i = -4; i <= 4; i++) f.box(i * .07, .885, .1, .01, .006, 1.8, M.darkSteel, { cast: false });
		f.cyl(0, .89, .95, .04, .012, M.plasticBlack, {
			seg: 12,
			cast: false
		});
		f.box(0, .9, 1.3, .7, .16, .5, M.stainless);
		f.box(0, .94, 1.3, .6, .1, .4, M.darkSteel, { cast: false });
		f.pipe([
			V(0, .98, 1.52),
			V(0, 1.35, 1.52),
			V(0, 1.38, 1.38)
		], .012, M.chrome);
		if (o.body) f.rbox(0, 1, -.15, .5, .2, 1.75, .08, M.linen);
		if (o.blood) f.box(.08, .882, .6, .3, .003, .7, M.blood, { cast: false });
		this.col(x, y, z, yaw, .42, 1.55, 1);
	}
	/** row of linked waiting seats on a beam. o.missing: seat indices knocked off */
	waitingSeats(x, y, z, yaw, n = 4, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), pitch = .56, L = n * pitch, r = rng(o.seed ?? Math.floor(x * 7 + z * 13));
		const mat = o.mat || M.vinylPad, miss = new Set(o.missing || []);
		f.box(0, .32, 0, L + .06, .06, .08, M.darkSteel);
		for (const lx of [-L / 2 + .2, L / 2 - .2]) {
			f.box(lx, .16, 0, .06, .32, .06, M.darkSteel);
			f.box(lx, .012, 0, .08, .025, .6, M.darkSteel);
		}
		for (let i = 0; i < n; i++) {
			const cx = -L / 2 + pitch * (i + .5);
			if (miss.has(i)) continue;
			f.box(cx, .38, 0, .06, .06, .2, M.darkSteel);
			f.rbox(cx, .44, .02, .5, .07, .48, .025, mat);
			f.rbox(cx, .72, -.24, .5, .48, .06, .025, mat, { rx: .12 });
			if (r() < .15) f.box(cx, .49, .05, .22, .012, .3, M.paper, {
				cast: false,
				ry: r() * 2
			});
		}
		for (let i = 0; i <= n; i++) {
			const cx = -L / 2 + pitch * i;
			f.rbox(cx, .63, -.02, .05, .03, .42, .012, M.plasticBlack);
			f.box(cx, .5, -.18, .03, .26, .03, M.darkSteel);
		}
		this.col(x, y, z, yaw, L / 2 + .03, .3, .9, "metal");
	}
	/**
	* nurses' station: an L or straight counter with a raised transaction ledge facing the corridor,
	* desk level behind with monitors, files, a phone. len along local x; the public faces +z.
	*/
	nurseStation(x, y, z, yaw, len = 3.2, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 17 + z * 3));
		f.box(0, .6, .345, len, 1, .05, M.laminateDark);
		for (let i = 1, n = Math.max(2, Math.round(len / .9)); i < n; i++) f.box(-len / 2 + i * len / n, .6, .372, .012, .98, .004, M.plasticBlack, { cast: false });
		f.box(0, .06, .355, len, .12, .06, M.stainless);
		f.rbox(0, 1.12, .315, len + .06, .045, .36, .015, M.plasticCream);
		f.box(0, 1.1, .135, len, .08, .04, M.laminate);
		f.box(0, 1.31, .175, len - .1, .3, .01, M.glass, { cast: false });
		for (let i = 0, n = Math.max(2, Math.round(len / 1.1)); i <= n; i++) f.cyl(-len / 2 + .05 + i * (len - .1) / n, 1.31, .175, .012, .32, M.chrome, {
			seg: 6,
			cast: false
		});
		this.kit.sign(...f.world(-len / 2 + .55, .85, .377).toArray(), yaw, o.label || "NURSES · 2", {
			bg: "#e9e6dc",
			fg: "#1d3550",
			size: 50,
			w: 512,
			h: 128,
			pw: .7,
			ph: .175
		});
		f.box(0, .74, -.02, len, .035, .65, M.laminate);
		for (const sx of [-1, 1]) f.box(sx * (len / 2 - .02), .6, -.02, .04, 1.2, .65, M.laminateDark);
		f.box(len / 2 - .35, .37, -.05, .6, .7, .55, M.laminate);
		for (let i = 0; i < 3; i++) f.box(len / 2 - .35, .18 + i * .22, -.31, .5, .01, .01, M.chrome, { cast: false });
		for (let i = 0, n = Math.max(1, Math.floor(len / 1.5)); i < n; i++) {
			const mx = -len / 2 + (i + .5) * (len / n);
			this.kit.monitor(...f.world(mx, .76, .05).toArray(), this.yawOf(f) + Math.PI, o.dead ? M.lampOff : M.screenLit || M.screen);
			f.box(mx, .765, -.12, .42, .02, .14, M.plasticBlack, { cast: false });
		}
		for (let i = 0; i < 5; i++) f.box(-len / 2 + .15 + i * .065, .92, .18, .05, .3, .26, [
			M.painted.blue,
			M.painted.red,
			M.painted.white,
			M.painted.green
		][i % 4]);
		for (let i = 0; i < 4; i++) f.box(-.3 + r() * .6, .76 + i * .002, -.1 + r() * .2, .21, .003, .3, M.paper, {
			cast: false,
			ry: r() * 1.2 - .6
		});
		f.rbox(.35, .79, .1, .18, .06, .2, .02, M.plasticCream);
		if (o.chair !== false) {
			const c = f.world(-.2, 0, -.75);
			this.officeChair(c.x, y, c.z, yaw + Math.PI + .4 + r(), r() < .25);
		}
		this.col(x, y, z, yaw, len / 2 + .02, .395, 1.15, "wood", { decal: true });
	}
	yawOf(f) {
		return f.yaw;
	}
	/** swivel task chair on five castors (tipped: on its back) */
	officeChair(x, y, z, yaw, tipped = false) {
		const M = this.M;
		if (tipped) {
			const f = this.F(x, y + .29, z, yaw, -1.56);
			for (let i = 0; i < 5; i++) {
				const a = i * 1.2566 - Math.PI / 2;
				f.box(Math.cos(a) * .14, .06, Math.sin(a) * .14, .28, .03, .04, M.plasticBlack, { ry: -a });
				f.cyl(Math.cos(a) * .27, .025, Math.sin(a) * .27, .025, .03, M.plasticBlack, {
					rz: Math.PI / 2,
					seg: 8,
					cast: false
				});
			}
			f.rbox(0, .48, 0, .48, .08, .48, .03, M.fabric);
			f.rbox(0, .8, -.25, .44, .46, .06, .03, M.fabric, { rx: .1 });
			f.box(0, .55, -.25, .05, .2, .03, M.darkSteel);
			f.cyl(0, .22, 0, .025, .4, M.darkSteel, { seg: 8 });
			this.col(x, y, z, yaw, .35, .45, .6);
			return;
		}
		const f = this.F(x, y, z, yaw);
		for (let i = 0; i < 5; i++) {
			const a = i * 1.2566;
			f.box(Math.cos(a) * .14, .06, Math.sin(a) * .14, .28, .03, .04, M.plasticBlack, { ry: -a });
			f.cyl(Math.cos(a) * .27, .025, Math.sin(a) * .27, .025, .03, M.plasticBlack, {
				rz: Math.PI / 2,
				seg: 8,
				cast: false
			});
		}
		f.cyl(0, .27, 0, .025, .4, M.darkSteel, { seg: 8 });
		f.rbox(0, .48, 0, .48, .08, .48, .03, M.fabric);
		f.rbox(0, .8, -.25, .44, .46, .06, .03, M.fabric, { rx: .1 });
		f.box(0, .55, -.25, .05, .2, .03, M.darkSteel);
	}
	/** snack machine. o.lit: lit display; o.broken: smashed glass, product on the floor */
	vending(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 41 + z * 19));
		const Wd = .92, H = 1.85, D = .82, body = o.body || M.painted.dark, wx1 = .2, wy0 = .42;
		f.box(0, H / 2, -.1, Wd, H, .6199999999999999, body);
		for (const sx of [-1, 1]) f.box(sx * (Wd / 2 - .02), H / 2, .30999999999999994, .04, H, .2, body);
		f.box(-.10500000000000001, 1.7850000000000001, .30999999999999994, .6100000000000001, .13000000000000012, .2, body);
		f.box(-.10500000000000001, wy0 / 2, .30999999999999994, .6100000000000001, wy0, .2, body);
		f.box(.31, H / 2, .30999999999999994, Wd / 2 - .04 - wx1, H, .2, body);
		f.box(-.10500000000000001, 1.07, .21099999999999997, .6100000000000001, 1.3, .002, M.plasticBlack, { cast: false });
		if (o.lit) f.box(-.39, 1.07, .36, .012, 1.24, .012, M.lampCold, { cast: false });
		const cols = [
			M.painted.red,
			M.painted.orange,
			M.painted.yellow,
			M.painted.blue,
			M.painted.green,
			M.painted.white,
			M.painted.teal
		];
		const nc = 5, pitch = .5700000000000001 / nc;
		for (let row = 0; row < 6; row++) {
			const ry = .5 + row * .205;
			f.box(-.10500000000000001, ry - .01, .30999999999999994, .5900000000000001, .01, .19, M.steel, { cast: false });
			f.box(-.10500000000000001, ry - .03, .39799999999999996, .5900000000000001, .028, .006, M.plasticWhite, { cast: false });
			for (let c = 0; c < nc; c++) {
				const cx = -.39 + pitch * (c + .5);
				f.pipe([V(cx, ry + .01, .21999999999999997), V(cx, ry + .01, .38)], .014, M.chrome, {
					cast: false,
					seg: 5
				});
				if (r() < (o.broken ? .55 : .1)) continue;
				const m = cols[Math.floor(r() * cols.length)];
				for (let k = 0; k < 3; k++) f.box(cx, ry + .075, .24999999999999997 + k * .05, pitch * .7, .13, .03, m, { cast: false });
			}
		}
		if (!o.broken) f.box(-.10500000000000001, 1.07, .40499999999999997, .6100000000000001, 1.3, .006, M.glass, { cast: false });
		else for (let i = 0; i < 5; i++) f.box(-.36000000000000004 + r() * .5, .47 + r() * 1.2, .40499999999999997, .05 + r() * .12, .05 + r() * .15, .006, M.glass, {
			cast: false,
			rz: r() * 3
		});
		f.box(.33, 1.15, .415, .2, .5, .012, M.darkSteel, { cast: false });
		f.box(.33, 1.32, .422, .13, .05, .004, o.lit ? M.lampGreen : M.screenLit || M.screen, { cast: false });
		for (let i = 0; i < 12; i++) f.box(.29 + i % 3 * .04, 1.2 - Math.floor(i / 3) * .04, .423, .03, .03, .004, M.steel, { cast: false });
		f.box(.33, .95, .422, .05, .08, .004, M.plasticBlack, { cast: false });
		f.box(-.10500000000000001, .25, .415, .5700000000000001, .16, .02, M.plasticBlack, { cast: false });
		f.box(0, 1.78, .415, .8400000000000001, .1, .01, o.lit ? M.lampCold : M.painted.red, { cast: false });
		if (o.broken) for (let i = 0; i < 7; i++) {
			const p = f.world(-.4 + r() * .9, 0, .51 + r() * .7);
			this.kit.box(p.x, y, p.z, .09, .03, .13, cols[Math.floor(r() * cols.length)], {
				rot: r() * 6.28,
				col: false,
				cast: false
			});
		}
		if (o.lit && o.lights) o.lights.add("cold", f.world(0, 1.2, .71), {
			dir: f.world(0, 1, 1.91).sub(f.world(0, 1.2, .71)),
			intensity: 6,
			range: 3.5,
			angle: 1.3
		});
		this.col(x, y, z, yaw, Wd / 2, D / 2, H, "metal", { decal: true });
	}
	/**
	* cubicle curtain on a ceiling track between two points (world x, z) at ceilY. o.open: 0..1 of
	* the run left bare (the curtain bunches at the a end); o.mat: curtain fabric
	*/
	curtain(a, b, y, ceilY, o = {}) {
		const M = this.M, mat = o.mat || M.curtain.blue;
		const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
		const f = this.F(a[0], ceilY, a[1], Math.atan2(-dz, dx));
		f.box(L / 2, -.02, 0, L, .03, .035, M.plasticCream, { cast: false });
		for (let s = .6; s < L; s += 1.6) f.cyl(s, -0, 0, .006, .04, M.chrome, {
			seg: 6,
			cast: false
		});
		const open = o.open ?? 0, len = Math.max(.35, L * (1 - open));
		const top = ceilY - .06, meshH = .45, bot = y + .28;
		const n = Math.max(6, Math.ceil(len / .07)), bunch = 1 - open < .25 ? .1 : .055;
		const pts = [];
		for (let i = 0; i <= n; i++) {
			const t = i / n, s = t * len, amp = open > 0 ? .035 + (1 - t) * .02 : .045;
			const w = Math.sin(s / bunch * Math.PI) * amp;
			pts.push([a[0] + ux * s - uz * w, a[1] + uz * s + ux * w]);
		}
		const sheet = (y0, y1, m, sway) => {
			const pos = [], idx = [], uv = [], N = (n + 1) * 2;
			for (const side of [0, 1]) for (let i = 0; i <= n; i++) {
				const [px, pz] = pts[i], k = i / n, sx = sway * Math.sin(k * 7.1 + a[0]);
				pos.push(px, y1, pz, px + sx * uz, y0, pz - sx * ux);
				uv.push(k * len / 1.2, (y1 - y0) / 1.2, k * len / 1.2, 0);
			}
			for (let i = 0; i < n; i++) {
				const q = i * 2;
				idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
				const b = N + q;
				idx.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
			}
			const g = new THREE.BufferGeometry();
			g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
			g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
			g.setIndex(idx);
			g.computeVertexNormals();
			this.gb.add(g, new THREE.Matrix4(), m, 1, {
				cast: true,
				keepUV: true
			});
		};
		sheet(top - meshH, top, o.meshMat || M.linen, 0);
		sheet(bot, top - meshH, mat, .04);
	}
	/**
	* MRI scanner: a rounded gantry with a lit bore (axis along local z, mouth facing +z), the patient
	* table running out of it, a quench pipe to the ceiling (o.ceilY) and the yellow 5-gauss line on the floor.
	*/
	mri(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw);
		const GW = 2.1, GH = 2.05, GD = 1.5, BY = 1.1, BR = .36;
		const gantry = geo("mriGantry", () => {
			const s = new THREE.Shape(), w = GW / 2;
			s.moveTo(-1.05, 0);
			s.lineTo(w, 0);
			s.lineTo(w, 1.63);
			s.quadraticCurveTo(w, GH, .6300000000000001, GH);
			s.lineTo(-.6300000000000001, GH);
			s.quadraticCurveTo(-1.05, GH, -1.05, 1.63);
			s.lineTo(-1.05, 0);
			const h = new THREE.Path();
			h.absarc(0, BY, BR, 0, Math.PI * 2, true);
			s.holes.push(h);
			const g = new THREE.ExtrudeGeometry(s, {
				depth: 1.42,
				bevelEnabled: true,
				bevelThickness: .04,
				bevelSize: .035,
				bevelSegments: 3,
				curveSegments: 40
			});
			g.translate(0, 0, -.71);
			return g;
		});
		f.put(gantry, M.plasticCream, f._lm(0, 0, 0, 1, 1, 1));
		f.box(0, .03, 0, 2.12, .06, 1.54, M.darkSteel);
		for (const side of [1, -1]) {
			const fz = side * .785;
			f.ring(0, BY, fz, .41, .045, M.plasticCream, { ry: 0 });
			f.ring(0, BY, fz + side * .004, .66, .012, M.painted.blue, {
				ry: 0,
				cast: false
			});
		}
		f.box(0, 1.43, 0, .12, .012, 1.4, M.lampCold, { cast: false });
		f.box(0, 1.7200000000000002, .795, .34, .13, .01, o.dead ? M.lampOff : M.screenLit || M.screen, { cast: false });
		for (const sx of [-1, 1]) {
			f.box(sx * .62, 1, .792, .16, .22, .012, M.plasticBlack, { cast: false });
			f.cyl(sx * .62, 1.05, .8, .022, .012, M.plasticRed, {
				rx: Math.PI / 2,
				seg: 10,
				cast: false
			});
		}
		const tz1 = 2.9;
		f.rbox(0, .42, 1.875, .5, .84, 2.65 - GD / 2 - .35, .05, M.plasticCream);
		f.box(0, .86, 1.55, .42, .06, 2.6999999999999997, M.darkSteel);
		f.rbox(0, .9149999999999999, 1.55, .56, .05, 2.6999999999999997, .02, M.plasticCream);
		f.rbox(0, .97, 1.85, .5, .06, 1.9999999999999998, .025, M.vinylPad);
		f.rbox(0, 1.06, 2.55, .36, .2, .3, .06, M.plasticCream);
		f.box(0, 1.0899999999999999, 2.55, .2, .08, .31, M.plasticBlack, { cast: false });
		if (o.sheet !== false) f.rbox(.04, 1.015, 1.7999999999999998, .46, .03, .42, .012, M.linen, {
			cast: false,
			ry: .06
		});
		if (o.ceilY) {
			const qx = -.55, qz = -.5, h = o.ceilY - y - GH + .05;
			if (h > .1) {
				f.cyl(qx, GH + h / 2 - .05, qz, .09, h, M.stainless, { seg: 16 });
				f.cyl(qx, 2.0599999999999996, qz, .13, .05, M.darkSteel, { seg: 16 });
			}
		}
		if (o.gauss !== false) {
			const c = [
				[-1.75, -1.65],
				[1.75, -1.65],
				[1.75, 3.4],
				[-1.75, 3.4]
			].map(([lx, lz]) => {
				const p = f.world(lx, 0, lz);
				return [p.x, p.z];
			});
			this.floorLine([...c, c[0]], y, "yellow", .08);
		}
		this.col(x, y, z, yaw, 1.08, .8, GH, "metal", { decal: true });
		const tc = f.world(0, 0, 1.825);
		this.col(tc.x, y, tc.z, yaw, .3, (tz1 - GD / 2) / 2, 1, "metal");
	}
	/** operator console: a long desk with screens, keyboards, the intercom; len along local x, the operator sits on -z */
	controlDesk(x, y, z, yaw, len = 2.4, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), D = .7;
		f.box(0, .74, 0, len, .035, D, M.laminate);
		for (const sx of [-1, 1]) f.box(sx * (len / 2 - .02), .37, 0, .035, .74, .6599999999999999, M.laminateDark);
		f.box(0, .45, D / 2 - .03, len - .04, .55, .02, M.laminateDark);
		const n = Math.max(2, Math.round(len / .8));
		for (let i = 0; i < n; i++) {
			const mx = -len / 2 + (i + .5) * len / n;
			this.kit.monitor(...f.world(mx, .76, .12).toArray(), yaw + Math.PI, o.dead || o.deadOne === i ? M.lampOff : M.screenLit || M.screen);
			f.box(mx, .765, -.12, .42, .02, .14, M.plasticBlack, { cast: false });
		}
		f.cyl(len / 2 - .25, .8, -.05, .05, .05, M.plasticBlack, { seg: 12 });
		f.tube(V(len / 2 - .25, .82, -.05), V(len / 2 - .25, 1, -.12), .006, M.darkSteel, { cast: false });
		if (o.chair !== false) {
			const c = f.world(-.3, 0, -.7);
			this.officeChair(c.x, y, c.z, yaw + Math.PI + .3, false);
		}
		this.col(x, y, z, yaw, len / 2 + .02, .37, .78, "wood", { decal: true });
	}
	/**
	* glazing for a run of map window cells [x0, z0, x1, z1] on a storey with floor height y: a pane
	* (wired glass by default) set in a painted frame in the middle of the wall
	*/
	windowPane(x0, z0, x1, z1, y, o = {}) {
		const M = this.M, mat = o.mat || M.glassWired, fm = o.frame || M.painted.white;
		const alongX = z0 === z1, L = alongX ? x1 - x0 + 1 : z1 - z0 + 1;
		const cx = alongX ? (x0 + x1 + 1) / 2 : x0 + .5, cz = alongX ? z0 + .5 : (z0 + z1 + 1) / 2;
		const f = this.F(cx, y, cz, alongX ? 0 : Math.PI / 2), h = HEAD - 1;
		f.box(0, 1 + h / 2, 0, L - .08, h - .08, .012, mat, {
			cast: false,
			tile: mat.userData.tile || .25
		});
		for (const sy of [1.03, HEAD - .03]) f.box(0, sy, 0, L, .06, .07, fm);
		for (let i = 0; i <= Math.round(L / 1.5); i++) f.box(-L / 2 + .03 + i * (L - .06) / Math.round(L / 1.5), 1 + h / 2, 0, .06, h, .07, fm);
	}
	/** steel records shelving (len along local x, open faces ±z): five shelves of box files and folders, gaps, a few on the floor */
	fileShelf(x, y, z, yaw, len = 2.4, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 31 + z * 17 + y));
		const D = .62, H = 2.1, cols = [
			M.painted.blue,
			M.painted.red,
			M.painted.white,
			M.painted.green,
			M.cardboard,
			M.painted.cream
		];
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * (len / 2 - .02), H / 2, sz * (D / 2 - .02), .035, H, .035, M.painted.gray);
		for (let k = 0; k < 6; k++) {
			const sy = .08 + k * .4;
			f.box(0, sy, 0, len, .025, D, M.painted.gray);
			if (k === 5) break;
			for (let lx = -len / 2 + .06; lx < len / 2 - .1;) {
				const w = .06 + r() * .05, h = .26 + r() * .08;
				if (r() < .12) {
					lx += .2 + r() * .3;
					continue;
				}
				const lean = r() < .08 ? .3 : 0;
				for (const side of [-1, 1]) f.box(lx + w / 2, sy + .012 + h / 2, side * D / 4, w, h, D / 2 - .04, cols[r() * cols.length | 0], {
					rz: lean,
					cast: false
				});
				lx += w + .004;
			}
		}
		for (let i = 0; i < (o.spill ?? 3); i++) f.box(-len / 2 + r() * len, .01 + i * .004, (r() < .5 ? -1 : 1) * (.51 + r() * .4), .24, .006, .31, M.paper, {
			ry: r() * 3,
			cast: false
		});
		this.col(x, y, z, yaw, len / 2 + .03, .33999999999999997, H, "wood", { decal: true });
	}
	/** laundry cart: steel frame, canvas bag of linen, castors */
	linenCart(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw, o.tipped ? 1.5 : 0);
		const W = .6, L = .9, H = .95;
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
			f.box(sx * W / 2, .5549999999999999, sz * L / 2, .025, H, .025, M.chrome);
			f.cyl(sx * W / 2, .05, sz * L / 2, .045, .035, M.rubber, {
				rz: Math.PI / 2,
				seg: 10
			});
		}
		for (const sy of [.12, 1.01]) {
			f.box(0, sy, L / 2, W, .02, .02, M.chrome);
			f.box(0, sy, -.45, W, .02, .02, M.chrome);
			f.box(W / 2, sy, 0, .02, .02, L, M.chrome);
			f.box(-.3, sy, 0, .02, .02, L, M.chrome);
		}
		f.rbox(0, .62, 0, .5599999999999999, .9, .86, .06, M.curtain.blue);
		f.rbox(.02, 1.01, .05, .5, .16, .7, .07, M.linen, { cast: false });
		this.col(x, y, z, yaw, .32999999999999996, .48, o.tipped ? .65 : 1.05, "metal", { porous: .7 });
	}
	/** horizontal boiler / calorifier on saddles, with a flue up to the ceiling (o.ceilY) and a gauge */
	boiler(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), R = .75, L = o.len || 3.2, cy = 1.1, mat = o.mat || M.painted.teal;
		f.cyl(0, cy, 0, R, L, mat, {
			rx: Math.PI / 2,
			seg: 28
		});
		for (const sz of [-1, 1]) {
			f.cyl(0, cy, sz * L / 2, R * .96, .08, M.darkSteel, {
				rx: Math.PI / 2,
				seg: 28
			});
			f.box(0, .25, sz * (L / 2 - .4), R * 1.6, .5, .18, M.darkSteel);
		}
		for (let k = -1; k <= 1; k++) f.cyl(0, cy, k * L / 3, .77, .05, M.darkSteel, {
			rx: Math.PI / 2,
			seg: 28,
			cast: false
		});
		f.cyl(0, 1.85 + .12, L / 2 - .5, .12, .25, M.steel, { seg: 12 });
		f.cyl(.35, 1.3, L / 2 + .05, .08, .03, M.plasticCream, {
			rx: Math.PI / 2,
			seg: 16,
			cast: false
		});
		if (o.ceilY) {
			const h = o.ceilY - y - 1.85;
			if (h > .1) f.cyl(0, 1.85 + h / 2, -L / 2 + .6, .18, h, M.steel, { seg: 14 });
		}
		this.col(x, y, z, yaw, .8, L / 2 + .05, 1.85, "metal", { decal: true });
	}
	/** circulation pump on a plinth with its motor and two pipe stubs */
	pump(x, y, z, yaw) {
		const M = this.M, f = this.F(x, y, z, yaw);
		f.box(0, .08, 0, .9, .16, .6, M.painted.gray);
		f.cyl(-.12, .42, 0, .2, .5, M.painted.blue, {
			rz: Math.PI / 2,
			seg: 18
		});
		f.cyl(.25, .42, 0, .17, .3, M.darkSteel, { seg: 16 });
		for (const sz of [-1, 1]) f.cyl(.25, .42, sz * .3, .09, .3, M.steel, {
			rx: Math.PI / 2,
			seg: 12
		});
		this.col(x, y, z, yaw, .5, .4, .7, "metal", { decal: true });
	}
	/**
	* Standby diesel generator on a concrete plinth, 3.6 m long: engine with its radiator and belt-driven fan at the
	* -x end, alternator and control cabinet at +x, exhaust through the ceiling, day tank beside it. Turns while the zone has power.
	* Returns the control panel: [x, y, z, facing]
	*/
	genset(x, y, z, yaw, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), PI = Math.PI, B = .62, G = M.painted.green, D = M.darkSteel, c = 1.24;
		f.box(0, B / 2, 0, 4.1, B, 1.5, M.concrete || M.painted.gray);
		for (const s of [-1, 1]) f.box(0, .57, s * .752, 4.1, .1, .006, M.hazard || M.painted.yellow, { cast: false });
		for (const s of [-1, 1]) {
			f.box(0, .71, s * .36, 3.7, .16, .09, D);
			for (const k of [
				-1.55,
				-.5,
				.55,
				1.5
			]) f.cyl(k, .65, s * .36, .06, .06, M.rubber, {
				seg: 12,
				cast: false
			});
		}
		f.rbox(-.45, 1.26, 0, 1.55, .62, .56, .03, G);
		f.rbox(-.45, .9, 0, 1.4, .24, .42, .05, D);
		for (let i = 0; i < 6; i++) {
			const X = -1.08 + i * .252;
			f.rbox(X, 1.63, 0, .21, .13, .34, .03, G);
			f.cyl(X, 1.71, 0, .022, .05, M.steel, {
				seg: 8,
				cast: false
			});
			f.tube(V(X, 1.6400000000000001, .16), V(X, 1.3599999999999999, .31), .008, M.steel, {
				seg: 6,
				cast: false
			});
			f.tube(V(X, 1.52, -.28), V(X, 1.52, -.4), .045, M.rusty, { seg: 10 });
			f.box(X, 1.22, .283, .17, .2, .012, D, { cast: false });
		}
		f.tube(V(-1.12, 1.52, -.42), V(.24, 1.52, -.42), .07, M.rusty, { seg: 14 });
		f.cyl(.3, 1.58, -.42, .13, .13, M.steel, {
			rz: PI / 2,
			seg: 20
		});
		f.cyl(.41, 1.58, -.42, .1, .1, D, {
			rz: PI / 2,
			seg: 18
		});
		f.rbox(-.55, 1.3599999999999999, .37, .8, .16, .12, .03, D);
		f.cyl(-.02, 1.29, .4, .075, .3, M.painted.yellow, { seg: 16 });
		f.cyl(-.2, 1.22, .4, .06, .24, M.painted.white, { seg: 16 });
		f.cyl(.1, 1.96, .12, .17, .52, M.galvanized, {
			rz: PI / 2,
			seg: 22
		});
		f.tube(V(.36, 1.96, .12), V(.42, 1.6400000000000001, -.36), .05, M.rubber, { seg: 10 });
		f.box(-1.72, 1.3599999999999999, 0, .16, 1.16, 1.06, D);
		for (let i = 0; i < 15; i++) f.box(-1.805, .84 + i * .074, 0, .012, .03, .96, M.galvanized, { cast: false });
		f.box(-1.72, 1.97, 0, .2, .1, 1.1, G);
		f.cyl(-1.72, 2.04, .2, .04, .05, M.steel, {
			seg: 12,
			cast: false
		});
		f.tube(V(-1.62, 1.8399999999999999, .18), V(-1.2, 1.58, .12), .04, M.rubber, { seg: 10 });
		f.tube(V(-1.62, .9199999999999999, -.2), V(-1.2, 1.08, -.2), .04, M.rubber, { seg: 10 });
		for (const r of [
			.16,
			.27,
			.38,
			.47
		]) f.ring(-1.36, 1.38, 0, r, .006, M.galvanized, {
			ry: PI / 2,
			cast: false
		});
		for (let i = 0; i < 8; i++) {
			const a = i * PI / 4;
			f.tube(V(-1.36, 1.38, 0), V(-1.4, 1.38 + Math.sin(a) * .47, Math.cos(a) * .47), .005, M.galvanized, {
				seg: 5,
				cast: false
			});
		}
		f.cyl(.42, c, 0, .27, .22, M.painted.yellow, {
			rz: PI / 2,
			seg: 24
		});
		f.cyl(1.02, c, 0, .34, .98, G, {
			rz: PI / 2,
			seg: 30
		});
		f.cyl(1.55, c, 0, .3, .1, D, {
			rz: PI / 2,
			seg: 30
		});
		for (let i = 0; i < 9; i++) f.box(.66 + i * .09, 1.583, 0, .02, .014, .3, D, { cast: false });
		f.rbox(1.02, 1.68, 0, .5, .22, .4, .02, M.painted.gray);
		const px = 1.35, pz = .6, py = 1.6;
		f.box(px, 1.02, .54, .08, .8, .08, D);
		f.rbox(px, py, pz, .62, .62, .2, .02, M.painted.gray);
		f.box(px, py, .702, .55, .55, .004, M.painted.dark, { cast: false });
		for (const [i, k] of [
			-.17,
			0,
			.17
		].entries()) {
			f.cyl(px + k, 1.76, .71, .062, .012, M.plasticCream, {
				rx: PI / 2,
				seg: 20,
				cast: false
			});
			f.box(px + k + .012, 1.772, .718, .05, .005, .002, M.plasticRed, {
				rz: .9 - i * .7,
				cast: false
			});
			f.ring(px + k, 1.76, .714, .064, .005, M.chrome, { cast: false });
		}
		for (const k of [-.2, -.12]) f.cyl(px + k, 1.48, .71, .018, .016, M.steel, {
			rx: PI / 2,
			seg: 12,
			cast: false
		});
		f.cyl(1.55, 1.4700000000000002, .72, .034, .04, M.plasticRed, {
			rx: PI / 2,
			seg: 16,
			cast: false
		});
		f.box(1.37, 1.48, .708, .09, .05, .008, M.plasticBlack, { cast: false });
		this.plate(this.F(...f.world(px, 1.375, .706).toArray(), yaw), "EMERGENCY GENERATOR", 0, 0, 0, .5, {
			h: .075,
			bg: "#1b1c1c",
			fg: "#e8e4d4"
		});
		const top = (o.ceilY ?? y + 3.4) - y;
		f.tube(V(.5, 1.58, -.42), V(.62, 1.74, -.42), .07, D, { seg: 14 });
		for (let i = 0; i < 6; i++) f.ring(.62, 1.8 + i * .045, -.42, .075, .016, M.galvanized, {
			rx: PI / 2,
			cast: false
		});
		f.cyl(.62, (2.06 + top) / 2, -.42, .13, top - c - .82, M.galvanized, { seg: 18 });
		for (let h = 2.24; h < top - .1; h += .42) f.cyl(.62, h, -.42, .136, .025, M.steel, {
			seg: 18,
			cast: false
		});
		f.cyl(.62, top - .02, -.42, .22, .03, M.steel, {
			seg: 20,
			cast: false
		});
		for (const k of [-1.05, -.72]) {
			f.rbox(k, .76, .6, .29, .22, .19, .015, M.plasticBlack);
			for (const q of [-.09, .09]) f.cyl(k + q, .885, .6, .014, .03, M.steel, {
				seg: 8,
				cast: false
			});
		}
		f.tube(V(-.81, .9, .6), V(-.3, .96, .3), .012, M.plasticRed, {
			seg: 6,
			cast: false
		});
		f.box(1.5, (1.74 + top) / 2, -.1, .24, top - c - .5, .05, M.galvanized);
		for (const q of [
			-.07,
			0,
			.07
		]) f.tube(V(1.5 + q, 1.69, -.06), V(1.5 + q, top, -.06), .02, M.rubber, {
			seg: 8,
			cast: false
		});
		this.col(x, y, z, yaw, 2.06, .76, 1.8399999999999999, "metal", { decal: true });
		const fan = new THREE.Group();
		for (let i = 0; i < 6; i++) {
			const b = new THREE.Mesh(new THREE.BoxGeometry(.035, .4, .15), D);
			b.position.y = .23;
			b.rotation.y = .6;
			const a = new THREE.Group();
			a.rotation.x = i * PI / 3;
			a.add(b);
			fan.add(a);
		}
		const hub = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .1, 16).rotateZ(PI / 2), D);
		fan.add(hub);
		const w = f.world(-1.5, 1.38, 0), hold = new THREE.Group();
		hold.position.copy(w);
		hold.rotation.y = yaw;
		hold.add(fan);
		this.kit.scene.add(hold);
		fan.traverse((m) => {
			if (m.isMesh) m.castShadow = true;
		});
		let sp = 0;
		const L = this.level;
		this.kit.dynamic.push({
			obj: hold,
			update: (dt) => {
				const m = o.lights?.zonePower(L.zoneAt(w.x, w.z, w.y)) ?? "normal";
				sp += ((m === "normal" ? 26 : m === "flicker" ? 17 : 0) - sp) * Math.min(1, dt * .7);
				if (sp > .02) fan.rotation.x += sp * dt;
			}
		});
		const p = f.world(px, py, .71);
		return [
			p.x,
			p.y,
			p.z,
			[Math.sin(yaw), Math.cos(yaw)]
		];
	}
	/** weatherproof switch cabinet on a stanchion, its door hanging open (the helipad's lighting controls) */
	switchPost(x, y, z, yaw, label) {
		const M = this.M, f = this.F(x, y, z, yaw), PI = Math.PI;
		f.box(0, .01, 0, .3, .02, .3, M.darkSteel);
		for (const s of [-1, 1]) f.box(s * .16, .85, -.06, .045, 1.7, .045, M.galvanized);
		f.box(0, 1.32, 0, .5, .62, .02, M.painted.gray);
		for (const s of [-1, 1]) {
			f.box(s * .24, 1.32, .08, .02, .62, .16, M.painted.gray);
			f.box(0, 1.32 + s * .3, .08, .5, .02, .16, M.painted.gray);
		}
		f.box(0, 1.66, .07, .6, .02, .28, M.galvanized, { rx: .12 });
		f.box(-.25 - .17, 1.32, .34, .5, .6, .02, M.painted.gray, { ry: -.95 });
		for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
			f.box(-.15 + i * .06, 1.44 - r * .15, .035, .048, .1, .05, M.plasticBlack, { cast: false });
			f.box(-.15 + i * .06, 1.455 - r * .15, .066, .016, .034, .02, i === 4 && r ? M.plasticRed : M.plasticCream, { cast: false });
		}
		f.box(0, 1.14, .04, .36, .09, .05, M.darkSteel, { cast: false });
		f.cyl(.11, 1.14, .075, .022, .03, M.lampGreen, {
			rx: PI / 2,
			seg: 12,
			cast: false
		});
		f.cyl(-.1, 1.14, .075, .026, .04, M.plasticRed, {
			rx: PI / 2,
			seg: 12,
			cast: false
		});
		this.kit.sign(...f.world(0, 1.79, .021).toArray(), yaw, label, {
			bg: "#c79a1c",
			fg: "#17150e",
			size: 60,
			w: 512,
			h: 107,
			pw: .62,
			ph: .13
		});
		f.box(0, 1.79, .012, .64, .15, .01, M.galvanized, { cast: false });
		f.tube(V(.1, 1.02, -.02), V(.1, .05, -.02), .022, M.galvanized, { seg: 10 });
		f.tube(V(.1, .05, -.02), V(.1, .05, -.9), .022, M.galvanized, {
			seg: 10,
			cast: false
		});
		this.col(x, y, z, yaw, .27, .12, 1.7, "metal");
	}
	/** double-sided sign hung from the ceiling on two rods */
	hangSign(x, y, z, yaw, text, ceilY, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), w = o.w || 1.4, h = o.h || .32;
		const opts = {
			bg: o.bg || "#1e3e5c",
			fg: o.fg || "#e8ecea",
			size: o.size || 58,
			w: 512,
			h: Math.round(512 * h / w)
		};
		f.box(0, 0, 0, w + .04, h + .04, .05, M.painted.white);
		for (const side of [1, -1]) this.kit.sign(...f.world(0, 0, side * .027).toArray(), f.yaw + (side < 0 ? Math.PI : 0), text, {
			...opts,
			pw: w,
			ph: h
		});
		for (const k of [-1, 1]) f.cyl(k * (w / 2 - .12), (ceilY - y) / 2 + h / 2, 0, .006, ceilY - y - h / 2, M.chrome, {
			seg: 6,
			cast: false
		});
	}
	/** wall-mounted sign (text faces +z of the frame) */
	wallSign(x, y, z, yaw, text, o = {}) {
		const w = o.w || .8, h = o.h || .22;
		{
			const L = this.level, f = L.floorAt(x, y - 1.2, z), bx = x - Math.sin(yaw) * .1, bz = z - Math.cos(yaw) * .1;
			if (L.cell(Math.floor(bx), Math.floor(bz), f) !== 0) console.warn(`[hospital] wall sign "${text}" at ${x},${z} floor ${f} has no wall behind it`);
		}
		this.F(x, y, z, yaw).box(0, 0, -.008, w + .02, h + .02, .012, this.M.painted.white, { cast: false });
		this.kit.sign(x + Math.sin(yaw) * .002, y, z + Math.cos(yaw) * .002, yaw, text, {
			bg: o.bg || "#e9e6dc",
			fg: o.fg || "#1d3550",
			size: o.size || 56,
			w: 512,
			h: Math.round(512 * h / w),
			pw: w,
			ph: h
		});
	}
	/** coloured wayfinding line on the floor between points (follow the blue line to radiology) */
	floorLine(pts, y, color = "blue", w = .1) {
		const m = this.M.painted[color] || this.M.painted.blue;
		for (let i = 0; i + 1 < pts.length; i++) {
			const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
			this.F((ax + bx) / 2, y + .002, (az + bz) / 2, Math.atan2(bx - ax, bz - az)).box(0, 0, 0, w, .003, L + w, m, { cast: false });
		}
	}
	/** corridor crash rail along a wall: a vinyl-faced rail on stand-off brackets. n: wall normal (x, z) */
	bumperRail(a, b, y, n, o = {}) {
		const M = this.M, h = o.h ?? .92, mat = o.mat || M.laminateDark;
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const f = this.F((a[0] + b[0]) / 2 + n[0] * .05, y, (a[1] + b[1]) / 2 + n[1] * .05, Math.atan2(b[0] - a[0], b[1] - a[1]));
		f.rbox(0, h, 0, .04, .14, L, .015, mat);
		f.box(0, h + .055, 0, .045, .012, L, M.plasticCream, { cast: false });
	}
	/** stainless corner guard on an outside wall corner */
	cornerGuard(x, y, z, yaw, h = 1.5) {
		const f = this.F(x, y, z, yaw);
		f.box(.03, h / 2 + .1, 0, .06, h, .004, this.M.stainless, { cast: false });
		f.box(0, h / 2 + .1, .03, .004, h, .06, this.M.stainless, { cast: false });
	}
	/** balcony / gallery railing between points: posts, a round top rail, mid rails or glass infill */
	railing(a, b, y, o = {}) {
		const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), H = o.h || 1.08;
		const f = this.F(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]));
		const n = Math.max(1, Math.round(L / 1.2));
		for (let i = 0; i <= n; i++) f.box(0, H / 2, i * L / n, .05, H, .05, M.stainless);
		f.cyl(0, H + .02, L / 2, .025, L, M.stainless, {
			rx: Math.PI / 2,
			seg: 10
		});
		if (o.glass) for (let i = 0; i < n; i++) f.box(0, H / 2 + .03, (i + .5) * L / n, .012, H - .2, L / n - .1, M.glass, { cast: false });
		else for (const yy of [.35, .7]) f.box(0, yy, L / 2, .02, .025, L, M.stainless);
		f.box(0, .05, L / 2, .08, .1, L, M.stainless);
		this.colLine(a, b, y, y + H, .04);
	}
	/**
	* dress a stair zone: handrails on both sides following the flight, a nosing strip on every tread.
	* o.nosing: material key (default yellow safety strip); o.open: sides with no wall get a railing
	*/
	stairDress(zn, o = {}) {
		const M = this.M, L = this.level, r = zn.ramp, B = L.base[zn.f || 0], X = r.axis === "x";
		const treads = L.stairTreads(zn);
		const w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1;
		const nose = o.nosing ? M.painted[o.nosing] : M.painted.yellow;
		const dir = Math.sign(r.b - r.a);
		const P = (u, w, yy) => X ? V(u, yy, w) : V(w, yy, u);
		for (const t of treads) {
			if (t.k === 0) continue;
			const c = P(t.ua + dir * .025, (w0 + w1) / 2, t.y + .003);
			this.kit.box(c.x, c.y, c.z, X ? .05 : w1 - w0 - .04, .006, X ? w1 - w0 - .04 : .05, nose, {
				col: false,
				cast: false
			});
		}
		const y0 = B + (r.y0 || 0), y1 = B + r.y1;
		for (const [w, nw] of [[w0 + .07, 1], [w1 - .07, -1]]) {
			const a = P(r.a - dir * .3, w, y0 + .9), b = P(r.b + dir * .3, w, y1 + .9);
			const a2 = P(r.a, w, y0 + .9), b2 = P(r.b, w, y1 + .9);
			const f = this.F(0, 0, 0, 0);
			f.pipe([
				a,
				a2,
				b2,
				b
			], .022, M.stainless, { seg: 10 });
			for (let i = 0; i <= 6; i++) {
				const t = i / 6, p = a2.clone().lerp(b2, t);
				const wallP = X ? V(p.x, p.y, w - nw * .07) : V(w - nw * .07, p.y, p.z);
				f.pipe([
					V(p.x, p.y - .02, p.z),
					V(p.x, p.y - .07, p.z).lerp(wallP, .4),
					wallP.setY(p.y - .07)
				], .008, M.stainless, { cast: false });
			}
		}
	}
	/**
	* recessed 600 x 1200 troffer in the ceiling grid with its light. o.flicker / o.off build it as a
	* separate mesh so its diffuser follows the light; o.type: fixture type (fluoro, fluoroWarm, cold)
	*/
	troffer(lights, x, ceilY, z, yaw = 0, o = {}) {
		const M = this.M, type = o.type || "fluoro", key = type === "cold" ? "lampCold" : "lampWhite";
		const sep = o.flicker || o.off;
		const saved = this.kit.gb;
		let group = null;
		if (sep) this.kit.gb = new GeoBuilder(1e3);
		const f = this.F(x, ceilY, z, yaw);
		f.box(0, -.012, 0, .62, .024, 1.22, M.painted.white, { cast: false });
		f.box(0, -.026, 0, .56, .006, 1.16, o.off ? M.lampOff : lights.lampMat(x, z, type, key, false, ceilY - .3), { cast: false });
		for (const k of [-1, 1]) f.box(k * .14, -.03, 0, .012, .006, 1.16, M.painted.white, { cast: false });
		if (sep) {
			group = new THREE.Group();
			this.kit.gb.build(group);
			this.kit.scene.add(group);
			this.kit.gb = saved;
			saved.vis?.trackGroup(group);
		}
		return lights.add(type, V(x, ceilY - .12, z), {
			flicker: o.flicker,
			off: o.off,
			intensity: o.intensity,
			mesh: group || void 0
		});
	}
	/** a drop-ceiling tile hanging from one edge, with the dark plenum showing above (600 mm grid) */
	hangingTile(x, ceilY, z, yaw = 0, o = {}) {
		const M = this.M, f = this.F(x, ceilY, z, yaw);
		f.box(0, -.003, 0, .58, .004, .58, M.plasticBlack, { cast: false });
		f.box(0, -.25, -.29 + Math.cos(1.1) * .29, .58, .015, .58, M.plasticCream, { rx: 1.1 * (o.dir || 1) });
		if (o.wires !== false) {
			f.pipe([
				V(.1, -.01, .05),
				V(.14, -.45, .1),
				V(.08, -.7, .18)
			], .005, M.plasticBlack, { cast: false });
			f.pipe([V(-.15, -.01, -.1), V(-.2, -.35, -.05)], .004, M.painted.red, { cast: false });
		}
	}
	/** an empty grid cell: just the dark hole and a dangling cable */
	missingTile(x, ceilY, z) {
		const f = this.F(x, ceilY, z);
		f.box(0, -.003, 0, .58, .004, .58, this.M.plasticBlack, { cast: false });
		f.pipe([V(.05, -.01, .1), V(.08, -.5, .12)], .005, this.M.plasticBlack, { cast: false });
	}
};
export { HospitalKit as t };
