import { t as modelFile } from "./index-B3rVRZfj.js";
import { t as TownKit } from "./townprops-C7LxRNN9.js";
import { a as daub, c as paper, d as text, i as cross, l as rnd, o as face, r as age, s as lines, t as WardKit } from "./wardprops-D_zymAu-.js";
import * as THREE from "three";
// src/world/metroart.js
var GREEN = "#1d5240", CREAM = "#e4dcc4", GOLD = "#b98a2a", INK = "#16201c", RED = "#8e1b14", SOOT = "#1c1714";
var fill = (g, w, h, c) => {
	g.fillStyle = c;
	g.fillRect(-6, -6, w + 12, h + 12);
};
var mid = (g, s, x, y, c, max) => {
	g.textAlign = "center";
	g.fillStyle = c;
	g.fillText(s, x, y, max);
	g.textAlign = "left";
};
/** redraw a finished picture as mosaic: small tesserae with grout and a little colour drift */
var mosaic = (g, w, h, n = 5) => {
	g.canvas;
	const m = g.getTransform(), src = g.getImageData(m.e, m.f, w, h).data, r = rnd(17);
	g.fillStyle = "#4a453b";
	g.fillRect(-6, -6, w + 12, h + 12);
	for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) {
		const i = (Math.min(h - 1, y + (n >> 1)) * w + Math.min(w - 1, x + (n >> 1))) * 4, k = .86 + r() * .24;
		if (r() < .004) continue;
		g.fillStyle = `rgb(${src[i] * k | 0},${src[i + 1] * k | 0},${src[i + 2] * k | 0})`;
		g.fillRect(x + .4, y + .4, n - .9, n - .9);
	}
};
var bullet = (g, x, y, r) => {
	g.fillStyle = GREEN;
	g.beginPath();
	g.arc(x, y, r, 0, 7);
	g.fill();
	face(g, r * 1.55, 700);
	mid(g, "4", x, y + r * .54, CREAM);
};
var STOPS = [
	"ST. ALDRIC",
	"CIVIC HALL",
	"HARBOUR ST",
	"PIER 9",
	"EASTBANK",
	"HALVARD PARK",
	"AIRPORT"
];
/** [sheet, pixel width, pixel height, draw] */
var METRO = {
	name: [
		"print",
		800,
		150,
		(g, w, h) => {
			fill(g, w, h, GREEN);
			g.strokeStyle = GOLD;
			g.lineWidth = 6;
			g.strokeRect(12, 12, w - 24, h - 24);
			g.strokeStyle = CREAM;
			g.lineWidth = 3;
			g.strokeRect(22, 22, w - 44, h - 44);
			face(g, 96, 700);
			mid(g, "HARBOUR STREET", w / 2, h / 2 + 33, CREAM, w - 90);
			mosaic(g, w, h, 5);
			age(g, w, h, 5);
		}
	],
	four: [
		"print",
		150,
		150,
		(g, w, h) => {
			fill(g, w, h, CREAM);
			g.strokeStyle = GOLD;
			g.lineWidth = 8;
			g.strokeRect(6, 6, w - 12, h - 12);
			bullet(g, w / 2, h / 2, 54);
			mosaic(g, w, h, 5);
		}
	],
	post: [
		"print",
		300,
		84,
		(g, w, h) => {
			fill(g, w, h, "#12241d");
			g.fillStyle = GOLD;
			g.fillRect(-6, h - 12, w + 12, 5);
			face(g, 40, 700);
			mid(g, "HARBOUR ST", w / 2, 50, CREAM, w - 24);
			age(g, w, h, 8);
		}
	],
	map: [
		"print",
		760,
		80,
		(g, w, h) => {
			fill(g, w, h, "#ddd6c2");
			bullet(g, 34, h / 2, 24);
			g.strokeStyle = GREEN;
			g.lineWidth = 9;
			g.beginPath();
			g.moveTo(80, 52);
			g.lineTo(w - 20, 52);
			g.stroke();
			STOPS.forEach((s, i) => {
				const x = 110 + i * 98, here = i === 2;
				g.fillStyle = here ? RED : "#f2ecd8";
				g.strokeStyle = INK;
				g.lineWidth = 3;
				g.beginPath();
				g.arc(x, 52, here ? 9 : 7, 0, 7);
				g.fill();
				g.stroke();
				face(g, 15, 700);
				mid(g, s, x, 28, here ? RED : INK, 92);
			});
			g.strokeStyle = RED;
			g.lineWidth = 4;
			for (const x of [
				502,
				600,
				698
			]) {
				g.beginPath();
				g.moveTo(x - 11, 41);
				g.lineTo(x + 11, 63);
				g.moveTo(x + 11, 41);
				g.lineTo(x - 11, 63);
				g.stroke();
			}
			age(g, w, h, 12);
		}
	],
	network: [
		"print",
		420,
		560,
		(g, w, h) => {
			fill(g, w, h, "#ddd9ca");
			g.fillStyle = GREEN;
			g.fillRect(-6, -6, w + 12, 64);
			face(g, 36, 700);
			text(g, "CITY TRANSIT", 16, 42, CREAM);
			g.fillStyle = "#a9bfc4";
			g.beginPath();
			g.moveTo(-6, 340);
			g.bezierCurveTo(140, 290, 220, 400, w + 6, 320);
			g.lineTo(w + 6, 384);
			g.bezierCurveTo(220, 460, 140, 350, -6, 400);
			g.fill();
			const L = (c, p) => {
				g.strokeStyle = c;
				g.lineWidth = 9;
				g.lineJoin = "round";
				g.beginPath();
				p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
				g.stroke();
				for (const [x, y] of p) {
					g.fillStyle = "#f4efe0";
					g.strokeStyle = INK;
					g.lineWidth = 2.5;
					g.beginPath();
					g.arc(x, y, 6, 0, 7);
					g.fill();
					g.stroke();
				}
			};
			L("#8c2f28", [
				[40, 120],
				[120, 160],
				[210, 230],
				[210, 300],
				[330, 420],
				[380, 500]
			]);
			L("#2b4f86", [
				[380, 110],
				[300, 160],
				[210, 230],
				[110, 270],
				[40, 470]
			]);
			L(GREEN, [
				[60, 210],
				[120, 230],
				[210, 230],
				[280, 300],
				[280, 440],
				[180, 500],
				[60, 520]
			]);
			face(g, 17, 700);
			text(g, "HARBOUR ST", 224, 226, RED);
			g.strokeStyle = RED;
			g.lineWidth = 4;
			g.beginPath();
			g.ellipse(262, 221, 66, 20, 0, 0, 7);
			g.stroke();
			face(g, 13);
			text(g, "PIER 9", 292, 304, INK);
			text(g, "HALVARD PARK", 296, 446, INK);
			text(g, "AIRPORT", 26, 544, INK);
			age(g, w, h, 31, 2);
		}
	],
	dest: [
		"lit",
		300,
		62,
		(g, w, h) => {
			fill(g, w, h, "#050403");
			g.fillStyle = "#e0a030";
			face(g, 52, 700);
			text(g, "4", 14, 48, "#e8a83a");
			text(g, "PIER 9", 74, 48, "#e8a83a");
			g.fillStyle = "rgba(0,0,0,0.55)";
			for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4);
			for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.4, h);
		}
	],
	destOff: [
		"print",
		300,
		62,
		(g, w, h) => {
			fill(g, w, h, "#0a0a09");
			face(g, 52, 700);
			text(g, "4", 14, 48, "#3a2f1c");
			text(g, "PIER 9", 74, 48, "#3a2f1c");
		}
	],
	board: [
		"lit",
		420,
		130,
		(g, w, h) => {
			fill(g, w, h, "#050403");
			face(g, 34, 700);
			text(g, "LINE 4   PIER 9", 16, 42, "#d8922c");
			text(g, "ALL SERVICE SUSPENDED", 16, 78, "#d8922c", w - 30);
			text(g, "STAY WHERE YOU ARE", 16, 114, "#d8922c", w - 30);
			g.fillStyle = "rgba(0,0,0,0.5)";
			for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4);
		}
	],
	adHalvard: [
		"print",
		500,
		96,
		(g, w, h) => {
			const q = g.createLinearGradient(0, 0, w, 0);
			q.addColorStop(0, "#d7dedb");
			q.addColorStop(1, "#7ea1ac");
			fill(g, w, h, q);
			face(g, 40, 700);
			text(g, "TOMORROW, WITHOUT ILLNESS.", 16, 44, "#17394c", w - 120);
			face(g, 20);
			text(g, "Join the Halvard volunteer programme. Paid. Safe. Proud.", 16, 76, "#17394c", w - 130);
			g.fillStyle = "#17394c";
			g.beginPath();
			g.arc(w - 52, h / 2, 32, 0, 7);
			g.fill();
			cross(g, w - 52, h / 2, 36, "#d7dedb");
			age(g, w, h, 3);
		}
	],
	adCoffee: [
		"print",
		500,
		96,
		(g, w, h) => {
			fill(g, w, h, "#5a3420");
			g.fillStyle = "#d9a13a";
			g.fillRect(-6, h - 16, w + 12, 22);
			face(g, 50, 700);
			text(g, "STILL AWAKE?", 18, 52, "#efe0c4");
			face(g, 21);
			text(g, "Dockside Coffee. All night, every night.", 20, 76, "#efe0c4");
			g.strokeStyle = "#efe0c4";
			g.lineWidth = 5;
			g.strokeRect(410, 34, 40, 38);
			g.beginPath();
			g.arc(454, 52, 11, -1.5, 1.5);
			g.stroke();
			age(g, w, h, 7);
		}
	],
	adLaw: [
		"print",
		500,
		96,
		(g, w, h) => {
			fill(g, w, h, "#d8bf38");
			face(g, 46, 700);
			text(g, "HURT AT WORK?", 16, 48, "#1b1a14");
			face(g, 26, 700);
			text(g, "CALL BRANDT & COLE  555-0144", 16, 80, "#8e1b14");
			age(g, w, h, 11);
		}
	],
	adMask: [
		"print",
		500,
		96,
		(g, w, h) => {
			fill(g, w, h, "#c9d3d0");
			g.fillStyle = RED;
			g.fillRect(-6, -6, 96, h + 12);
			face(g, 70, 700);
			mid(g, "!", 42, 74, "#eee");
			face(g, 30, 700);
			text(g, "FEVER? DO NOT TRAVEL.", 110, 42, INK, 380);
			face(g, 21);
			text(g, "Tell a member of staff. Stay in your seat.", 110, 74, INK, 380);
			age(g, w, h, 13);
		}
	],
	posterPier: [
		"print",
		300,
		440,
		(g, w, h) => {
			const q = g.createLinearGradient(0, 0, 0, h);
			q.addColorStop(0, "#e6b566");
			q.addColorStop(.5, "#c96b3c");
			q.addColorStop(.52, "#24586a");
			q.addColorStop(1, "#123240");
			fill(g, w, h, q);
			g.fillStyle = "#f2ddb0";
			g.beginPath();
			g.arc(w * .62, h * .4, 44, 0, 7);
			g.fill();
			g.fillStyle = "#1d1a1e";
			g.fillRect(-6, h * .5, w * .7, 8);
			for (let i = 0; i < 6; i++) g.fillRect(16 + i * 36, h * .5, 5, 60);
			g.beginPath();
			g.arc(70, h * .4, 48, 0, 7);
			g.lineWidth = 5;
			g.strokeStyle = "#1d1a1e";
			g.stroke();
			for (let i = 0; i < 8; i++) {
				const a = i * Math.PI / 8;
				g.beginPath();
				g.moveTo(70 + Math.cos(a) * 48, h * .4 + Math.sin(a) * 48);
				g.lineTo(70 - Math.cos(a) * 48, h * .4 - Math.sin(a) * 48);
				g.lineWidth = 2;
				g.stroke();
			}
			face(g, 72, 700);
			mid(g, "PIER 9", w / 2, 74, "#2a1d1a");
			face(g, 26, 700);
			mid(g, "SUMMER STARTS AT THE", w / 2, h - 66, "#efe0c4", w - 30);
			mid(g, "END OF LINE 4", w / 2, h - 34, "#efe0c4", w - 30);
			age(g, w, h, 21, 2);
		}
	],
	posterHalvard: [
		"print",
		300,
		440,
		(g, w, h) => {
			const q = g.createLinearGradient(0, 0, 0, h);
			q.addColorStop(0, "#dfe6e3");
			q.addColorStop(1, "#6f97a4");
			fill(g, w, h, q);
			g.fillStyle = "#f0e2bd";
			g.beginPath();
			g.arc(w * .56, 178, 104, 0, 7);
			g.fill();
			g.fillStyle = "#17394c";
			g.beginPath();
			g.moveTo(34, 340);
			for (const [x1, y1, x2, y2, x, y] of [
				[
					40,
					286,
					84,
					274,
					112,
					262
				],
				[
					122,
					256,
					120,
					238,
					116,
					226
				],
				[
					84,
					206,
					82,
					128,
					126,
					104
				],
				[
					166,
					84,
					208,
					104,
					206,
					144
				],
				[
					206,
					152,
					210,
					158,
					216,
					170
				],
				[
					222,
					180,
					218,
					184,
					208,
					186
				],
				[
					212,
					194,
					208,
					198,
					206,
					202
				],
				[
					208,
					210,
					204,
					214,
					202,
					218
				],
				[
					200,
					236,
					180,
					236,
					170,
					236
				],
				[
					168,
					252,
					176,
					262,
					190,
					268
				],
				[
					234,
					280,
					262,
					296,
					266,
					340
				]
			]) g.bezierCurveTo(x1, y1, x2, y2, x, y);
			g.closePath();
			g.fill();
			face(g, 34, 700);
			mid(g, "I VOLUNTEERED.", w / 2, 366, "#17394c", w - 24);
			face(g, 20);
			mid(g, "Halvard Biosciences clinical trials", w / 2, 398, "#17394c", w - 24);
			age(g, w, h, 27, 2);
		}
	],
	posterCurfew: [
		"print",
		300,
		440,
		(g, w, h) => {
			fill(g, w, h, "#d9d4c0");
			g.fillStyle = RED;
			g.fillRect(-6, -6, w + 12, 92);
			face(g, 60, 700);
			mid(g, "CURFEW", w / 2, 66, "#efe8d8");
			face(g, 28, 700);
			mid(g, "20:00 – 06:00", w / 2, 132, INK);
			face(g, 18);
			[
				"No travel without a pass.",
				"Stations close at 19:30.",
				"Report anyone with a fever.",
				"Do not approach the sick.",
				"Do not hide the sick."
			].forEach((s, i) => text(g, "•  " + s, 24, 178 + i * 30, INK, w - 40));
			lines(g, 24, 344, 240, 4, 15, 9, "rgba(30,30,30,0.5)");
			age(g, w, h, 33, 2);
		}
	],
	closed: [
		"print",
		300,
		200,
		(g, w, h) => {
			paper(g, w, h, "#d9d4c4");
			face(g, 42, 700);
			mid(g, "STATION", w / 2, 56, RED);
			mid(g, "CLOSED", w / 2, 98, RED);
			face(g, 18);
			mid(g, "by order of the Civil Defence", w / 2, 134, INK);
			mid(g, "Trains do not stop here", w / 2, 160, INK);
			age(g, w, h, 41, 2);
		}
	],
	volts: [
		"print",
		170,
		150,
		(g, w, h) => {
			fill(g, w, h, "#c79a1c");
			g.strokeStyle = SOOT;
			g.lineWidth = 5;
			g.strokeRect(6, 6, w - 12, h - 12);
			g.fillStyle = SOOT;
			g.beginPath();
			g.moveTo(92, 16);
			g.lineTo(62, 62);
			g.lineTo(82, 62);
			g.lineTo(70, 98);
			g.lineTo(108, 48);
			g.lineTo(88, 48);
			g.fill();
			face(g, 26, 700);
			mid(g, "750 V DC", w / 2, 122, SOOT);
			age(g, w, h, 3);
		}
	],
	river: [
		"print",
		420,
		110,
		(g, w, h) => {
			fill(g, w, h, "#c08f1f");
			for (let i = -2; i < 18; i++) {
				g.fillStyle = SOOT;
				g.beginPath();
				g.moveTo(i * 28, h + 6);
				g.lineTo(i * 28 + 14, h + 6);
				g.lineTo(i * 28 + 28, h - 14);
				g.lineTo(i * 28 + 14, h - 14);
				g.fill();
			}
			face(g, 44, 700);
			mid(g, "RIVER FLOODGATE", w / 2, 46, SOOT, w - 20);
			face(g, 20, 700);
			mid(g, "KEEP CLEAR OF THE CLOSING LINE", w / 2, 76, SOOT, w - 20);
			age(g, w, h, 5);
		}
	],
	dontRide: [
		"ink",
		560,
		200,
		(g) => {
			daub(g, "NO TRAINS", 12, 78, 74, "#7d2413", 61);
			daub(g, "WE COUNTED", 90, 164, 60, "#7d2413", 67, .6);
		}
	],
	tracks: [
		"ink",
		560,
		190,
		(g) => {
			daub(g, "THEY CLIMB", 10, 78, 78, SOOT, 71);
			daub(g, "stay off the edge", 40, 156, 46, SOOT, 73, .4);
		}
	],
	zero: [
		"ink",
		520,
		180,
		(g) => {
			daub(g, "HE CAME", 10, 74, 72, "#4a0806", 83);
			daub(g, "BY TRAIN", 110, 152, 72, "#4a0806", 89);
		}
	],
	tag1: [
		"ink",
		420,
		170,
		(g) => {
			g.lineJoin = "round";
			g.font = "italic 900 120px Impact, \"Arial Black\", sans-serif";
			g.lineWidth = 20;
			g.strokeStyle = "rgba(16,16,18,0.9)";
			g.strokeText("RUSK", 16, 126);
			g.fillStyle = "rgba(178,74,40,0.92)";
			g.fillText("RUSK", 16, 126);
			g.lineWidth = 3;
			g.strokeStyle = "rgba(232,220,196,0.85)";
			g.strokeText("RUSK", 12, 122);
		}
	],
	tag2: [
		"ink",
		420,
		150,
		(g) => {
			g.lineJoin = "round";
			g.font = "italic 900 104px Impact, \"Arial Black\", sans-serif";
			g.lineWidth = 16;
			g.strokeStyle = "rgba(12,20,24,0.9)";
			g.strokeText("NVR 9", 14, 110);
			g.fillStyle = "rgba(66,128,136,0.9)";
			g.fillText("NVR 9", 14, 110);
		}
	]
};
var CARDS = [
	"adHalvard",
	"adCoffee",
	"adMask",
	"adLaw"
];
// src/world/metroprops.js
var V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
var _q = new THREE.Quaternion(), _e = new THREE.Euler(), ONE = V(1, 1, 1);
var CAR = {
	L: 17,
	H: 2.35,
	floor: 1.05,
	doors: [
		3.5,
		8.5,
		13.5
	],
	doorW: 1.5,
	cab: 15.2
};
var HW = 1.44, T = .1, GW = .8;
var CLEAR = /* @__PURE__ */ new Set([
	"glass",
	"lamp",
	"lampR",
	"headlamp",
	"taillamp"
]);
var MetroKit = class extends WardKit {
	constructor(kit) {
		super(kit);
		this.sets = {};
		for (const f of ["metrocar", "metroset"]) for (const m of modelFile(f) || []) (this.sets[m.part] ||= []).push(m);
	}
	get town() {
		return this._town ||= new TownKit(this.kit);
	}
	/** axis-aligned box by its corners; o.col false = no collider */
	slab(x0, y0, z0, x1, y1, z1, mat, o = {}) {
		this.kit.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, o);
	}
	/** collider only, by its corners; without the model it is drawn too */
	solid(x0, y0, z0, x1, y1, z1, o = {}) {
		this.level.addBox(V(x0, y0, z0), V(x1, y1, z1), {
			kind: "metal",
			...o
		});
		if (!this.sets.shell && !o.porous) this.slab(x0, y0, z0, x1, y1, z1, this.M.painted.gray, { col: false });
	}
	/** a Blender part at (x, y, z). o: yaw, rx, rz, s (scale), mats: { name: material } replaces some of its materials */
	put(name, x, y, z, yaw = 0, o = {}) {
		const m = new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, yaw, o.rz || 0, "YXZ")), o.s ? V(o.s, o.s, o.s) : ONE);
		for (const p of this.sets[name] || []) {
			const mat = o.mats?.[p.mat] || this.M.metro[p.mat] || this.M.painted.gray;
			this.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: o.cast !== false && !CLEAR.has(p.mat) });
		}
	}
	/** a drawing from metroart.js, w wide, centred, facing +z of the yaw */
	print(x, y, z, yaw, key, w, o = {}) {
		this.art(this.F(x, y, z, yaw), METRO[key], 0, 0, 0, w, {
			id: "m_" + key,
			...o
		});
	}
	/**
	* One car, running along x from x0. y: trackbed. z: centre line. o.open: side (-1 north, 1 south) whose doors
	* stand open; o.cab: driver's cab at the +x end; o.rear / o.front: false closes that gangway; o.dead: no light
	* of its own; o.lamps: where its light sources sit along the car; o.no: car number
	*/
	car(x0, y, z, lights, o = {}) {
		const M = this.M, Y = y + CAR.floor, H = CAR.H, L = CAR.L, D = CAR.doorW / 2, A = (a) => x0 + a;
		this.put("shell", x0, y, z);
		this.put("glass", x0, y, z);
		this.put("rear", x0, y, z);
		const lit = { headlamp: M.lampWhite };
		if (o.cab) {
			for (const p of [
				"cab",
				"cabglass",
				"cabtail"
			]) this.put(p, x0, y, z);
			this.put("cabhead", x0, y, z, 0, { mats: o.dead ? null : lit });
		} else this.put("front", x0, y, z);
		for (const s of [-1, 1]) {
			const zo = z + s * HW, zi = z + s * 1.3399999999999999, z0 = Math.min(zo, zi), z1 = Math.max(zo, zi), cuts = [
				0,
				...CAR.doors.flatMap((d) => [d - D, d + D]),
				L
			];
			for (let i = 0; i < cuts.length; i += 2) {
				const a = A(cuts[i]), b = A(cuts[i + 1]);
				this.solid(a, Y, z0, b, Y + .92, z1);
				this.solid(a, Y + .92, z0, b, Y + 1.78, z1, {
					porous: .12,
					noDecal: true
				});
				this.solid(a, Y + 1.78, z0, b, Y + H, z1);
				if (i < cuts.length - 2) {
					const p = i ? a + .1 : A(.36), a0 = Math.min(zi - s * .47, zi), a1 = Math.max(zi - s * .47, zi);
					this.solid(p, Y, a0, b - .1, Y + .44, a1, { noDecal: true });
				}
			}
			for (const d of CAR.doors) {
				const open = o.open === s;
				for (const k of [-1, 1]) for (const p of ["leaf", "leafglass"]) this.put(p, A(d + k * (open ? D + .3 : D / 2)), Y, z + s * 1.385, s > 0 ? 0 : PI);
				if (!open) this.solid(A(d - D), Y, z0, A(d + D), Y + 2, z1);
				else this.solid(A(d - D), Y + 2, z0, A(d + D), Y + H, z1);
				this.print(A(d), Y + 2.16, z + s * 1.197, s > 0 ? PI : 0, "map", 2);
			}
			[
				[.36, 2.65],
				[4.35, 7.65],
				[9.35, 12.65]
			].forEach(([a, b], i) => [[a + .12, (a + b) / 2 - .05], [(a + b) / 2 + .05, b - .12]].forEach(([p, q], j) => {
				const f = this.F(A((p + q) / 2), Y + 2.03, z + s * 1.297, s > 0 ? PI : 0), key = CARDS[(i * 2 + j + (s > 0 ? 1 : 0) + Math.round(x0 / 17)) % CARDS.length], w = q - p - .03;
				this.art(f, METRO[key], 0, 0, .004, w, {
					id: "m_" + key,
					h: .27,
					rx: .3
				});
			}));
			if (o.no) for (const a of [1.2, 14.75]) this.art(this.F(A(a), Y + .73, zo + s * .0075, s > 0 ? 0 : PI), [
				"print",
				128,
				40,
				(g, w, h) => {
					g.fillStyle = "#1d5240";
					g.fillRect(-6, -6, w + 12, h + 12);
					g.font = "700 38px Rajdhani, Arial, sans-serif";
					g.fillStyle = "#e4dcc4";
					g.textAlign = "center";
					g.fillText(String(o.no), w / 2, 33);
				}
			], 0, 0, 0, .36, {
				id: "no" + o.no,
				h: .11
			});
		}
		this.solid(A(0), Y + H, z - HW, A(L), Y + H + .2, z + HW, { nav: false });
		const end = (x, open, d) => {
			for (const s of [-1, 1]) {
				this.solid(A(x) - .05, Y, Math.min(z + s * GW, z + s * 1.3399999999999999), A(x) + .05, Y + H, Math.max(z + s * GW, z + s * 1.3399999999999999));
				if (d) this.solid(Math.min(A(x), A(x + d * .17)), Y, Math.min(z + s * GW, z + s * .92), Math.max(A(x), A(x + d * .17)), Y + 2.1, Math.max(z + s * GW, z + s * .92));
			}
			this.solid(A(x) - .05, Y + 2, z - GW, A(x) + .05, Y + H, z + GW);
			if (!open) {
				this.solid(A(x) - .03, Y, z - GW, A(x) + .03, Y + 2, z + GW);
				for (const p of ["shut", "shutglass"]) this.put(p, A(x) - .17, y, z);
			}
		};
		end(.17, o.rear !== false, -1);
		if (!o.cab) end(L - .17, o.front !== false, 1);
		else {
			end(CAR.cab, true, 0);
			this.solid(A(L - .12), Y, z - HW + T, A(L + .05), Y + 1.08, z + HW - T);
			this.solid(A(L - .12), Y + 1.94, z - HW + T, A(L + .05), Y + H, z + HW - T);
			this.solid(A(L - .12), Y + 1.08, z - HW, A(L), Y + 1.94, z + HW, {
				porous: .1,
				noDecal: true
			});
			this.solid(A(L - .68), Y, z - HW + T, A(L - .12), Y + .95, z + HW - T);
			this.solid(A(L - 1.36), Y, z + .22, A(L - .88), Y + 1, z + .68, { noDecal: true });
			this.print(A(L + .0625), Y + 2.205, z, PI / 2, o.dead ? "destOff" : "dest", 1.08);
		}
		for (const s of [-1, 1]) for (let c = 1.2; c < 14.8; c += 1.5) this.slab(A(c - .7), Y + H - .014, z + s * .62 - .08, A(c + .7), Y + H - .004, z + s * .62 + .08, o.dead ? M.lampOff : lights.lampMat(A(c), z, "fluoro", "lampWhite", false, Y + 1), {
			col: false,
			cast: false
		});
		if (!o.dead) for (const c of o.lamps || [
			3.5,
			8.5,
			13.5
		]) {
			const f = lights.add("fluoro", V(A(c), Y + H - .08, z), {
				intensity: 26,
				range: 8
			});
			if (f.companion) {
				f.companion.pos.y = Y + 1.25;
				f.companion.intensity = 15;
			}
		}
	}
	/** ballasted track along x between x0 and x1; third: side (-1, 1) of the covered third rail, 0 = none */
	track(x0, x1, y, z, third = 1) {
		const M = this.M, n = Math.max(1, Math.round((x1 - x0) / 3)), k = (x1 - x0) / n;
		for (let i = 0; i < n; i++) {
			const c = x0 + (i + .5) * k;
			this._run("track", c, y, z, k / 3, 0);
			if (third) this._run("third", c, y, z + third * 1.42, k / 3, third > 0 ? 0 : PI);
		}
		const w = 1.36, h = .05, e = .16, q = (p, nrm) => this.gb.quad(...p, nrm, M.ballast, 1.6, { cast: false });
		for (let a = x0; a < x1 - .001; a += 6) {
			const b = Math.min(x1, a + 6);
			q([
				V(a, y + h, z + w),
				V(b, y + h, z + w),
				V(b, y + h, z - w),
				V(a, y + h, z - w)
			], V(0, 1, 0));
			q([
				V(a, y + .002, z + w + e),
				V(b, y + .002, z + w + e),
				V(b, y + h, z + w),
				V(a, y + h, z + w)
			], V(0, .95, .3).normalize());
			q([
				V(a, y + h, z - w),
				V(b, y + h, z - w),
				V(b, y + .002, z - w - e),
				V(a, y + .002, z - w - e)
			], V(0, .95, -.3).normalize());
		}
	}
	/** a 3 m part stretched a little along x so a run comes out even */
	_run(name, x, y, z, k, yaw) {
		const m = new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), V(k, 1, 1));
		for (const p of this.sets[name] || []) {
			const mat = this.M.metro[p.mat];
			this.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: false });
		}
	}
	/**
	* turns the top corners of a square tunnel into a vault: a quarter-round of lining from wall to ceiling along x.
	* sides: walls to round, [[z, inward normal]]; r: radius; ribs: spacing of the raised rings (0 = none)
	*/
	vault(x0, x1, y, top, sides, o = {}) {
		const r = o.r ?? 1.25, N = 8, mat = o.mat || this.M.walls.lining, tile = 2.4;
		for (const [zw, n] of sides) {
			const at = (k, inset = 0) => {
				const a = k / N * PI / 2, R = r - inset, c = Math.cos(a), s = Math.sin(a);
				return [
					top - r + s * R,
					zw + n * (r - c * R),
					-s,
					n * c
				];
			};
			const strip = (a, b, inset, cap) => {
				const pos = [], nrm = [], uv = [], idx = [];
				for (let k = 0; k <= N; k++) {
					const [yy, zz, ny, nz] = at(k, inset);
					for (const x of [a, b]) {
						pos.push(x, yy, zz);
						nrm.push(0, ny, nz);
						uv.push(x / tile, (yy + k / N * r * .57) / tile);
					}
				}
				const quad = (p, q, s, t) => n > 0 ? idx.push(p, q, s, p, s, t) : idx.push(p, s, q, p, t, s);
				for (let k = 0; k < N; k++) {
					const i = k * 2;
					quad(i, i + 1, i + 3, i + 2);
				}
				if (cap) for (const [x, d] of [[a, -1], [b, 1]]) {
					const j = pos.length / 3;
					for (let k = 0; k <= N; k++) {
						const [yy, zz] = at(k, inset), [y2, z2] = cap === 2 ? at(k, 0) : [top, zw];
						pos.push(x, yy, zz, x, y2, z2);
						nrm.push(d, 0, 0, d, 0, 0);
						uv.push(zz / tile, yy / tile, z2 / tile, y2 / tile);
					}
					for (let k = 0; k < N; k++) {
						const i = j + k * 2, t = [[
							i,
							i + 1,
							i + 3
						], [
							i,
							i + 3,
							i + 2
						]];
						for (const [p, q, s] of t) d * n > 0 ? idx.push(p, s, q) : idx.push(p, q, s);
					}
				}
				const g = new THREE.BufferGeometry();
				g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
				g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
				g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
				g.setIndex(idx);
				this.gb.add(g, new THREE.Matrix4(), mat, tile, {
					keepUV: true,
					cast: false
				});
			};
			const m = Math.max(1, Math.round((x1 - x0) / 8));
			for (let i = 0; i < m; i++) strip(x0 + (x1 - x0) * i / m, x0 + (x1 - x0) * (i + 1) / m, 0, m === 1 ? 1 : 0);
			if (m > 1) {
				strip(x0, x0 + .02, 0, 1);
				strip(x1 - .02, x1, 0, 1);
			}
			if (o.ribs) for (let x = x0 + o.ribs / 2; x < x1 - .3; x += o.ribs) {
				strip(x - .16, x + .16, .09, 2);
				const a = zw, b = zw + n * .09;
				this.slab(x - .16, y, Math.min(a, b), x + .16, top - r, Math.max(a, b), mat, {
					col: false,
					cast: false,
					tile
				});
			}
		}
	}
	/** cables on brackets along a tunnel wall; n: wall normal along z */
	wallCables(x0, x1, y, z, n, o = {}) {
		const M = this.M, f = this.F(x0, y, z), L = x1 - x0, seg = o.seg || 1.5;
		for (let x = seg / 2; x < L; x += seg) {
			f.box(x, 0, n * .02, .05, .62, .04, M.darkSteel, { cast: false });
			for (const v of [
				-.24,
				-.08,
				.08,
				.24
			]) f.box(x, v, n * .1, .04, .02, .14, M.darkSteel, { cast: false });
		}
		[
			[
				-.24,
				.036,
				M.rubber
			],
			[
				-.08,
				.036,
				M.rubber
			],
			[
				.08,
				.026,
				M.plasticBlack
			],
			[
				.24,
				.02,
				M.painted.orange
			]
		].forEach(([v, r, m], i) => {
			const pts = [];
			for (let k = 0; k <= Math.round(L / seg) * 2; k++) pts.push(V(Math.min(L, k * seg / 2), v + r + .01 - (k % 2 ? 0 : .035 + .012 * Math.sin(k * 1.7 + i)), n * (.12 + .01 * Math.sin(k + i))));
			f.pipe(pts, r, m, {
				cast: false,
				seg: 7
			});
		});
	}
	/** caged bulkhead on a wall; yaw: the way it faces. o.off: dead */
	bulk(x, y, z, yaw, lights, o = {}) {
		const t = o.red ? "emergency" : "cage";
		this.put("bulkhead", x, y, z, yaw);
		const n = V(Math.sin(yaw), 0, Math.cos(yaw)), p = V(x, y, z).addScaledVector(n, .3);
		this.put("bulkheadlamp", x, y, z, yaw, { mats: { lamp: o.off ? this.M.lampOff : lights.lampMat(p.x, p.z, t, o.red ? "lampRed" : "lampWhite", false, y) } });
		if (!o.off) lights.add(t, p, {
			dir: V(n.x * .6, -.8, n.z * .6),
			intensity: o.intensity ?? (o.red ? 26 : 40),
			range: o.range ?? 11
		});
	}
	/** batten under a ceiling, long along x (or z with o.z); o.drop hangs it on rods; o.off: dead; o.flicker: 1 stutters now and then, 2 dying */
	tube(x, top, z, lights, o = {}) {
		const y = top - (o.drop || 0), yaw = o.z ? PI / 2 : 0, n = o.n || 1;
		let own = null;
		if (o.flicker) {
			const b = lights.lampMat(x, z, "fluoro", "lampWhite", false, y - .3);
			own = b.clone();
			own.userData = { ...b.userData };
		}
		for (let i = 0; i < n; i++) {
			const k = (i - (n - 1) / 2) * 1.58, px = o.z ? x : x + k, pz = o.z ? z + k : z;
			this.put("tube", px, y, pz, yaw);
			this.put("tubelamp", px, y, pz, yaw, { mats: { lamp: o.off ? this.M.lampOff : own || lights.lampMat(px, pz, "fluoro", "lampWhite", false, y - .3) } });
			if (o.drop) for (const e of [-.55, .55]) this.kit.cyl(o.z ? px : px + e, y, o.z ? pz + e : pz, .008, o.drop, this.M.darkSteel, {
				seg: 6,
				col: false,
				cast: false
			});
		}
		if (!o.off) lights.add("fluoro", V(x, y - .12, z), own ? {
			...o,
			emissive: own
		} : o);
	}
	/** torn cables hanging from (x, top, z), one end still live */
	tornCables(x, top, z, len, lights, seed = 1) {
		const M = this.M, r = (k) => Math.sin(seed * 12.9 + k * 78.2) * .5;
		for (let i = 0; i < 4; i++) {
			const L = len * (.55 + .15 * i), a = r(i) * .5, b = r(i + 9) * .5, pts = [];
			for (let k = 0; k <= 7; k++) {
				const t = k / 7;
				pts.push(V(x + (i - 1.5) * .07 + a * t * t + .05 * Math.sin(t * 5 + i), top - L * t, z + b * t * t + .05 * Math.cos(t * 4 + i * 2)));
			}
			this.F(0, 0, 0).pipe(pts, .013 + .004 * (i % 2), i === 1 ? M.painted.red : M.rubber, {
				cast: false,
				seg: 6
			});
			if (i === 3) this.spark = pts[7];
		}
		const f = lights.add("spark", this.spark.clone(), {
			intensity: 60,
			range: 9
		});
		f.sparks = true;
		return f;
	}
	/** riveted steel column from y to top on a concrete foot; o.cap false leaves out the brackets; o.yaw */
	steelColumn(x, y, z, top, o = {}) {
		const yaw = o.yaw || 0;
		this.put("colbase", x, y, z, yaw);
		const a = y + .3, n = Math.max(1, Math.round(top - a)), k = (top - a) / n;
		const m = new THREE.Matrix4();
		for (let i = 0; i < n; i++) for (const p of this.sets.shaft || []) this.gb.add(p.geo, m.compose(V(x, a + i * k, z), _q.setFromEuler(_e.set(0, yaw, 0)), V(1, k, 1)), this.M.metro[p.mat], 1.5);
		if (o.cap !== false) this.put("colcap", x, top, z, yaw);
		this.level.addBox(V(x - .24, y, z - .24), V(x + .24, top, z + .24), { kind: "metal" });
	}
	/** ceiling girder along z: flanges, web, stiffeners */
	girder(x, top, z0, z1, h = .5) {
		const G = this.M.metro.green;
		this.slab(x - .17, top - .03, z0, x + .17, top, z1, G, { col: false });
		this.slab(x - .17, top - h, z0, x + .17, top - h + .035, z1, G, { col: false });
		this.slab(x - .014, top - h, z0, x + .014, top, z1, G, { col: false });
		for (let z = z0 + .7; z < z1; z += 1.4) this.slab(x - .15, top - h + .03, z - .01, x + .15, top - .03, z + .01, G, {
			col: false,
			cast: false
		});
	}
	/** platform edge along x: stone nosing over the track, warning strip. n: towards the track (-1 / 1) */
	edge(x0, x1, y, z, n) {
		const M = this.M, S = (a, b, y0, y1, m, o) => this.slab(x0, y0, Math.min(z + n * a, z + n * b), x1, y1, Math.max(z + n * a, z + n * b), m, {
			col: false,
			cast: false,
			...o
		});
		S(-.32, .05, y - .13, y + .004, M.castConcrete, { tile: 3 });
		S(-.95, -.35, y, y + .008, M.tactile, {
			tile: .5,
			uvo: 0
		});
		S(0, .012, y - CAR.floor, y - .13, M.castConcrete, { tile: 3 });
	}
	prop(name, x, y, z, yaw, hx, hz, h, o = {}) {
		this.put(name, x, y, z, yaw, o);
		this.col(x, y, z, yaw, hx, hz, h, o.kind || "metal", {
			decal: true,
			...o
		});
	}
	/** gate along x, its bay on the +z side; shut: the arms are up, the bay is closed */
	turnstile(x, y, z, shut) {
		this.prop("turnstile", x, y, z, 0, .75, .16, 1);
		if (!shut) return;
		this.put("arms", x, y, z);
		this.level.addBox(V(x - .25, y, z + .1), V(x + .25, y + .95, z + .85), {
			kind: "metal",
			noDecal: true,
			porous: .5
		});
	}
	bench(x, y, z, yaw) {
		this.prop("bench", x, y, z, yaw, 1, .27, .46);
	}
	stand(x, y, z, yaw) {
		this.put("stand", x, y, z, yaw);
		this.col(x, y, z, yaw, 1.42, 1.1, 2.36, "metal", { decal: true });
		this.art(this.F(x, y, z, yaw), METRO.adCoffee, 0, 2.155, 1.102, 1, {
			id: "m_adCoffee",
			h: .17
		});
	}
	clock(x, top, z, yaw, lights) {
		this.put("clock", x, top, z, yaw);
		this.put("clockface", x, top, z, yaw, { mats: { lamp: this.M.plasticCream } });
	}
	/** a street window: stone sill and lintel, a sash, dark glass; lit: someone left the light on */
	streetWindow(x, y, z, yaw, w = 1.15, h = 1.7, lit = false) {
		const M = this.M, f = this.F(x, y, z, yaw), fr = M.metro.dark;
		f.box(0, 0, .012, w, h, .02, lit ? M.winLit : M.carGlass, { cast: false });
		f.box(0, -h / 2 - .07, .09, w + .3, .14, .2, M.castConcrete);
		f.box(0, h / 2 + .11, .05, w + .3, .22, .12, M.castConcrete);
		for (const s of [-1, 1]) f.box(s * (w / 2 - .03), 0, .045, .06, h, .07, fr, { cast: false });
		for (const v of [
			-h / 2 + .03,
			.02,
			h / 2 - .03
		]) f.box(0, v, .045, w, .06, .07, fr, { cast: false });
		f.box(0, h / 4, .035, .035, h / 2, .04, fr, { cast: false });
	}
	/** a shop at street level, w wide: stall riser, piers, fascia with its name, shutter down or broken glass over a dark room */
	shopFront(x, y, z, yaw, w, name, o = {}) {
		const M = this.M, f = this.F(x, y, z, yaw), c = o.mat || M.metro.green;
		for (const s of [-1, 1]) f.box(s * (w / 2 - .12), 1.45, .08, .24, 2.9, .16, c);
		f.box(0, 3.12, .12, w + .1, .5, .24, c);
		f.box(0, 3.41, .17, w + .24, .08, .36, M.metro.dark);
		this.plate(f, name, 0, 3.12, .244, w - .4, {
			h: .36,
			bg: o.bg || "#1d3a30",
			fg: "#d8ceb0",
			pw: 512,
			ph: 58
		});
		if (o.shut) {
			const p = f.world(0, 0, .02);
			this.shutter(p.x, p.y, p.z, yaw, w - .5, 2.75, { dent: o.dent });
			return;
		}
		f.box(0, .3, .1, w - .48, .6, .1, c);
		f.box(0, 1.72, .03, w - .48, 2.3, .02, M.carGlass, { cast: false });
		for (let i = 0; i <= 3; i++) f.box((i / 3 - .5) * (w - .52), 1.72, .08, .05, 2.3, .06, M.metro.dark, { cast: false });
		f.box(0, 2.25, .08, w - .48, .05, .06, M.metro.dark, { cast: false });
		if (o.boards) for (let i = 0; i < 5; i++) f.box(.1 * Math.sin(i * 5), .95 + i * .36, .13, w - .5, .2, .025, M.wood, { rz: .05 * Math.sin(i * 9.1) });
	}
	/** framed poster on a wall */
	bill(x, y, z, yaw, key, w = .95) {
		const f = this.F(x, y, z, yaw), h = w * METRO[key][2] / METRO[key][1], M = this.M;
		f.box(0, 0, .012, w + .08, h + .08, .024, M.metro.steel, { cast: false });
		this.art(f, METRO[key], 0, 0, .026, w, { id: "m_" + key });
	}
	/** broken slab pieces: [[part, x, z, yaw, scale, rx, rz]] on height y; col: which ones block */
	rubble(y, list) {
		for (const [p, x, z, yaw = 0, s = 1, rx = 0, rz = 0, solid = 0] of list) {
			this.put(p, x, y, z, yaw, {
				s,
				rx,
				rz,
				mats: { concrete: this.M.brokenConcrete }
			});
			if (solid) this.col(x, y, z, yaw, solid, solid * .8, p === "pile" ? .7 * s : .5 * s, "concrete", { decal: true });
		}
	}
};
// src/world/fire.js
var NOISE = `
float h1(float n){ return fract(sin(n) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * .55 + vn(p * 2.03 + 7.1) * .28 + vn(p * 4.1 + 3.7) * .17; }`;
var FLAME_V = `
attribute vec4 aAt; attribute vec2 aSize; varying vec2 vUv; varying float vSeed; varying vec2 vSize;
void main(){ vUv = uv; vSeed = aAt.w; vSize = aSize; vec3 c = (modelMatrix * vec4(aAt.xyz, 1.)).xyz, e = cameraPosition - c; vec3 r = normalize(vec3(e.z, 0., -e.x) + 1e-5);
  vec3 p = c + r * position.x * aSize.x + vec3(0., (position.y + .5) * aSize.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
var FLAME_F = `
uniform float uT, uK; varying vec2 vUv; varying float vSeed; varying vec2 vSize;${NOISE}
void main(){
  float y = vUv.y, x = (vUv.x - .5) * 2.; vec2 m = vec2(x * vSize.x * .5, y * vSize.y);
  float t = uT * (1. + .25 * h1(vSeed)), lean = (fb(vec2(vSeed * 3.1 + t * .35, y * 1.4 - t * .9)) - .5) * 1.7 * y;
  float lick = fb(vec2(m.x * 3.0 + vSeed * 17., m.y * 1.7 - t * 2.6)), fine = fb(vec2(m.x * 8.5 - vSeed * 5., m.y * 4.6 - t * 4.4));
  float w = mix(.72, .16, pow(y, .75)) * smoothstep(-.06, .14, y), d = abs(x + lean) / max(w, .01);
  float tall = .60 + .55 * fb(vec2(vSeed * 9. + t * .7, 3.3));                              // each tongue rises and drops
  float f = (1. - d) * .85 + (lick - .5) * 1.9 + (fine - .5) * .75 - pow(y / tall, 1.6) * .95 + .12;
  float a = smoothstep(.02, .42, f) * smoothstep(0., .05, y) * smoothstep(1., .82, y) * smoothstep(1., .8, abs(x));
  float heat = clamp(f * 1.15 - y * .42, 0., 1.);
  vec3 c = mix(vec3(.55, .045, .004), vec3(1.7, .42, .035), smoothstep(.02, .38, heat)); c = mix(c, vec3(3.2, 1.55, .36), smoothstep(.36, .92, heat));
  gl_FragColor = vec4(c * a * uK * 1.15, 0.);
}`;
var SMOKE_V = `
uniform float uT, uTop, uLife; uniform vec3 uWind; attribute vec4 aAt; attribute vec2 aSize; varying vec2 vUv; varying float vAge, vSeed;${NOISE}
void main(){ float s = aAt.w, age = fract(uT / uLife + s); vAge = age; vSeed = s; vUv = uv - .5; float a = s * 40. + age * (h1(s) - .5) * 2.4, c = cos(a), q = sin(a);
  vec3 p = (modelMatrix * vec4(aAt.xyz, 1.)).xyz; p += vec3(0., uTop * (1. - pow(1. - age, 1.7)), 0.) + uWind * age * age; p.xz += (vec2(vn(vec2(uT * .16 + s * 20., age * 3.)), vn(vec2(s * 31., age * 3. - uT * .13))) - .5) * (0.5 + 3.2 * age);
  vec2 k = position.xy * aSize.x * (1. + aSize.y * age); k = vec2(k.x * c - k.y * q, k.x * q + k.y * c);
  p += vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * k.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * k.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
var SMOKE_F = `
uniform vec3 uSky, uGlow; uniform float uDense, uK, uT; varying vec2 vUv; varying float vAge, vSeed;${NOISE}
void main(){ float d = length(vUv) * 2., n = fb(vUv * 3.4 + vSeed * 29. + uT * .05); float a = smoothstep(1., .15, d + (n - .5) * 1.1) * smoothstep(0., .10, vAge) * pow(1. - vAge, 1.15) * uDense;
  if (a < .004) discard; gl_FragColor = vec4(uSky * (.65 + .7 * n) + uGlow * uK * pow(1. - vAge, 7.) * (.4 + n), a); }`;
var EMBER_V = `
uniform float uT, uTop; uniform vec3 uWind; attribute vec4 aAt; varying vec2 vUv; varying float vA;${NOISE}
void main(){ float s = aAt.w, L = 1.6 + 2.6 * h1(s * 7.), k = uT / L + s, age = fract(k), id = floor(k) + s * 91.; vUv = uv - .5; vA = pow(1. - age, .7) * smoothstep(0., .04, age) * (.45 + .55 * step(.35, vn(vec2(uT * 9., s * 50.))));
  vec3 p = (modelMatrix * vec4(aAt.xyz, 1.)).xyz; p.y += uTop * age * (.35 + .65 * h1(id)); p += uWind * age * age * .8; p.x += sin(uT * 2.1 + id * 5.) * .35 * age + (h1(id + 2.) - .5) * 1.5 * age; p.z += cos(uT * 1.7 + id * 3.) * .35 * age + (h1(id + 4.) - .5) * 1.5 * age;
  float z = -(viewMatrix * vec4(p, 1.)).z, r = max(.011, .0011 * z); p += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * r * 2.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
var EMBER_F = `uniform float uK; varying vec2 vUv; varying float vA; void main(){ float a = smoothstep(.5, .1, length(vUv)); gl_FragColor = vec4(vec3(6., 2.0, .35) * a * vA * uK, 0.); }`;
var ADD = {
	blending: THREE.CustomBlending,
	blendEquation: THREE.AddEquation,
	blendSrc: THREE.OneFactor,
	blendDst: THREE.OneFactor,
	blendSrcAlpha: THREE.ZeroFactor,
	blendDstAlpha: THREE.OneFactor
};
function cards(at, size, centre, r) {
	const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
	g.index = q.index;
	g.attributes.position = q.attributes.position;
	g.attributes.uv = q.attributes.uv;
	g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at.flat()), 4));
	if (size) g.setAttribute("aSize", new THREE.InstancedBufferAttribute(new Float32Array(size.flat()), 2));
	g.instanceCount = at.length;
	g.boundingSphere = new THREE.Sphere(centre, r);
	return g;
}
/**
* beds: [[x, y, z, radius, flame height]]. o: smoke (column height, 0 = none), wind [x, z] drift over the column's life,
* puffs (more of them for a column that reaches high), light { pos, intensity, range } or false. Give the result's update() to kit.dynamic.
*/
var Fire = class {
	constructor(scene, lights, beds, o = {}) {
		const rnd = (() => {
			let s = 7;
			return () => (s = s * 16807 % 0x7fffffff) / 0x7fffffff;
		})();
		const c = new THREE.Vector3();
		for (const b of beds) c.add(new THREE.Vector3(b[0], b[1], b[2]));
		c.divideScalar(beds.length);
		const top = o.smoke ?? 12, wind = new THREE.Vector3(o.wind?.[0] ?? 2, 0, o.wind?.[1] ?? 1), U = this.u = {
			uT: { value: 0 },
			uK: { value: 1 },
			uTop: { value: top },
			uLife: { value: 3 + top * .45 },
			uWind: { value: wind },
			uDense: { value: o.dense ?? .5 },
			uSky: { value: new THREE.Color(...o.smokeColor || [
				.012,
				.0115,
				.0115
			]) },
			uGlow: { value: new THREE.Color(.16, .045, .008) }
		};
		const fl = [], fs = [], sm = [], ss = [], em = [];
		for (const [x, y, z, r, h] of beds) {
			const n = Math.max(4, Math.round(5 + r * 7));
			for (let i = 0; i < n; i++) {
				const a = i * 2.4, q = r * Math.sqrt((i + .4) / n), k = 1 - .45 * q / r;
				fl.push([
					x + Math.cos(a) * q,
					y - .04,
					z + Math.sin(a) * q,
					rnd()
				]);
				fs.push([h * (.52 + .25 * rnd()) * k + r * .25, h * (.75 + .4 * rnd()) * k]);
			}
			if (top) for (let i = 0; i < (9 + r * 6) * (o.puffs ?? 1); i++) {
				sm.push([
					x + (rnd() - .5) * r,
					y + h * .55,
					z + (rnd() - .5) * r,
					rnd()
				]);
				ss.push([.5 + r * .9, 3.4 + rnd() * 1.8]);
			}
			for (let i = 0; i < 12 + r * 14; i++) em.push([
				x + (rnd() - .5) * r * 1.6,
				y + .2,
				z + (rnd() - .5) * r * 1.6,
				rnd()
			]);
		}
		const G = this.group = new THREE.Group();
		G.name = "fire";
		const add = (g, vs, fs_, ex, ro) => {
			const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
				vertexShader: vs,
				fragmentShader: fs_,
				uniforms: U,
				transparent: true,
				depthWrite: false,
				side: THREE.DoubleSide,
				...ex
			}));
			m.renderOrder = ro;
			m.castShadow = m.receiveShadow = false;
			G.add(m);
			return m;
		};
		if (sm.length) add(cards(sm, ss, c.clone().add(new THREE.Vector3(0, top / 2, 0)), top * .75 + 4), SMOKE_V, SMOKE_F, {}, 2);
		add(cards(fl, fs, c, 6), FLAME_V, FLAME_F, ADD, 3);
		add(cards(em, null, c.clone().add(new THREE.Vector3(0, top / 4, 0)), top * .5 + 3), EMBER_V, EMBER_F, ADD, 3);
		scene.add(G);
		if (o.light !== false) {
			const l = o.light || {};
			const p = new THREE.Vector3(...l.pos || [
				c.x,
				c.y + 1.3,
				c.z
			]), opt = {
				dir: new THREE.Vector3(...l.dir || [
					0,
					-1,
					0
				]),
				intensity: l.intensity,
				range: l.range
			};
			lights.add("fire", p, {
				...opt,
				fill: true
			});
			this.lamp = lights.add("fire", p, {
				...opt,
				bake: false
			});
			this.full = this.lamp.intensity;
			this.home = this.lamp.pos.clone();
		}
	}
	update(dt, time) {
		this.u.uT.value = time % 3600;
		const t = time, n = Math.sin(t * 11.3) * .4 + Math.sin(t * 17.9 + 1.3) * .3 + Math.sin(t * 6.1 + 4) * .5 + Math.sin(t * 27.1) * .15;
		if (this.lamp) {
			this.lamp.intensity = this.full * (.92 + .13 * n);
			this.lamp.pos.set(this.home.x + .05 * Math.sin(t * 7.3), this.home.y + .05 * n, this.home.z + .05 * Math.sin(t * 9.1 + 2));
		}
	}
};
export { METRO as i, CAR as n, MetroKit as r, Fire as t };
