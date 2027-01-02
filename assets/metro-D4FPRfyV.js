import { i as METRO, n as CAR, r as MetroKit, t as Fire } from "./fire-B9Q-R_Wu.js";
import * as THREE from "three";
import { t as modelFile } from "./index-B3rVRZfj.js";
// src/maps/metro/layout.js
var F0$2 = -9.3, F1$2 = -4.65, F2$1 = 0, P$2 = CAR.floor;
var FY = [
	F0$2,
	F1$2,
	F2$1
], LOW = 4.2, HALL = 8.850000000000001;
var TRAIN = {
	x0: 35,
	x1: 86,
	z: 38.5,
	cars: 3
};
var zone = (base) => (key, x0, z0, x1, z1, o = {}) => ({
	key,
	x0,
	z0,
	x1,
	z1,
	...base,
	...o
});
var track = zone({
	name: "TRACKS",
	f: 0,
	h: LOW,
	floor: "floorConcreteWet",
	wall: "metroTile"
});
var tunnel = zone({
	name: "TUNNEL",
	f: 0,
	h: LOW,
	floor: "floorConcreteWet",
	wall: "lining",
	ceil: "lining"
});
var plat = zone({
	name: "PLATFORM",
	f: 0,
	h: LOW,
	lift: P$2,
	floor: "terrazzo",
	wall: "metroTile"
});
var car = zone({
	name: "TRAIN",
	f: 0,
	h: LOW,
	lift: P$2,
	floor: "vinylGray",
	wall: "metroTile",
	bare: true
});
var room0 = zone({
	f: 0,
	h: LOW,
	floor: "floorConcrete",
	wall: "metroPlant"
});
var serv = zone({
	name: "SERVICE TUNNEL",
	f: 1,
	h: 3.2,
	floor: "floorConcrete",
	wall: "metroPlant"
});
var hall$1 = zone({
	name: "TICKET HALL",
	f: 1,
	h: LOW,
	floor: "terrazzo",
	wall: "metroHall"
});
var street$1 = zone({
	name: "HARBOUR STREET",
	f: 2,
	h: 30,
	sky: true,
	floor: "asphalt",
	wall: "hospFacade"
});
var T = { h: HALL };
var notch = (key, x0, z0, x1, z1, axis, a, b, o) => plat(key, x0, z0, x1, z1, {
	lift: 0,
	stairMat: "castConcrete",
	ramp: {
		axis,
		a,
		b,
		y0: 0,
		y1: P$2
	},
	...o
});
var ZONES = [
	tunnel("cross", 2, 24, 8, 41, { name: "CROSSOVER" }),
	tunnel("tun1W", 8, 24, 30, 28, { name: "TUNNEL 1 WEST" }),
	tunnel("tun2W", 8, 37, 30, 41, { name: "TUNNEL 2 WEST" }),
	room0("shop", 9, 29, 17, 36, { name: "WORKSHOP" }),
	room0("crew", 18, 29, 29, 36, { name: "CREW ROOM" }),
	track("trk1a", 30, 24, 48, 28),
	track("trk1b", 48, 24, 68, 28, T),
	track("trk1c", 68, 24, 71, 28),
	track("trk1d", 71, 24, 92, 28, T),
	plat("platA", 30, 28, 31, 37),
	plat("platB", 31, 31, 34, 34),
	plat("platC", 34, 28, 38, 37),
	plat("platD", 38, 28, 46, 31),
	plat("platE", 38, 34, 46, 37),
	plat("platF", 46, 28, 48, 37),
	plat("platG", 48, 28, 68, 37, T),
	plat("platH", 68, 28, 71, 37),
	plat("platI", 71, 28, 80, 37, T),
	plat("platJ", 80, 31, 83, 37, T),
	plat("platK", 83, 28, 84, 37, T),
	plat("platL", 84, 28, 92, 31, T),
	plat("platM", 84, 34, 89, 37, T),
	plat("platN", 89, 34, 92, 35, T),
	notch("stepNW", 31, 28, 34, 31, "z", 28, 31),
	notch("stepSW", 31, 34, 34, 37, "z", 37, 34),
	notch("stepNE", 80, 28, 83, 31, "z", 28, 31, T),
	notch("stepSE", 89, 35, 92, 37, "x", 92, 89, T),
	{
		key: "stairW",
		name: "STAIR",
		f: 0,
		x0: 38,
		z0: 31,
		x1: 46,
		z1: 34,
		h: HALL,
		floor: "floorConcrete",
		wall: "metroTile",
		ramp: {
			axis: "x",
			a: 46,
			b: 38,
			y0: P$2,
			y1: 4.65
		}
	},
	{
		key: "stairE",
		name: "STAIR",
		f: 0,
		x0: 84,
		z0: 31,
		x1: 92,
		z1: 34,
		h: HALL,
		floor: "floorConcrete",
		wall: "metroTile",
		ramp: {
			axis: "x",
			a: 84,
			b: 92,
			y0: P$2,
			y1: 4.65
		}
	},
	track("trk2a", 30, 37, 35, 41),
	track("gapA", 35, 40, 48, 41),
	track("gapB", 48, 40, 68, 41, T),
	track("gapC", 68, 40, 71, 41),
	track("gapD", 71, 40, 86, 41, T),
	track("trk2e", 86, 37, 92, 41, T),
	car("carA", 35, 37, 48, 40),
	car("carB", 48, 37, 68, 40, T),
	car("carC", 68, 37, 71, 40),
	car("carD", 71, 37, 86, 40, T),
	tunnel("tun1E", 92, 24, 104, 28, { name: "TUNNEL 1 EAST" }),
	tunnel("tun2E", 92, 37, 107, 41, { name: "RIVER TUNNEL" }),
	room0("ctrlA", 93, 29, 97, 36, { name: "FLOODGATE CONTROL" }),
	room0("ctrlB", 97, 32, 107, 36, { name: "FLOODGATE CONTROL" }),
	{
		key: "stairS",
		name: "BACK STAIR",
		f: 0,
		x0: 97,
		z0: 29,
		x1: 105,
		z1: 31,
		h: HALL,
		floor: "floorConcrete",
		wall: "metroPlant",
		ramp: {
			axis: "x",
			a: 97,
			b: 105,
			y0: 0,
			y1: 4.65
		}
	},
	tunnel("rideW", 1, 47, 35, 54, { name: "RIVER TUNNEL" }),
	tunnel("rideN", 35, 47, 86, 49, { name: "RIVER TUNNEL" }),
	tunnel("rideS", 35, 52, 86, 54, { name: "RIVER TUNNEL" }),
	tunnel("rideE", 86, 47, 111, 54, { name: "RIVER TUNNEL" }),
	car("rideCar", 35, 49, 86, 52),
	serv("pit", 14, 7, 19, 14, {
		name: "CRATER",
		h: 30,
		sky: true,
		floor: "brokenConcrete",
		wall: "earth"
	}),
	serv("slab", 19, 8, 29, 13, {
		name: "CRATER",
		wall: "earth",
		h: 30,
		sky: true,
		ramp: {
			axis: "x",
			a: 19,
			b: 29,
			y0: 0,
			y1: 4.65,
			smooth: true
		},
		stairMat: "asphalt"
	}),
	serv("servW", 10, 4, 13, 38),
	serv("cable", 1, 4, 9, 14, { name: "CABLE ROOM" }),
	serv("fans", 1, 15, 9, 26, { name: "FAN ROOM" }),
	serv("store", 1, 27, 9, 38, { name: "TRACK STORE" }),
	serv("pipes", 14, 16, 34, 19, { name: "PIPE GALLERY" }),
	serv("elec", 35, 4, 47, 20, { name: "SWITCH ROOM" }),
	hall$1("hallW", 14, 21, 30, 44),
	hall$1("hallA", 30, 21, 38, 44, { name: "CONCOURSE" }),
	hall$1("hallB", 38, 21, 46, 31, { name: "CONCOURSE" }),
	hall$1("hallC", 38, 34, 46, 44, { name: "CONCOURSE" }),
	hall$1("hallD", 46, 21, 48, 44, { name: "CONCOURSE" }),
	hall$1("galN", 48, 21, 92, 24, { name: "NORTH GALLERY" }),
	hall$1("galS", 48, 41, 71, 44, { name: "SOUTH GALLERY" }),
	hall$1("bridge", 68, 24, 71, 41, { name: "FOOTBRIDGE" }),
	hall$1("galE", 92, 21, 96, 44, { name: "EAST GALLERY" }),
	serv("sub", 97, 18, 111, 28, {
		name: "TRACTION SUBSTATION",
		h: LOW
	}),
	serv("coreE", 105, 29, 111, 31, { name: "BACK STAIR" }),
	serv("batt", 97, 32, 111, 44, { name: "BATTERY ROOM" }),
	street$1("stW", 4, 2, 14, 19),
	street$1("stN1", 14, 2, 19, 7),
	street$1("stS1", 14, 14, 19, 19),
	street$1("stN2", 19, 2, 29, 8),
	street$1("stS2", 19, 13, 29, 19),
	street$1("stE", 29, 2, 44, 19)
];
var DOORS = [
	[
		8,
		32,
		8,
		33,
		0
	],
	[
		12,
		28,
		13,
		28,
		0
	],
	[
		17,
		32,
		17,
		33,
		0
	],
	[
		23,
		36,
		24,
		36,
		0
	],
	[
		94,
		28,
		95,
		28,
		0
	],
	[
		101,
		36,
		102,
		36,
		0
	],
	[
		13,
		10,
		13,
		11,
		1
	],
	[
		9,
		8,
		9,
		9,
		1
	],
	[
		9,
		20,
		9,
		21,
		1
	],
	[
		9,
		32,
		9,
		33,
		1
	],
	[
		13,
		17,
		13,
		18,
		1
	],
	[
		34,
		17,
		34,
		18,
		1
	],
	[
		13,
		33,
		13,
		34,
		1
	],
	[
		40,
		20,
		41,
		20,
		1
	],
	[
		20,
		40,
		20,
		41,
		1
	],
	[
		96,
		23,
		96,
		24,
		1
	],
	[
		96,
		37,
		96,
		38,
		1
	],
	[
		108,
		28,
		109,
		28,
		1
	],
	[
		108,
		31,
		109,
		31,
		1
	]
];
var WINDOWS = [[
	15,
	37,
	18,
	37,
	1
], [
	96,
	33,
	96,
	35,
	1
]];
var INNER = [[
	14,
	37,
	20,
	37,
	1
], [
	20,
	38,
	20,
	43,
	1
]];
// src/maps/metro/dress.js
var [F0$1, F1$1, F2] = FY, P$1 = CAR.floor, Yp = F0$1 + P$1, PI = Math.PI, TOP = F0$1 + HALL;
var V = (x, y, z) => new THREE.Vector3(x, y, z);
function dress(kit, lights, scene) {
	const K = new MetroKit(kit), M = kit.M, S = (...a) => K.slab(...a);
	station(K, M, S, lights);
	tunnels(K, M, S, lights);
	hall(K, M, S, lights);
	plant(K, M, S, lights);
	street(K, M, S, lights, scene);
	for (const d of DOORS) K.door(d.slice(0, 4), FY[d[4]], {
		kind: "steel",
		mat: d[4] ? M.painted.gray : M.painted.teal
	});
	for (const w of WINDOWS) K.windowPane(...w.slice(0, 4), FY[w[4]], { frame: M.metro.green });
	for (let i = 0; i < TRAIN.cars; i++) K.car(TRAIN.x0 + i * CAR.L, F0$1, TRAIN.z + 12, lights, {
		cab: i === TRAIN.cars - 1,
		no: 4417 + i
	});
	ride(kit, K, M, scene);
	for (const [y, sag] of [[.62, .07], [1.02, .09]]) for (let i = 0; i < 14; i++) {
		const k = (i + .5) / 14 * 2 - 1;
		K.F(TRAIN.x0 + .12, Yp + y - sag * (1 - k * k), TRAIN.z + 12 + k * .42, 0).rbox(0, 0, 0, i % 2 ? .022 : .008, i % 2 ? .008 : .022, .052, .003, M.metro.steel, { cast: false });
	}
}
function station(K, M, S, lights) {
	K.kit;
	const x1 = TRAIN.x0 + TRAIN.cars * CAR.L;
	K.track(2, 104, F0$1, 26, -1);
	K.track(2, TRAIN.x0, F0$1, TRAIN.z, 1);
	K.track(TRAIN.x0, x1, F0$1, TRAIN.z, 0);
	K.track(x1, 106, F0$1, TRAIN.z, 1);
	for (let i = 0; i < TRAIN.cars; i++) K.car(TRAIN.x0 + i * CAR.L, F0$1, TRAIN.z, lights, {
		open: -1,
		cab: i === TRAIN.cars - 1,
		lamps: [3.5, 13.5],
		no: 4417 + i
	});
	S(TRAIN.x0, F0$1 - .03, 37, x1, F0$1 + .001, 40, M.floorConcreteWet, {
		col: false,
		cast: false,
		tile: 4
	});
	S(TRAIN.x0, F0$1, 36.985, x1, Yp - .02, 37, M.castConcrete, {
		col: false,
		cast: false,
		tile: 3
	});
	for (const [a, b] of [
		[30, 31],
		[34, 80],
		[83, 92]
	]) K.edge(a, b, Yp, 28, -1);
	for (const [a, b] of [[30, 31], [34, 89]]) K.edge(a, b, Yp, 37, 1);
	const low = [36.5, 47.5];
	for (const x of [
		50.5,
		56.5,
		62.5,
		74.5,
		78.5
	]) {
		K.girder(x, TOP, 21, x < 71 ? 44 : 41, .55);
		for (const z of [29.5, 35.5]) {
			K.steelColumn(x, Yp, z, TOP - .55, { yaw: PI / 2 });
			for (const s of [-1, 1]) K.print(x + s * .18, Yp + 2.05, z, s * PI / 2, "post", .86);
		}
	}
	for (const x of low) {
		K.girder(x, F0$1 + LOW, 28, 37, .3);
		for (const z of [29.5, 35.5]) K.steelColumn(x, Yp, z, F0$1 + LOW - .3, { yaw: PI / 2 });
	}
	for (const x of [68.5, 70.5]) {
		K.girder(x, F0$1 + LOW, 24, 41, .3);
		for (const z of [29.5, 35.5]) K.steelColumn(x, Yp, z, F0$1 + LOW - .3, { yaw: PI / 2 });
	}
	for (const x of [
		32.5,
		41.5,
		44.5
	]) K.girder(x, F0$1 + LOW, 28, 31, .3), K.girder(x, F0$1 + LOW, 34, 37, .3);
	for (let x = 33; x < 48; x += 5) for (const z of [29.6, 35.4]) K.tube(x, F0$1 + LOW, z, lights, {
		off: x === 38 && z < 30,
		flicker: x === 43 && z > 34 ? 2 : 0
	});
	for (const x of [
		53.5,
		59.5,
		65.4,
		73,
		76.5,
		81.5,
		88
	]) for (const z of [29.6, 35.4]) {
		if (x > 83 && z > 34) continue;
		const o = {
			n: 2,
			drop: HALL - P$1 - 3.35,
			intensity: 105,
			range: 13,
			off: x === 59.5 && z > 34,
			flicker: x === 73 && z < 30 ? 1 : 0
		};
		K.tube(x, TOP, z, lights, o);
	}
	K.tube(69.5, F0$1 + LOW, 32.5, lights);
	K.tube(90.5, TOP, 35.5, lights, {
		drop: HALL - 4.4,
		intensity: 80
	});
	for (const x of [
		54,
		64,
		77
	]) for (const z of [26, 38.5]) lights.add("fluoro", V(x, TOP - .3, z), {
		intensity: 90,
		range: 14
	}), S(x - .7, TOP - .08, z - .1, x + .7, TOP - .02, z + .1, lights.lampMat(x, z, "fluoro", "lampWhite", false, TOP - .4), {
		col: false,
		cast: false
	});
	for (const x of [
		40,
		53.5,
		65,
		77,
		88
	]) {
		K.print(x, F0$1 + 2.62, 24.012, 0, "name", 3.6);
		K.print(x - 2.4, F0$1 + 2.62, 24.012, 0, "four", .675);
	}
	for (const x of [53.5, 77]) K.print(x, F0$1 + 2.62, 40.988, PI, "name", 3.6);
	[
		[45, "posterPier"],
		[58.6, "posterHalvard"],
		[60, "posterCurfew"],
		[71.5, "posterPier"],
		[82.6, "posterHalvard"]
	].forEach(([x, k]) => K.bill(x, F0$1 + 1.92, 24, 0, k, 1));
	K.print(48.6, F0$1 + 1.7, 24.012, 0, "tag1", 2.2);
	K.print(68.6, F0$1 + 1.6, 40.988, PI, "tag2", 2);
	K.stand(59, Yp, 32.5, 0);
	for (const x of [
		52.5,
		64.5,
		76
	]) K.bench(x, Yp, 32.5, x === 64.5 ? PI : 0);
	K.sandbags([80.6, 35.4], [82.2, 35.4], Yp, 6);
	K.sandbags([53.5, 29.2], [54.5, 29.2], Yp, 5);
	K.clock(66.8, TOP, 32.5, PI / 2, lights);
	K.clock(37.4, F0$1 + LOW, 32.5, PI / 2, lights);
	hung(K, 72.4, Yp + 2.75, 32.5, PI / 2, F0$1 + HALL, "board", 1.7);
	hung(K, 55.2, Yp + 2.9, 32.5, PI / 2, F0$1 + HALL, "board", 1.7);
	K.hangSign(60, Yp + 3.35, 32.5, 0, "LINE 4  ·  RIVER / PIER 9", TOP, {
		w: 2.2,
		bg: "#1d5240"
	});
	for (const [x, z, y] of [
		[
			51.4,
			33.1,
			.4
		],
		[
			63.3,
			31.7,
			2.2
		],
		[
			75.2,
			31.8,
			-.5
		],
		[
			47,
			31.6,
			1.2
		]
	]) K.put("case1", x, Yp, z, y);
	for (const [x, z, y] of [[
		52,
		31.6,
		.8
	], [
		77.4,
		33,
		2.5
	]]) K.put("case2", x, Yp, z, y);
	K.put("case2", 65.9, Yp + .14, 33.6, 1.2, { rx: -PI / 2 });
	for (const [x, z, y] of [
		[
			53.6,
			33.2,
			.6
		],
		[
			73.9,
			32.6,
			-.3
		],
		[
			87.2,
			28.9,
			.2
		]
	]) K.put("duffel", x, Yp, z, y);
	for (const zn of ZONES) if (zn.key.startsWith("stair")) K.stairDress(zn);
	const R = (a, b) => K.railing(a, b, F1$1);
	R([48, 24], [48, 41]);
	R([48, 24], [68, 24]);
	R([71, 24], [92, 24]);
	R([48, 41], [68, 41]);
	R([68, 24], [68, 41]);
	R([71, 24], [71, 41]);
	R([92, 24], [92, 31]);
	R([92, 34], [92, 41]);
	R([38, 31], [46, 31]);
	R([38, 34], [46, 34]);
	R([46, 31], [46, 34]);
	for (const [a, b, c, d] of [
		[
			48,
			24,
			92,
			24
		],
		[
			48,
			41,
			71,
			41
		],
		[
			48,
			24,
			48,
			41
		],
		[
			92,
			24,
			92,
			41
		]
	]) {
		const X = b === d;
		S(X ? a : a - .03, F1$1 - .46, X ? b - .03 : b, X ? c : a + .03, F1$1 + .02, X ? b + .03 : d, M.metro.green, {
			col: false,
			cast: false
		});
	}
}
function hung(K, x, y, z, yaw, top, key, w) {
	const M = K.M, h = w * METRO[key][2] / METRO[key][1], f = K.F(x, y, z, yaw);
	f.rbox(0, 0, 0, w + .1, h + .1, .16, .02, M.metro.dark);
	for (const s of [-1, 1]) {
		K.art(f, METRO[key], 0, 0, s * .082, w, {
			id: "m_" + key,
			ry: s < 0 ? PI : 0
		});
		f.cyl(s * (w / 2 - .15), (top - y) / 2, 0, .012, top - y, M.metro.dark, {
			seg: 6,
			cast: false
		});
	}
}
function tunnels(K, M, S, lights) {
	const T = F0$1 + LOW, N = [[24, 1], [28, -1]], B = [[37, 1], [41, -1]];
	K.vault(8, 30, F0$1, T, N, { ribs: 4.8 });
	K.vault(8, 30, F0$1, T, B, { ribs: 4.8 });
	K.vault(92, 104, F0$1, T, N, { ribs: 4.8 });
	K.vault(92, 107, F0$1, T, B, { ribs: 4.8 });
	K.vault(30, 48, F0$1, T, [N[0]], {});
	K.vault(35, 48, F0$1, T, [B[1]], {});
	K.vault(30, 35, F0$1, T, [B[1]], {});
	K.vault(2, 8, F0$1, T, [[24, 1], [41, -1]], { r: 1.6 });
	for (const [a, b, z, n] of [
		[
			8.5,
			30,
			28,
			-1
		],
		[
			8.5,
			34,
			41,
			-1
		],
		[
			92.5,
			103,
			28,
			-1
		],
		[
			92.5,
			106,
			41,
			-1
		]
	]) K.wallCables(a, b, F0$1 + 1.75, z, n);
	for (const [a, b, z] of [
		[
			8,
			47,
			24.32
		],
		[
			92,
			101,
			24.32
		],
		[
			8,
			30,
			37.32
		],
		[
			92,
			106,
			37.32
		]
	]) {
		K.F(a, F0$1 + .62, z).cyl((b - a) / 2, 0, 0, .085, b - a, M.painted.red, {
			rz: PI / 2,
			seg: 14,
			cast: false
		});
		for (let x = a + 1; x < b; x += 3) {
			S(x - .03, F0$1, z - .05, x + .03, F0$1 + .55, z + .05, M.darkSteel, {
				col: false,
				cast: false
			});
			K.F(x, F0$1 + .62, z).cyl(1.5, 0, 0, .105, .1, M.painted.red, {
				rz: PI / 2,
				seg: 14,
				cast: false
			});
		}
	}
	for (const [z, yaw, xs] of [[
		24,
		0,
		[
			11,
			19,
			27,
			36,
			97
		]
	], [
		41,
		PI,
		[
			11,
			19,
			27,
			95,
			103
		]
	]]) for (const x of xs) K.bulk(x, F0$1 + 2.55, z, yaw, lights, {
		intensity: 54,
		range: 12
	});
	for (const x of [3.5, 6.5]) {
		K.bulk(x, F0$1 + 2.45, 24, 0, lights, { intensity: 60 });
		K.bulk(x, F0$1 + 2.45, 41, PI, lights, { intensity: 60 });
	}
	K.tube(6.6, T, 32.5, lights);
	for (const [x, z, y] of [
		[
			105.6,
			37,
			0
		],
		[
			105.6,
			41,
			PI
		],
		[
			100.4,
			28,
			PI
		],
		[
			94,
			28,
			PI
		],
		[
			99,
			41,
			PI
		]
	]) K.bulk(x, F0$1 + 2.45, z, y, lights, x === 105.6 ? {
		red: true,
		intensity: 34
	} : { intensity: 55 });
	K.put("signal", 29.3, F0$1, 24.75, PI / 2);
	K.put("signalred", 29.3, F0$1, 24.75, PI / 2);
	K.put("signal", 92.8, F0$1, 37.7, -PI / 2);
	K.put("signalred", 92.8, F0$1, 37.7, -PI / 2);
	K.col(29.3, F0$1, 24.75, 0, .16, .16, 1.8);
	K.col(92.8, F0$1, 37.7, 0, .16, .16, 1.8);
	K.tornCables(27.6, T, 26.4, 1.9, lights, 3);
	K.tornCables(13.4, T, 38.8, 1.7, lights, 8);
	for (const z of [31.2, 34.2]) {
		const m = new THREE.Matrix4().compose(V(3.7, F0$1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2, 0)), V(1, 1, 1));
		for (const p of K.sets.track || []) K.gb.add(p.geo, m, M.metro[p.mat], 1.5, { cast: false });
	}
	K.put("wagon", 3.7, F0$1, 32.5, PI / 2);
	K.solid(2.2, F0$1, 29.2, 5.2, F0$1 + 1.1, 35.8);
	K.solid(2.9, F0$1 + 1.1, 29.8, 4.5, F0$1 + 2.3, 31.8);
	K.put("reel", 6.9, F0$1, 28.9, .5);
	K.col(6.9, F0$1, 28.9, 0, .45, .55, 1.1);
	K.rubble(F0$1, [
		[
			"pile",
			102.7,
			26.1,
			.4,
			1.35
		],
		[
			"pile",
			103,
			25,
			2.1,
			1.2
		],
		[
			"pile",
			103.1,
			27,
			4,
			1.3
		],
		[
			"r4",
			102.5,
			25.3,
			.3,
			1.2
		],
		[
			"r4",
			102.7,
			27,
			2.6,
			1.1
		],
		[
			"r1",
			101.3,
			26.9,
			1.1,
			.9
		],
		[
			"r2",
			101,
			25,
			.4,
			.9
		],
		[
			"r3",
			99.9,
			26.2,
			.8,
			1
		],
		[
			"r3",
			100.3,
			24.8,
			2.8,
			.8
		]
	]);
	for (const [x, z, s] of [
		[
			103.2,
			24.8,
			1.5
		],
		[
			103.3,
			26.6,
			1.9
		],
		[
			102.4,
			27.4,
			1
		],
		[
			101.9,
			25.2,
			.8
		]
	]) K.level.addBox(V(x - s * .6, F0$1, Math.max(24, z - s * .6)), V(Math.min(104, x + s * .6), F0$1 + s, Math.min(28, z + s * .6)), { kind: "concrete" });
	for (const z of [
		24.9,
		26,
		27.1
	]) K.put("r1", 103.5, F0$1 + 2 + z % 1 * .6, z, z * 3, {
		s: 1.5,
		rx: .7
	});
	riverGate(K, 106.55, 39);
	K.put("gateframe", 106.55, F0$1, 39, -PI / 2);
	K.solid(106.3, F0$1, 37, 107, F0$1 + 4.1, 41);
	K.print(104.2, F0$1 + 2.5, 40.985, PI, "river", 1.6);
}
function hall(K, M, S, lights) {
	const T = F1$1 + LOW, G = [[27.6, 1], [38.1, 1]];
	for (let z = 21.6; z < 43.8; z += 1.5) if (!G.some(([q]) => Math.abs(z - q) < .2)) K.turnstile(30.15, F1$1, z, z < 24 || z > 41);
	for (const [x, z] of [
		[18.5, 26.5],
		[24.5, 26.5],
		[18.5, 32.5],
		[24.5, 32.5],
		[35.5, 26.5],
		[35.5, 38.5],
		[42.5, 26.5],
		[42.5, 38.5]
	]) {
		S(x - .3, F1$1, z - .3, x + .3, T, z + .3, M.walls.metroHall, {
			tile: 1.2,
			uvo: 0
		});
		S(x - .34, F1$1, z - .34, x + .34, F1$1 + .16, z + .34, M.metro.dark, { col: false });
		S(x - .42, T - .4, z - .42, x + .42, T - .36, z + .42, M.metro.green, { col: false });
		for (const a of [-1, 1]) for (const b of [-1, 1]) S(x + a * .29 - .018, F1$1 + .16, z + b * .29 - .018, x + a * .29 + .018, F1$1 + 1.9, z + b * .29 + .018, M.stainless, {
			col: false,
			cast: false
		});
		for (const s of [-1, 1]) K.print(x, F1$1 + 1.9, z + s * .312, s > 0 ? 0 : PI, "four", .34);
	}
	for (const x of [
		18.5,
		24.5,
		35.5,
		42.5
	]) K.girder(x, T, 21, x === 42.5 ? 31 : 44, .36);
	K.girder(42.5, T, 34, 44, .36);
	for (let i = 0; i < 4; i++) K.prop("ticket", 14.34, F1$1, 24.75 + i * 1.12, PI / 2, .53, .32, 1.95);
	K.print(14.012, F1$1 + 2.42, 26.4, PI / 2, "map", 4.2);
	S(22.6, F1$1, 41.6, 26.6, F1$1 + 2.75, 43.98, M.metro.green);
	K.shutter(24.6, F1$1, 41.6, PI, 3.4, 2.15);
	K.plate(K.F(24.6, F1$1 + 2.5, 41.59, PI), "HARBOUR NEWS  ·  TOBACCO", 0, 0, .012, 3.2, {
		h: .34,
		bg: "#1d5240",
		fg: "#e4dcc4"
	});
	S(15.2, F1$1, 38.2, 18.6, F1$1 + .95, 38.8, M.wood);
	S(15.1, F1$1 + .95, 38.14, 18.7, F1$1 + 1, 38.86, M.laminateDark, { col: false });
	K.officeChair(16.4, F1$1, 39.6, .5);
	K.phone(19.97, F1$1, 39, -PI / 2);
	kitMonitor(K, 17.4, F1$1 + 1, 38.5, 0);
	for (const [p, x, z, y] of [
		[
			"case2",
			20.9,
			29,
			.4
		],
		[
			"case1",
			21.5,
			29.5,
			1.9
		],
		[
			"duffel",
			21.2,
			28.7,
			.2
		],
		[
			"duffel",
			21.9,
			29.2,
			1.1
		],
		[
			"case1",
			20.8,
			29.6,
			.1
		],
		[
			"case2",
			27,
			36.5,
			2.2
		],
		[
			"duffel",
			27.5,
			36.8,
			.3
		],
		[
			"case1",
			27.6,
			36.3,
			.9
		],
		[
			"case1",
			33,
			30.2,
			.7
		],
		[
			"duffel",
			39.6,
			37.6,
			2.1
		],
		[
			"case2",
			46.8,
			37.9,
			.3
		]
	]) K.put(p, x, F1$1, z, y);
	K.solid(20.5, F1$1, 28.6, 22.1, F1$1 + .6, 29.9, { noDecal: true });
	K.solid(26.7, F1$1, 36.1, 27.9, F1$1 + .6, 37, { noDecal: true });
	for (const [x, z, y] of [
		[
			22.8,
			30.6,
			.1
		],
		[
			23.9,
			28.2,
			1.4
		],
		[
			28.2,
			35,
			1
		]
	]) {
		const f = K.F(x, F1$1, z, y);
		f.rbox(0, .035, 0, .75, .07, 1.85, .03, M.metro.cloth, { cast: false });
		f.rbox(.05, .085, .3, .7, .05, 1.15, .025, y > 1.2 ? M.linen : M.curtain.green, { cast: false });
		f.rbox(0, .12, -.72, .42, .12, .28, .05, M.linen, { cast: false });
	}
	K.bench(16.8, F1$1, 21.5, 0);
	K.bench(36.8, F1$1, 43.4, PI);
	K.bench(75, F1$1, 21.45, 0);
	K.bench(58, F1$1, 43.5, PI);
	K.shutter(24, F1$1, 21, 0, 4.4, 2.5, { dent: true });
	K.wallSign(24, F1$1 + 3, 21.02, 0, "HARBOUR STREET", {
		w: 2.4,
		h: .36,
		bg: "#1d5240"
	});
	K.bill(27.4, F1$1 + 1.6, 21, 0, "closed", .9);
	K.rubble(F1$1, [[
		"r3",
		22.6,
		21.6,
		.4,
		.8
	], [
		"r3",
		25.8,
		21.5,
		2.2,
		.7
	]]);
	for (const [x, z, yaw, k] of [
		[
			17.6,
			21,
			0,
			"network"
		],
		[
			14,
			31.6,
			PI / 2,
			"posterCurfew"
		],
		[
			14,
			34.6,
			PI / 2,
			"posterPier"
		],
		[
			33,
			21,
			0,
			"network"
		],
		[
			45,
			21,
			0,
			"posterHalvard"
		],
		[
			55,
			21,
			0,
			"posterPier"
		],
		[
			63,
			21,
			0,
			"posterCurfew"
		],
		[
			79,
			21,
			0,
			"posterHalvard"
		],
		[
			87,
			21,
			0,
			"posterPier"
		],
		[
			38.5,
			44,
			PI,
			"posterPier"
		],
		[
			45,
			44,
			PI,
			"network"
		],
		[
			53,
			44,
			PI,
			"posterHalvard"
		],
		[
			64,
			44,
			PI,
			"posterCurfew"
		]
	]) K.bill(x, F1$1 + 1.72, z, yaw, k, 1);
	K.scrawl2 = (x, y, z, yaw, k, w) => K.print(x, y, z, yaw, k, w);
	K.scrawl2(33.2, F1$1 + 1.6, 43.985, PI, "dontRide", 3);
	K.scrawl2(71, F1$1 + 1.7, 21.015, 0, "tracks", 2.8);
	K.scrawl2(95.985, F1$1 + 1.7, 28.5, -PI / 2, "zero", 2.6);
	K.firePoint(14.01, F1$1, 36, PI / 2);
	K.firePoint(50, F1$1, 21.01, 0);
	K.phone(40, F1$1, 43.99, PI);
	hung(K, 31.8, F1$1 + 2.75, 32.5, PI / 2, T, "board", 1.7);
	K.clock(28.6, T, 30.2, PI / 2, lights);
	K.clock(69.5, T, 39.5, PI / 2, lights);
	K.hangSign(47, F1$1 + 2.6, 22.5, PI / 2, "EAST EXIT  ·  STAFF", T, { bg: "#1d5240" });
	K.hangSign(47.2, F1$1 + 2.6, 29, PI / 2, "TRAINS  ·  LINE 4", T, {
		w: 2,
		bg: "#1d5240"
	});
	K.hangSign(33.5, F1$1 + 2.6, 26, PI / 2, "TRAINS  ·  LINE 4", T, {
		w: 2,
		bg: "#1d5240"
	});
	const dead = /* @__PURE__ */ new Set([
		"28:24",
		"34:41",
		"41:36.5",
		"46:24"
	]);
	for (const x of [
		17,
		22.5,
		28,
		34
	]) for (const z of [
		24,
		29.5,
		34.5,
		41
	]) K.tube(x, T, z, lights, {
		off: dead.has(x + ":" + z),
		flicker: x === 22.5 && z === 29.5 ? 1 : 0
	});
	for (const x of [41, 46]) for (const z of [
		24,
		28.5,
		36.5,
		41
	]) K.tube(x, T, z, lights, {
		off: dead.has(x + ":" + z),
		flicker: x === 46 && z === 41 ? 2 : 0
	});
	for (const x of [
		52,
		58,
		64,
		70,
		76,
		82,
		88
	]) K.tube(x, T, 22.5, lights, {
		intensity: 46,
		off: x === 64
	});
	for (const x of [
		52,
		58,
		64
	]) K.tube(x, T, 42.5, lights, { intensity: 46 });
	K.tube(69.5, T, 32.5, lights, { intensity: 46 });
	for (const z of [
		23,
		28,
		33,
		38,
		42.5
	]) K.tube(94, T, z, lights, { z: 1 });
	K.pipeBank(48, 92, 21.05, T, [
		[
			.09,
			M.painted.green,
			.5
		],
		[
			.06,
			M.steel,
			.44
		],
		[
			.045,
			M.painted.red,
			.42
		]
	], { dir: 1 });
}
var kitMonitor = (K, x, y, z, rot) => K.kit.monitor(x, y, z, rot, K.M.lampOff);
function plant(K, M, S, lights) {
	const H = F1$1 + 3.2;
	for (const z of [
		7,
		14,
		21,
		28,
		35
	]) K.tube(11.5, H, z, lights, {
		z: 1,
		intensity: 46,
		off: z === 21,
		flicker: z === 14 ? 1 : 0
	});
	for (const [x, z] of [
		[5, 9],
		[5, 18],
		[5, 23],
		[5, 30],
		[5, 35],
		[17, 17.5],
		[23, 17.5],
		[30, 17.5],
		[38, 8],
		[44, 8],
		[38, 15],
		[44, 15]
	]) K.tube(x, H, z, lights, {
		intensity: 50,
		off: x === 23
	});
	for (const [zr] of [[6.4], [11.6]]) {
		S(1.95, F1$1, zr - .4, 2.02, F1$1 + 2.35, zr + .4, M.metro.iron, { col: false });
		S(7.38, F1$1, zr - .4, 7.45, F1$1 + 2.35, zr + .4, M.metro.iron, { col: false });
		for (const y of [0, 1.16]) for (const q of [-.34, .34]) S(2, F1$1 + y, zr + q - .035, 7.4, F1$1 + y + .07, zr + q + .035, M.metro.iron, { col: false });
		for (let i = 0; i < 5; i++) for (const y of [.07, 1.23]) if (!(i === 3 && y > 1)) K.put("reel", 2.6 + i * 1.05, F1$1 + y, zr, i % 2 * PI + (y > 1 ? PI : 0));
		K.solid(2, F1$1, zr - .42, 7.4, F1$1 + 2.35, zr + .42);
	}
	K.put("reel", 7.8, F1$1, 5, .7);
	K.col(7.8, F1$1, 5, 0, .45, .45, 1.1);
	for (const z of [18.9, 23.5]) {
		K.put("fan", 2.45, F1$1, z, PI / 2);
		K.solid(1.2, F1$1, z - 1.45, 3.75, F1$1 + 2.65, z + 1.45);
	}
	K.put("valve", 7.9, F1$1, 15.7, 0);
	K.col(7.9, F1$1, 15.7, 0, .2, .2, 1.1);
	for (const [z, seed] of [
		[28.8, 1],
		[31.4, 2],
		[35.6, 3]
	]) shelf(K, 1.3, 5.6, z, F1$1, seed);
	K.table(7.6, F1$1, 37.2, PI, 2, .7, {
		bench: true,
		h: .9
	});
	K.cableTray(10.05, 12.95, 5, F1$1 + 2.75);
	for (const [x, r, m] of [
		[
			10.25,
			.07,
			M.painted.green
		],
		[
			10.45,
			.05,
			M.painted.red
		],
		[
			12.7,
			.09,
			M.steel
		]
	]) {
		K.F(x, F1$1 + 2.85, 21).cyl(0, 0, 0, r, 34, m, {
			rx: PI / 2,
			seg: 14,
			cast: false
		});
		for (let z = 5; z < 38; z += 3) K.F(x, F1$1 + 2.85, z).cyl(0, 0, 0, r + .018, .08, M.darkSteel, {
			rx: PI / 2,
			seg: 14,
			cast: false
		});
	}
	K.pipeBank(14, 34, 18.95, H, [
		[
			.16,
			M.painted.green,
			.62
		],
		[
			.1,
			M.painted.red,
			.5
		],
		[
			.07,
			M.steel,
			.46
		],
		[
			.05,
			M.painted.orange,
			.42
		]
	], { dir: -1 });
	K.cableTray(14, 34, 16.4, F1$1 + 2.55);
	K.pump(21.3, F1$1, 16.5, 0);
	K.put("valve", 20.5, F1$1, 16.4, 0);
	K.pump(28.2, F1$1, 18.5, PI);
	K.put("valve", 29, F1$1, 18.55, PI);
	K.col(29, F1$1, 18.55, 0, .18, .18, 1.1);
	K.col(20.5, F1$1, 16.4, 0, .18, .18, 1.1);
	for (const x of [
		37,
		40.4,
		43.8
	]) for (const z of [6.85, 12.05]) for (const k of [.45, 1.35]) K.prop("cabinet", x + k, F1$1, z, z < 9 ? 0 : PI, .45, .45, 2.1);
	for (const z of [6.85, 12.05]) K.cableTray(35.2, 46.8, z, F1$1 + 2.65);
	K.switchboard(41, F1$1, 4.02, 0, { open: true });
	K.print(38.6, F1$1 + 1.7, 4.012, 0, "volts", .4);
	K.print(46.985, F1$1 + 1.8, 9, -PI / 2, "volts", .4);
	for (const [x, z] of [
		[13, 32.5],
		[21, 32.5],
		[26, 32.5],
		[95, 32.5],
		[100, 34],
		[104.5, 34]
	]) K.tube(x, F0$1 + LOW, z, lights, { drop: 1.1 });
	K.table(12.7, F0$1, 35.1, PI, 5.2, .8, {
		bench: true,
		h: .92
	});
	for (const k of [0, .92]) K.prop("cabinet", 14.1 + k, F0$1, 31, 0, .45, .45, 2.1);
	shelf(K, 9.4, 12.2, 29.5, F0$1, 4);
	K.staffLockers(20.8, F0$1, 29.02, 0, 11, {
		mat: M.metro.green,
		open: [2, 7]
	});
	K.table(25.5, F0$1, 32.3, 0, 2.2, 1.2, {});
	for (const [x, z, y, t] of [
		[
			24.8,
			33.3,
			PI,
			0
		],
		[
			26.2,
			33.35,
			PI,
			0
		],
		[
			25.2,
			31.2,
			0,
			0
		],
		[
			27.4,
			31.4,
			.8,
			1
		]
	]) K.chair(x, F0$1, z, y, {
		tipped: !!t,
		mat: M.metro.seat
	});
	K.bill(18, F0$1 + 1.7, 31, PI / 2, "network", .95);
	K.clock(23, F0$1 + LOW, 30.6, 0, lights);
	K.phone(28.985, F0$1, 32.2, -PI / 2);
	K.firePoint(18.02, F0$1, 34.6, PI / 2);
	K.controlDesk(100.9, F0$1, 32.4, PI, 4.8, { deadOne: 2 });
	for (const z of [34.65]) for (const k of [0, .9]) K.prop("cabinet", 105.05 + k, F0$1, z + .4, PI, .45, .45, 2.1);
	for (const x of [97.9, 98.7]) {
		K.put("valve", x, F0$1, 35.3, PI);
		K.col(x, F0$1, 35.3, 0, .18, .18, 1.1);
	}
	K.pipeBank(97, 107, 35.95, F0$1 + LOW, [[
		.12,
		M.painted.teal,
		1
	], [
		.08,
		M.painted.teal,
		.95
	]], { dir: -1 });
	K.print(95, F0$1 + 2.4, 35.985, PI, "river", 1.6);
	K.kit.locker && K.staffLockers(93.02, F0$1, 34.2, PI / 2, 4, { mat: M.metro.grey });
	for (const [x, z] of [
		[100, 21],
		[106, 21],
		[100, 26],
		[107, 26],
		[108, 30],
		[100, 35],
		[107, 35],
		[100, 41],
		[107, 41]
	]) K.tube(x, z < 29 ? F1$1 + LOW : H, z, lights, { drop: z < 28 ? .7 : 0 });
	for (const x of [
		100.9,
		104.5,
		108.1
	]) {
		K.put("rectifier", x, F1$1, 20.7, 0);
		K.solid(x - .9, F1$1, 19.4, x + .9, F1$1 + 2.5, 22);
	}
	for (const y of [
		3.25,
		3.4,
		3.55
	]) {
		K.F(104.5, F1$1 + y, 19.2 + (y - 3.25) * 2).cyl(0, 0, 0, .022, 12.5, M.metro.copper, {
			rz: PI / 2,
			seg: 10,
			cast: false
		});
		for (let x = 99; x < 111; x += 2.4) K.F(x, F1$1 + y + .06, 19.2 + (y - 3.25) * 2).cyl(0, .02, 0, .04, .09, M.metro.cream, {
			seg: 10,
			cast: false
		});
	}
	for (let i = 0; i < 6; i++) K.prop("cabinet", 99.05 + i * .95, F1$1, 27.1, PI, .45, .45, 2.1);
	K.cableTray(97.2, 110.8, 27.1, F1$1 + 2.9);
	K.print(97.012, F1$1 + 1.9, 21, PI / 2, "volts", .55);
	K.print(110.985, F1$1 + 1.9, 22, -PI / 2, "volts", .55);
	for (const z of [
		34.85,
		38.05,
		41.25
	]) {
		for (let i = 0; i < 5; i++) K.put("battery", 100.85 + i * 1.7, F1$1, z, 0);
		K.solid(100, F1$1, z - .45, 108.5, F1$1 + 1.25, z + .45);
		K.cableTray(98, 110, z, F1$1 + 2.6);
	}
}
function riverGate(K, x, z) {
	const G = new THREE.Group(), kit = K.kit;
	for (const p of K.sets.gate || []) {
		const m = new THREE.Mesh(p.geo, K.M.metro[p.mat] || K.M.painted.gray);
		m.castShadow = m.receiveShadow = true;
		G.add(m);
	}
	G.position.set(x, F0$1, z);
	G.rotation.y = -PI / 2;
	const dark = new THREE.Mesh(new THREE.PlaneGeometry(4, 4.1), new THREE.MeshBasicMaterial({ color: 0 }));
	dark.position.set(106.93, F0$1 + 2.05, z);
	dark.rotation.y = -PI / 2;
	const both = new THREE.Group();
	both.add(G, dark);
	kit.scene.add(both);
	kit.gb.vis?.trackGroup(both);
	let to = 0, at = 0;
	(kit.level.events ||= {}).gate = (on, now, audio) => {
		to = on ? 1 : 0;
		if (now) at = to;
		else audio?.play("alarm", {
			x,
			y: F0$1 + 3,
			z
		}, {
			vol: .5,
			ref: 6
		});
	};
	kit.dynamic.push({
		obj: G,
		update(dt) {
			if (at !== to) at = to > at ? Math.min(to, at + dt / 7) : to;
			const e = at * at * (3 - 2 * at);
			G.position.y = F0$1 - e * 3.72;
		}
	});
}
/** warehouse shelving with a storeman's order in it */
function shelf(K, x0, x1, z, y, seed) {
	const M = K.M, f = K.F((x0 + x1) / 2, y, z), L = x1 - x0;
	let s = seed * 7919;
	const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
	for (const a of [
		-1,
		0,
		1
	]) for (const b of [-1, 1]) f.box(a * (L / 2 - .03), .95, b * .36, .045, 1.9, .045, M.metro.iron);
	for (const h of [
		.12,
		.72,
		1.32,
		1.88
	]) {
		f.box(0, h, 0, L, .03, .78, M.metro.grey);
		if (h > 1.8) continue;
		for (let x = -L / 2 + .25; x < L / 2 - .2;) {
			const w = .22 + r() * .3, k = r(), hh = .18 + r() * .24;
			if (k < .45) f.rbox(x + w / 2, h + .015 + hh / 2, (r() - .5) * .2, w, hh, .42, .012, k < .2 ? M.cardboard : k < .33 ? M.painted.teal : M.wood);
			else if (k < .62) for (const q of [-.18, .12]) f.cyl(x + w / 2, h + .135, q, .09, .24, q < 0 ? M.painted.red : M.metro.grey, { seg: 16 });
			else if (k < .78) {
				f.ring(x + w / 2, h + .06, 0, .16, .035, M.rubber, {
					rx: PI / 2,
					ry: 0
				});
				f.ring(x + w / 2, h + .12, .02, .15, .035, M.rubber, {
					rx: PI / 2,
					ry: 0
				});
			}
			x += w + .06 + r() * .1;
		}
	}
	K.level.addBox(V(x0, y, z - .4), V(x1, y + 1.9, z + .4), { kind: "metal" });
}
function street(K, M, S, lights, scene) {
	lights.add("street", V(9, 6.5, 5), {});
	lights.add("street", V(38, 6.5, 16), {});
	for (const x of [13, 33]) lights.add("padflood", V(x, 15, 10.5), {
		color: 0xaebfda,
		intensity: 4200,
		angle: 1.15,
		range: 40,
		fill: true
	});
	lights.add("padflood", V(17.5, 15, 10.5), {
		color: 0xaebfda,
		intensity: 1150,
		angle: 1,
		range: 40,
		volMul: .06
	});
	for (const [z0, z1, k] of [[
		2,
		4.4,
		1
	], [
		16.6,
		19,
		-1
	]]) {
		S(4, F2, z0, 44, F2 + .012, z1, M.sidewalk, {
			col: false,
			cast: false,
			tile: 3
		});
		const e = k > 0 ? z1 : z0;
		S(4, F2, e - .08, 44, F2 + .03, e + .08, M.castConcrete, {
			col: false,
			cast: false
		});
	}
	for (let x = 30.2; x < 44; x += 3) S(x, F2 + .002, 10.42, x + 1.5, F2 + .005, 10.56, M.painted.white, {
		col: false,
		cast: false
	});
	fronts(K, M);
	const lip = [];
	for (let x = 14.4; x < 29; x += 1.25) for (const [z, y] of [[x < 19 ? 6.9 : 7.9, 0], [x < 19 ? 14.1 : 13.1, PI]]) lip.push([
		"r1",
		x,
		z,
		y + Math.sin(x * 5) * .5,
		.62 + .2 * Math.sin(x * 3.1),
		.15,
		.1
	]);
	for (let z = 7.6; z < 14; z += 1.3) lip.push([
		"r2",
		13.95,
		z,
		PI / 2 + Math.sin(z * 4) * .5,
		.8,
		.1,
		.1
	]);
	K.rubble(F2 - .18, lip);
	const cut = (x0, z0, x1, z1, i) => {
		const o = { col: false }, j = .05 * Math.sin(i * 2.7), d = .05 * Math.cos(i * 4.1), ax = x1 - x0 > z1 - z0 ? 0 : 1, g = (y0, y1, out, m) => S(x0 - (ax ? out : 0), F2 + y0, z0 - (ax ? 0 : out), x1 + (ax ? out : 0), F2 + y1, z1 + (ax ? 0 : out), m, o);
		g(-.13, -.004, .13 + j, M.asphalt);
		g(-.36 + d, -.13, .08 - j, M.brokenConcrete);
	};
	let c = 0;
	for (let x = 14; x < 28.6; x += .82) for (const s of [-1, 1]) {
		const z = s < 0 ? x < 19 ? 7 : 8 : x < 19 ? 14 : 13;
		cut(x, z - .02, Math.min(x + .8, 29), z + .02, c++);
	}
	for (let z = 7; z < 14; z += .82) cut(13.98, z, 14.02, Math.min(z + .8, 14), c++);
	const side = [];
	let n = 0;
	for (let x = 14.3; x < 29; x += 1.5) for (const s of [-1, 1]) {
		const z = s < 0 ? x < 19 ? 7 : 8 : x < 19 ? 14 : 13, lo = x < 19 ? F1$1 : F1$1 + 4.65 * (x - 19) / 10;
		for (let y = -.75 - n % 3 * .3; y > lo + .5; y -= 1.35 + .4 * Math.sin(n * 2.3)) {
			n++;
			side.push([
				[
					"r1",
					"r2",
					"r3",
					"r2"
				][n % 4],
				x + .4 * Math.sin(n * 1.9),
				y,
				z,
				n * 1.37,
				.5 + .35 * Math.abs(Math.sin(n * 3.7))
			]);
		}
	}
	for (let z = 7.5; z < 14; z += 1.4) for (let y = -.8; y > F1$1 + .4; y -= 1.4) {
		n++;
		if (z > 9.6 && z < 11.6 && y < F1$1 + 3) continue;
		side.push([
			[
				"r2",
				"r1",
				"r3"
			][n % 3],
			14,
			y - .2 * Math.sin(n),
			z,
			n * 1.37,
			.5 + .3 * Math.abs(Math.sin(n * 2.9))
		]);
	}
	for (const [p, x, y, z, yaw, s] of side) K.put(p, x, y - .2, z, yaw, {
		s,
		rx: .5 * Math.sin(yaw * 3),
		rz: .4 * Math.cos(yaw * 5),
		mats: { concrete: M.brokenConcrete }
	});
	K.rubble(F1$1, [
		[
			"pile",
			17.9,
			8.1,
			.3,
			.8,
			0,
			0,
			.75
		],
		[
			"pile",
			17.8,
			13,
			2,
			.75,
			0,
			0,
			.7
		],
		[
			"r4",
			14.8,
			8,
			1.3,
			.8,
			0,
			0,
			.55
		],
		[
			"r1",
			14.9,
			13.1,
			2.4,
			.8,
			0,
			0,
			.4
		],
		[
			"r3",
			16.4,
			9.6,
			.5,
			.8
		],
		[
			"r3",
			15.8,
			12,
			2.1,
			.9
		],
		[
			"r3",
			18.5,
			10.8,
			1,
			.7
		]
	]);
	for (const [p, x, z, y, s] of [
		[
			"r2",
			21,
			8.35,
			.4,
			.7
		],
		[
			"r3",
			23.4,
			12.6,
			1.4,
			.9
		],
		[
			"r3",
			26.2,
			8.5,
			.2,
			.8
		]
	]) K.put(p, x, F1$1 + 4.65 * (x - 19) / 10 + .02, z, y, {
		s,
		rz: .43
	});
	K.put("r4", 28.8, F2 - .15, 14.4, .6, { s: .8 });
	K.col(28.8, F2, 14.4, 0, .6, .45, .6, "concrete");
	K.put("r1", 12.6, F2 - .1, 7.6, .2, { s: .9 });
	K.col(12.6, F2, 7.6, 0, .45, .4, .5, "concrete");
	wreck(K, M, lights, scene);
	const C = K.town;
	C.car(7, 13.5, PI / 2 + .08, {
		kind: "sedan",
		paint: M.painted.blue
	});
	C.car(24, 15.6, .1, {
		kind: "wagon",
		paint: M.painted.white
	});
	C.car(23, 4.4, PI - .12, {
		kind: "pickup",
		paint: M.painted.gray
	});
	C.car(39, 15.4, PI / 2 - .1, {
		kind: "sedan",
		paint: M.painted.red
	});
	K.flare(30, F2, 12.6, .7, lights);
	K.flare(16.4, F1$1, 10.6, 2, lights);
}
/** the house fronts: shops at the pavement, three rows of windows, a string course */
function fronts(K, M) {
	const N = [
		[
			"MERIDIAN BANK",
			1,
			0
		],
		[
			"DOCKSIDE COFFEE",
			0,
			1
		],
		[
			"H. OSEI TAILOR",
			0,
			0
		],
		[
			"HARBOUR PHARMACY",
			0,
			1
		],
		[
			"PAWN  ·  LOANS",
			1,
			0
		],
		[
			"CANTON HOUSE",
			0,
			1
		],
		[
			"BRANDT & COLE",
			1,
			0
		],
		[
			"PIER HARDWARE",
			0,
			1
		],
		[
			"LUNA RECORDS",
			1,
			0
		],
		[
			"FERRY TICKETS",
			0,
			1
		]
	], col = [
		M.metro.green,
		M.painted.blue,
		M.metro.dark,
		M.painted.red
	];
	for (const [z, yaw, o, top] of [[
		2,
		0,
		0,
		15
	], [
		19,
		PI,
		5,
		11
	]]) {
		for (let i = 0; i < 5; i++) {
			const [name, shut, boards] = N[i + o], x = 8 + i * 8;
			K.shopFront(x, F2, z, yaw, 5.4, name, {
				shut,
				boards,
				dent: i === 0,
				mat: col[(i * 3 + o) % 4],
				bg: [
					"#1d3a30",
					"#1c2c44",
					"#2a211a",
					"#4a1a16"
				][(i * 3 + o) % 4]
			});
		}
		for (let i = 0; i < 5; i++) {
			const x = 12 + i * 8;
			if (x < 43) {
				const f = K.F(x, F2, z, yaw);
				f.box(0, 1.1, .03, 1.1, 2.2, .06, M.metro.dark);
				f.box(0, 2.45, .02, 1.1, .4, .03, M.carGlass, { cast: false });
				f.box(0, 2.75, .08, 1.5, .2, .18, M.castConcrete);
				f.box(0, .06, .2, 1.4, .12, .4, M.castConcrete);
				f.cyl(.4, 1.05, .08, .025, .05, M.brass, {
					rx: PI / 2,
					seg: 10,
					cast: false
				});
			}
		}
		K.slab(4, 3.75, z - .02 - (yaw ? .16 : 0), 44, 3.97, z + .02 + (yaw ? 0 : .16), M.castConcrete, { col: false });
		for (let r = 0; 5.3 + r * 3.1 < top - 1; r++) for (let x = 5.7, k = 0; x < 43.4; x += 2.36, k++) K.streetWindow(x, 5.3 + r * 3.1, z, yaw, 1.15, 1.7, (k * 7 + r * 5 + o) % 23 === 4);
	}
	for (const [x, yaw, top] of [[
		4,
		PI / 2,
		12
	], [
		44,
		-PI / 2,
		13
	]]) for (let r = 0; 2.2 + r * 3.1 < top - 1; r++) for (let z = 3.8; z < 18; z += 2.4) K.streetWindow(x, 2.2 + r * 3.1, z, yaw, 1.15, 1.7, false);
}
/** Dustoff Two where it fell: the hull on its side skids, the tail broken off behind it */
function wreck(K, M, lights, scene) {
	const H = {
		olive: M.metro.dark,
		olive2: M.metro.dark,
		alu: M.stainless,
		black: M.plasticBlack,
		glass: M.glass,
		rubber: M.rubber,
		white: M.painted.white,
		red: M.plasticRed,
		grey: M.painted.gray,
		seat: M.metro.cloth,
		yellow: M.metro.yellow,
		blade: M.metro.dark,
		skin: M.metro.leather,
		dial: M.lampOff,
		lampR: M.lampOff,
		lampG: M.lampOff,
		lampW: M.lampOff
	};
	H.olive = M.heliOlive;
	H.olive2 = M.heliOlive2;
	const cut = 3.55, piece = (geo, keep) => {
		const p = geo.attributes.position, ix = geo.index.array, out = [];
		for (let i = 0; i < ix.length; i += 3) if (keep((p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3)) out.push(ix[i], ix[i + 1], ix[i + 2]);
		if (!out.length) return null;
		const g = new THREE.BufferGeometry();
		for (const a of [
			"position",
			"normal",
			"uv"
		]) g.setAttribute(a, p === geo.attributes[a] ? p : geo.attributes[a]);
		g.setIndex(out);
		return g;
	};
	const at = (x, y, z, yaw, pitch, roll) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")), V(1, 1, 1));
	const hull = at(34.2, F2 - .22, 8, PI / 2 + .06, -.05, .16), tail = at(36.8, F2 - .6, 5.2, PI / 2 + .5, .12, .7), mast = at(34.4, F2 - .75, 8.6, PI / 2 + .7, .05, .26);
	for (const { part, mat, geo } of modelFile("heli") || []) {
		const m = H[mat] || M.metro.dark, add = (g, mx) => g && K.gb.add(g, mx, m, 1.5, { cast: mat !== "glass" });
		if (part === "rotor") add(piece(geo, (z) => z > -2.4), mast);
		else if (part === "trotor") add(geo, tail);
		else {
			add(piece(geo, (z) => z < cut), hull);
			add(piece(geo, (z) => z >= cut), tail);
		}
	}
	const fire = new Fire(scene, lights, [[
		38.55,
		F2 + .05,
		8,
		.75,
		2.3
	], [
		34.6,
		F2 + 2.15,
		8.15,
		.5,
		1.25
	]], {
		smoke: 16,
		wind: [-3.5, 1.2],
		light: { pos: [
			38.7,
			F2 + 1.25,
			8.3
		] }
	});
	K.kit.dynamic.push(fire);
	K.rubble(F2, [[
		"r2",
		38.5,
		8.1,
		.7,
		.8
	], [
		"r3",
		38.9,
		7.4,
		2,
		.8
	]]);
	K.col(38.55, F2, 8, 0, .55, .55, .8, "concrete");
	K.solid(30, F2, 6.7, 37.9, F2 + 2.4, 9.4);
	K.level.addBox(V(38.2, F2, 2.4), V(43.6, F2 + 1.9, 5.2), { kind: "metal" });
}
/** the tunnel that runs past the train: lining rings, ribs, track, lamps and cable brackets on a loop. speed in m/s */
function ride(kit, K, M, scene) {
	const G = new THREE.Group(), x0 = 1, L = 110, y = F0$1, zc = TRAIN.z + 12, m = new THREE.Matrix4(), hw = 3.42, r = 1.6, parts = [];
	const add = (pitch, geo, mat, n = Math.floor(L / pitch)) => {
		const I = new THREE.InstancedMesh(geo, mat, n);
		I.frustumCulled = false;
		I.castShadow = false;
		I.receiveShadow = false;
		G.add(I);
		parts.push({
			I,
			pitch,
			n
		});
	};
	const sec = [[-3.42, 0]];
	for (let k = 0; k <= 8; k++) {
		const a = k / 8 * PI / 2;
		sec.push([-1.8199999999999998 - Math.cos(a) * r, 2.57 + Math.sin(a) * r]);
	}
	for (let k = 8; k >= 0; k--) {
		const a = k / 8 * PI / 2;
		sec.push([1.8199999999999998 + Math.cos(a) * r, 2.57 + Math.sin(a) * r]);
	}
	sec.push([hw, 0]);
	const strip = (len, inset, tile) => {
		const pos = [], nrm = [], uv = [], idx = [];
		let s = 0;
		const P2 = sec.map(([z, v]) => [z * (1 - inset / hw), v - (v > 0 ? inset : 0)]);
		P2.forEach(([z, v], i) => {
			const a = P2[Math.max(0, i - 1)], b = P2[Math.min(P2.length - 1, i + 1)], dz = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(dz, dv);
			if (i) s += Math.hypot(z - P2[i - 1][0], v - P2[i - 1][1]);
			for (const x of [0, len]) {
				pos.push(x, y + v, zc + z);
				nrm.push(0, -dz / l, dv / l);
				uv.push(x / tile, s / tile);
			}
			if (i) {
				const j = (i - 1) * 2;
				idx.push(j, j + 1, j + 3, j, j + 3, j + 2);
			}
		});
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
		g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
		g.setIndex(idx);
		return g;
	};
	add(2.4, strip(2.4, 0, 2.4), M.liningRide);
	add(4.8, strip(.36, .1, 2.4), M.liningRide);
	const box = (w, h, d, x, yy, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + yy, zc + z);
	{
		const g = new THREE.PlaneGeometry(3.2, 2.76).rotateX(-PI / 2).translate(1.6, y + .05, zc), u = g.attributes.uv;
		for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 1.725);
		add(3.2, g, M.ballastRide);
	}
	for (const p of K.sets.track || []) add(3, p.geo.clone().translate(1.5, y, zc), M.metro[p.mat]);
	for (const p of K.sets.third || []) add(3, p.geo.clone().translate(1.5, y, zc + 1.42), M.metro[p.mat]);
	for (const s of [-1, 1]) add(1.6, box(.05, .62, .16, .8, 1.75, s * 3.33), M.darkSteel);
	const wall = (part, mat, s) => {
		for (const p of K.sets[part] || []) add(9.6, p.geo.clone().rotateY(s > 0 ? PI : 0).translate(s > 0 ? 2 : 6.8, y + 2.5, zc + s * 3.4), mat || M.metro[p.mat]);
	};
	for (const s of [-1, 1]) {
		wall("bulkhead", null, s);
		wall("bulkheadlamp", M.lampWhite, s);
	}
	scene.add(G);
	for (const s of [-1, 1]) for (const [v, rr] of [
		[-.2, .036],
		[-.05, .036],
		[.1, .026],
		[.25, .02]
	]) K.F(56, y + 1.75 + v, zc + s * 3.28).cyl(0, 0, 0, rr, 109, M.rubber, {
		rz: PI / 2,
		seg: 8,
		cast: false
	});
	const R = {
		speed: 17,
		s: 0,
		group: G
	};
	kit.level.ride = R;
	const place = () => {
		for (const p of parts) {
			const off = R.s % p.pitch;
			for (let i = 0; i < p.n; i++) p.I.setMatrixAt(i, m.makeTranslation(x0 + (i + 1) * p.pitch - off - p.pitch, 0, 0));
			p.I.instanceMatrix.needsUpdate = true;
		}
	};
	place();
	kit.gb.vis?.trackGroup(G);
	kit.dynamic.push({ update(dt) {
		if (G.visible) {
			R.s += R.speed * dt;
			place();
		}
	} });
}
// src/maps/metro/index.js
var [F0, F1] = FY, P = CAR.floor;
var SPAWNS = [
	[
		6.5,
		4.5,
		2
	],
	[
		42.5,
		16.5,
		2
	],
	[
		2.5,
		5.5,
		1
	],
	[
		7.5,
		24.5,
		1
	],
	[
		2.5,
		36.5,
		1
	],
	[
		45.5,
		5.5,
		1
	],
	[
		15.5,
		42.5,
		1
	],
	[
		28.5,
		22.5,
		1
	],
	[
		110,
		19.5,
		1
	],
	[
		109.5,
		42.5,
		1
	],
	[
		94.5,
		42.5,
		1
	],
	[
		69.5,
		42.5,
		1
	],
	[
		3.5,
		26.5,
		0
	],
	[
		3.5,
		39.5,
		0
	],
	[
		10.5,
		30.5,
		0
	],
	[
		27.5,
		30.5,
		0
	],
	[
		99.5,
		25.5,
		0
	],
	[
		105.5,
		39,
		0
	],
	[
		105.5,
		33.5,
		0
	],
	[
		58.5,
		25.5,
		0
	],
	[
		90.5,
		40,
		0
	]
];
var RIDE_SPAWNS = [
	[
		36.5,
		50.5,
		0
	],
	[
		38.5,
		50.5,
		0
	],
	[
		40.5,
		50.5,
		0
	]
];
var CORPSES = [
	[
		25.5,
		34.5,
		"walker",
		1
	],
	[
		60.5,
		31.5,
		"walker",
		0
	],
	[
		75.5,
		34.5,
		"walker",
		0
	],
	[
		11.5,
		14.5,
		"walker",
		1
	],
	[
		100.5,
		24.5,
		"walker",
		1
	],
	[
		21.5,
		31.5,
		"walker",
		0
	]
];
var RIDING = typeof location !== "undefined" && new URLSearchParams(location.search).has("ride");
var metro_default = {
	id: "metro",
	name: "HARBOUR STREET",
	subtitle: "LINE 4 · SUBWAY STATION",
	W: 112,
	D: 56,
	floorY: FY,
	keep: {
		zone: "ride",
		x0: TRAIN.x0 + .55
	},
	climb: 1.2,
	islands: [
		"rideW",
		"rideN",
		"rideS",
		"rideE",
		"rideCar"
	],
	set: "hospital",
	metro: true,
	models: [
		"metrocar",
		"metroset",
		"heli"
	],
	zones: ZONES,
	doors: DOORS,
	windows: WINDOWS,
	innerWalls: INNER,
	spawns: [...SPAWNS, ...RIDE_SPAWNS],
	playerStart: RIDING ? [
		76.5,
		F0 + P,
		TRAIN.z + 12
	] : [
		31.5,
		0,
		12.5
	],
	survivalStart: {
		pos: RIDING ? [
			76.5,
			F0 + P,
			TRAIN.z + 12
		] : [
			54.5,
			F0 + P,
			32.5
		],
		yaw: RIDING ? Math.PI / 2 : -Math.PI / 2
	},
	menuStage: {
		at: [66, 29.5],
		yaw: Math.PI / 2,
		type: "walker",
		f: 0
	},
	caps: [
		[
			0,
			0,
			48,
			2,
			15
		],
		[
			0,
			0,
			4,
			21,
			12
		],
		[
			44,
			0,
			48,
			21,
			13
		],
		[
			0,
			19,
			48,
			22,
			11
		]
	],
	outside: {
		wall: "hospFacade",
		roof: "roofTar",
		coping: "coping"
	},
	atmosphere: {
		sky: {
			cover: .7,
			zenith: [
				.12,
				.14,
				.18
			],
			horizon: [
				.3,
				.26,
				.24
			],
			glow: [
				.3,
				.15,
				.07
			],
			cloudLit: [
				.26,
				.24,
				.23
			]
		},
		moonColor: 0xaebbd6,
		moonIntensity: 4.4,
		moonVol: .05,
		moonShadowR: 30,
		fog: {
			density: .022,
			color: [
				.004,
				.0036,
				.0036
			]
		},
		exposure: {
			key: .07,
			maxE: 2.4
		}
	},
	waveTypes: [[
		"lineman",
		1,
		.4,
		.03,
		.3,
		"NIGHT SHIFT"
	]],
	ambience: [
		[
			"fire",
			38.6,
			.8,
			8,
			.7,
			4
		],
		[
			"machine",
			104.5,
			F1 + 1.2,
			20.7,
			.4,
			3
		],
		[
			"hum",
			104.5,
			F1 + 1.5,
			27,
			.1,
			2
		],
		[
			"hum",
			41,
			F1 + 2,
			9,
			.08,
			2
		],
		[
			"machine",
			2.5,
			F1 + 1.4,
			21,
			.3,
			3
		],
		[
			"hum",
			60,
			F0 + 3,
			32,
			.07,
			3
		],
		[
			"drips",
			97,
			F0 + 1,
			39,
			.5,
			3
		],
		[
			"drips",
			12,
			F0 + 1,
			26,
			.45,
			3
		],
		[
			"drips",
			24,
			F1 + 1,
			17.5,
			.3,
			3
		]
	],
	corpses: CORPSES,
	dress
};
export { metro_default as default };
