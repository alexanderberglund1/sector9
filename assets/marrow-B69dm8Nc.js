import * as THREE from "three";
import { t as TownKit } from "./townprops-C7LxRNN9.js";
import { t as InteriorKit } from "./interiors-Cobqtz0G.js";
// src/maps/marrow/interiors.js
function furnishMarrow(kit) {
	const I = new InteriorKit(kit), M = kit.M, U = M.uph;
	const PI = Math.PI, E = PI / 2, W = -PI / 2;
	I.rug(27.4, 49, 0, 3, 2.2, M.carpet.red);
	I.sofa(27.4, 50.45, PI, U.green, 2.2);
	I.coffeeTable(27.4, 49, 0);
	I.armchair(25.6, 48.2, E + .3, U.beige);
	I.tvStand(27.2, 47.3, 0, true);
	I.bookshelf(33.5, 47.2, 0);
	I.woodChair(31.6, 49.6, 1.1, true);
	I.counterRun(27, 54.65, PI, 2.4, {
		sink: -.4,
		stove: .8
	});
	I.fridge(28.75, 54.6, PI, true);
	I.diningTable(32, 53.3, 0, 1.4, .85, 4, .4);
	I.rug(63, 31.6, 0, 2.6, 1.8, M.carpet.beige);
	I.sofa(63, 29.5, 0, U.brown, 2);
	I.coffeeTable(63, 31.2, 0, 1, .55);
	I.tvStand(63, 36.7, PI, true);
	I.armchair(61.6, 35.6, E + .4, U.red);
	I.bed(68.2, 30.1, 0, 1.4, U.blue);
	I.dresser(68, 36.65, PI, 1);
	I.woodChair(66.6, 32.8, -.4);
	I.rug(77.8, 60.8, E, 2.4, 2, M.carpet.green);
	I.sofa(75.5, 60.8, E, U.gray, 2);
	I.coffeeTable(77, 60.8, E, 1, .55);
	I.armchair(77.6, 63.3, PI, U.brown);
	I.counterRun(81.4, 63.65, PI, 3, {
		sink: .4,
		stove: -.9
	});
	I.fridge(83.45, 63.6, PI);
	I.diningTable(81.2, 60.6, 0, 1.4, .85, 4, .5);
	I.bookshelf(83.65, 58.9, W, .9, 1.7);
	I.counter(30.6, 74.3, PI, 2.4, { drawerOpen: true });
	I.gondola(34, 70.6, E, 4, 1.5, .45);
	I.gondola(37.2, 70.6, E, 4, 1.5, .35);
	I.coolers(31, 67.4, 0, 3);
	I.wallShelf(39.75, 73.6, W, 2.6, 1.9, .4);
	I.counter(79, 70.62, 0, 6, {
		front: M.vinylRed,
		top: M.laminate,
		registerAt: 2.5
	});
	for (let x = 76.5; x <= 81.6; x += 1) I.stool(x, 71.45, x === 78.5 || x === 80.5);
	I.booth(76.9, 74.88, E, M.vinylRed);
	I.booth(84.6, 74.88, E, M.vinylRed);
	I.booth(84.6, 71.9, E, M.vinylRed);
	I.woodChair(82.6, 72.6, 2.2, true);
	I.counterRun(79.3, 67.35, 0, 4.4, {
		sink: -1.3,
		stove: .9,
		top: M.steel,
		front: M.steel
	});
	I.fridge(85.9, 67.4, 0, true);
	I.counter(95.4, 72.25, 0, 3.4, {
		front: M.laminate,
		top: M.laminateDark
	});
	I.gondola(99.6, 73.6, E, 3, 1.4, .3);
	I.gondola(102.6, 73.6, E, 3, 1.4, .25);
	I.wallShelf(91.25, 73.6, E, 4, 1.9, .3);
	I.wallShelf(95.8, 67.25, 0, 5, 2, .25);
	I.wallShelf(100.8, 67.25, 0, 3.6, 2, .35);
	I.fileCabinet(92, 69.35, PI, true);
	I.counter(101.5, 100.6, PI, 3.2, {
		front: M.laminateDark,
		top: M.laminate,
		register: false
	});
	for (const [x, z, a] of [
		[
			106.5,
			100.8,
			0
		],
		[
			106.5,
			104.6,
			PI
		],
		[
			110.5,
			100.8,
			.15
		]
	]) {
		I.officeDesk(x, z, a);
		kit.monitor(x - .3, .76, z - .1 * Math.cos(a), a + PI);
		kit.chair(x + .1, z - .75 * Math.cos(a), a + PI, a === .15);
	}
	kit.locker(108.5, 108.4, PI, 5, "blue");
	I.fileCabinet(116.4, 98.6, W);
	I.fileCabinet(116.4, 99.2, W, true);
	I.fileCabinet(99.6, 107.9, E);
	I.bars(92.5, 101, 92.5, 104.95, 2.6, 1.5, true);
	I.bars(92.5, 104.95, 92.5, 108.9, 2.6, 1.5, false);
	I.bars(87, 104.95, 92.5, 104.95, 2.6, null);
	I.cot(88, 102.9, 0);
	I.cot(88, 107, 0);
	I.officeDesk(95, 98.6, PI);
	I.fileCabinet(97.4, 103, W);
	I.fileCabinet(97.4, 103.6, W, true);
	I.fileCabinet(97.4, 104.2, W);
	I.gunRack(114.5, 108.55, PI, .75);
	I.gunRack(116.55, 105.6, W, .85);
	kit.crate(113, 105, .8, .2);
	kit.crate(113.1, 105, .55, .5, .76);
	I.counter(170, 107.2, PI, 3, { drawerOpen: true });
	I.gondola(175, 102.6, E, 4, 1.4, .4);
	I.gondola(178.5, 102.6, E, 4, 1.4, .3);
	I.coolers(182.6, 103.6, W, 4);
	I.wallShelf(174, 99.25, 0, 3, 1.8, .35);
	I.wallShelf(181, 108.75, PI, 2.4, 1.8, .5);
	for (let x = 153.2; x < 166; x += 1.35) {
		const b = x > 160 && x < 162;
		I.pew(x, 40.6, E, 3.8, b);
		I.pew(x, 47.4, E, 3.8, false);
	}
	kit.box(168.6, 0, 44, .9, 1, 2.2, M.woodDark, { kind: "wood" });
	kit.box(168.6, 1, 44, 1, .02, 2.3, M.paper, {
		col: false,
		cast: false
	});
	kit.box(167.2, 0, 41.2, .5, 1.1, .45, M.woodDark, {
		kind: "wood",
		rot: .3
	});
	for (const z of [42.9, 45.1]) kit.cyl(168.6, 1.02, z, .04, .32, M.enamel, {
		col: false,
		seg: 10
	});
	I.bed(74.6, 114.1, 0, 1.4, U.red);
	I.dresser(71.9, 113.3, 0, 1);
	I.sofa(67.5, 116.2, E, U.beige, 2);
	I.coffeeTable(69, 116.2, E, .9, .5);
	I.counterRun(73.5, 118.6, PI, 2, {
		sink: .3,
		uppers: false
	});
}
// src/maps/marrow/dress.js
function dressMarrow(kit, lights, scene) {
	const M = kit.M;
	const yellow = {
		mat: M.roadPaintYellow,
		w: .1
	};
	kit.sidewalk(41, 26, 44, 77, "e");
	kit.sidewalk(52, 26, 55, 45, "w");
	kit.sidewalk(52, 51, 55, 77, "w");
	kit.sidewalk(55, 42, 121, 45, "s");
	kit.sidewalk(55, 51, 121, 54, "n");
	kit.sidewalk(1, 77, 44, 80, "s");
	kit.sidewalk(52, 77, 124, 80, "s");
	kit.sidewalk(134, 77, 199, 80, "s");
	kit.sidewalk(1, 92, 124, 95, "n");
	kit.sidewalk(134, 92, 140, 95, "n");
	kit.sidewalk(186, 92, 199, 95, "n");
	kit.sidewalk(121, 26, 124, 45, "e");
	kit.sidewalk(121, 51, 124, 77, "e");
	kit.sidewalk(121, 95, 124, 124, "e");
	kit.sidewalk(134, 26, 137, 77, "w");
	kit.sidewalk(134, 128, 137, 137, "w");
	kit.sidewalk(44, 124, 124, 127, "s");
	kit.sidewalk(44, 133, 124, 136, "n");
	const dbl = (a, b, alongX) => {
		const o = alongX ? [[0, -.06], [0, .06]] : [[-.06, 0], [.06, 0]];
		for (const [dx, dz] of o) kit.roadLine([a[0] + dx, a[1] + dz], [b[0] + dx, b[1] + dz], yellow);
	};
	dbl([1.5, 86], [43.5, 86], true);
	dbl([52.5, 86], [123.5, 86], true);
	dbl([134.5, 86], [198.5, 86], true);
	dbl([129, 26.5], [129, 79.5], false);
	dbl([129, 92.5], [129, 136.5], false);
	kit.roadLine([129, 139.5], [129, 158.5], {
		...yellow,
		dash: 3,
		gap: 6
	});
	kit.roadLine([48, 26.5], [48, 79.5], {
		...yellow,
		dash: 3,
		gap: 6
	});
	kit.roadLine([52.5, 48], [123.5, 48], {
		...yellow,
		dash: 3,
		gap: 6
	});
	kit.roadLine([44.5, 130], [123.5, 130], {
		...yellow,
		dash: 3,
		gap: 6
	});
	kit.roadLine([1.5, 80.6], [123.5, 80.6]);
	kit.roadLine([134.5, 80.6], [198.5, 80.6]);
	kit.roadLine([1.5, 91.4], [123.5, 91.4]);
	kit.roadLine([134.5, 91.4], [198.5, 91.4]);
	const crosswalk = (x, z0, z1) => {
		for (let z = z0 + .6; z < z1 - .6; z += 1.5) kit.roadLine([x - 1.5, z], [x + 1.5, z], { w: .5 });
	};
	crosswalk(119.5, 80, 92);
	crosswalk(138.5, 80, 92);
	crosswalk(81, 80, 92);
	kit.roadLine([44.5, 79.2], [47.8, 79.2], { w: .4 });
	kit.roadLine([123.2, 48.2], [123.2, 50.6], { w: .4 });
	kit.roadLine([123.2, 130.2], [123.2, 132.6], { w: .4 });
	const street = (x, z, yaw, state) => {
		const zl = lights.lampMat(x, z, "street", "lensSodium");
		const own = state ? zl.clone() : null;
		if (own) own.userData = { ...zl.userData };
		const { pos, dir } = kit.streetLight(x, z, yaw, own || zl);
		lights.add("street", pos, {
			dir,
			off: state === "dead",
			flicker: state === "flicker" ? 1 : 0,
			emissive: own || void 0
		});
	};
	const N = Math.PI / 2, S = -Math.PI / 2, E = 0, Wd = Math.PI;
	for (const [x, st] of [
		[12],
		[34, "dead"],
		[62],
		[90, "flicker"],
		[116],
		[142, "dead"],
		[170],
		[194, "dead"]
	]) street(x, 79.35, N, st);
	for (const [x, st] of [
		[23, "dead"],
		[48],
		[76, "dead"],
		[104],
		[152],
		[180, "flicker"]
	]) street(x, 92.65, S, st);
	for (const [z, st] of [
		[32],
		[56, "dead"],
		[72]
	]) street(43.35, z, E, st);
	for (const [x, st] of [
		[66, "dead"],
		[90],
		[114, "flicker"]
	]) street(x, 44.35, N, st);
	for (const [z, st] of [
		[36],
		[64, "dead"],
		[104],
		[120, "dead"]
	]) street(123.35, z, E, st);
	for (const [z, st] of [[50, "dead"], [132]]) street(134.65, z, Wd, st);
	for (const [x, st] of [
		[54, "dead"],
		[82],
		[110]
	]) street(x, 126.35, N, st);
	street(30, 18.6, N);
	const T = new TownKit(kit), P = M.painted;
	const walk = (x0, z0, x1, z1) => kit.sidewalk(x0, z0, x1, z1, "", { h: .12 });
	kit.box(22.5, 2.35, 19.12, 6.4, .75, .25, M.foundation, { col: false });
	kit.box(22.5, 3, 19.05, 7.2, .16, .5, M.foundation, { col: false });
	for (const k of [-1, 1]) {
		const x = 22.5 + k * 4.1;
		kit.box(x, 0, 20.3, .35, 2.2, 2.6, M.foundation, {
			rot: k * .45,
			kind: "concrete"
		});
		kit.box(x + k * .5, 0, 21.8, .35, 1.2, 1.2, M.foundation, {
			rot: k * .45,
			kind: "concrete"
		});
	}
	for (let x = 20.15; x < 25; x += .16) {
		const bent = x > 22.4 && x < 23.6;
		kit.box(x, 0, 3.08, .035, bent ? 1.3 : 2.35, .035, M.rusty, {
			col: false,
			rot: bent ? {
				x: .55,
				y: 0,
				z: 0
			} : 0
		});
	}
	for (const y of [
		.3,
		1.2,
		2.2
	]) kit.box(22.5, y, 3.08, 4.9, .06, .05, M.rusty, { col: false });
	kit.box(22.5, .005, 12, 2.2, .02, 14, M.floorConcreteWet, {
		col: false,
		cast: false
	});
	T.chainlink([1, 17.5], [19, 17.5], { wire: true });
	T.chainlink([26, 17.5], [90, 17.5], { wire: true });
	T.chainlink([97, 17.5], [124, 17.5], { wire: true });
	T.chainlink([124, 17.5], [134, 17.5], { h: 2.2 });
	for (const x of [124, 134]) kit.box(x, 0, 17.5, .2, 2.7, .2, M.galvanized);
	kit.box(129, .9, 17.42, .25, .3, .08, M.darkSteel, { col: false });
	T.chainlink([134, 17.5], [199, 17.5], { wire: true });
	kit.box(93.5, .05, 18.9, 7, .01, 2.4, M.chainlink, {
		rot: {
			x: -.08,
			y: 0,
			z: 0
		},
		col: false,
		tile: M.chainlink.userData.tile,
		uvo: 0
	});
	for (const x of [
		90.4,
		93.5,
		96.6
	]) kit.box(x, 0, 18.2, .07, 1.9, .07, M.galvanized, {
		rot: {
			x: .9 + x % 2 * .2,
			y: 0,
			z: .1
		},
		col: false
	});
	kit.sign(60, 1.6, 17.44, Math.PI, "HALVARD BIOSCIENCES\nRESTRICTED AREA", {
		bg: "#e8e4d8",
		fg: "#8a1712",
		pw: 1.4,
		ph: .6,
		w: 512,
		h: 220,
		size: 54
	});
	kit.sign(160, 1.6, 17.44, Math.PI, "NO TRESPASSING\nPROPERTY OF HALVARD", {
		bg: "#e8e4d8",
		fg: "#1a1a1a",
		pw: 1.4,
		ph: .6,
		w: 512,
		h: 220,
		size: 54
	});
	for (const [x, z] of [
		[8, 6],
		[13, 12],
		[33, 5],
		[41, 13],
		[52, 7],
		[94, 6],
		[104, 12],
		[115, 5],
		[152, 4],
		[166, 11],
		[178, 5],
		[190, 12],
		[196, 4]
	]) T.conifer(x, z, { h: 9 + x % 5 });
	T.picket([40.6, 28.5], [40.6, 39], { gaps: [[4.2, 6.4]] });
	T.picket([40.6, 45.5], [40.6, 57], { gaps: [[4.4, 6.6]] });
	walk(38.6, 33, 41, 34);
	walk(38.6, 50.4, 41, 51.6);
	T.mailbox(40.25, 35.3, 0, P.dark);
	T.mailbox(40.25, 52.4, 0, P.gray);
	T.tree(38.6, 30.4);
	T.tree(38.8, 55.2, { h: 4.8 });
	T.car(38.5, 41, 0, {
		paint: P.blue,
		seed: 3
	});
	T.bin(37.2, 43.4, .1, M.painted.green);
	T.bin(38, 43.5, -.05, M.plasticBlack, true);
	T.privacy([21, 28], [21, 37]);
	T.privacy([21, 47], [21, 56]);
	T.hedge(6, 41, 18, 42.2, 1.1);
	T.tree(12, 44.5, { h: 5 });
	T.tree(3, 40);
	T.conifer(3.5, 58, { h: 10 });
	walk(55, 32.4, 57.4, 33.6);
	T.mailbox(55.45, 35, Math.PI, P.red);
	T.tree(57.2, 29.2);
	T.tree(73.6, 33, { h: 5 });
	T.car(57.5, 39.3, Math.PI / 2, {
		kind: "pickup",
		paint: P.red,
		seed: 5
	});
	T.poleRun([
		[55.6, 27],
		[55.6, 55],
		[55.6, 75]
	], Math.PI / 2, { transformers: [1] });
	T.picket([73, 41.6], [86, 41.6], { gaps: [[7.2, 8.8]] });
	T.picket([91, 41.6], [120, 41.6], { gaps: [[5.2, 6.8], [21.2, 22.8]] });
	walk(80.2, 40.6, 81.8, 41.6);
	walk(96.2, 40.6, 97.8, 41.6);
	walk(112.2, 40.6, 113.8, 41.6);
	for (const [x, m] of [
		[83, P.gray],
		[99.4, P.dark],
		[115.5, P.green]
	]) T.mailbox(x, 41.2, Math.PI / 2, m);
	T.car(88.5, 39.5, Math.PI / 2, {
		paint: P.cream,
		seed: 8
	});
	T.tree(75, 40.2, { h: 4.6 });
	T.tree(104.5, 40, { h: 5.2 });
	T.tree(119.4, 34);
	T.poleRun([
		[74, 41.2],
		[98, 41.2],
		[120.4, 41.2]
	], 0, { transformers: [2] });
	T.car(88, 56.7, -Math.PI / 2 + .06, {
		kind: "wagon",
		paint: P.green,
		seed: 11
	});
	T.bin(90.4, 55, 0, M.plasticBlack);
	T.bin(107, 55.2, .3, P.green, true);
	T.tree(105.8, 61, { h: 4 });
	T.hedge(91, 54.6, 95.4, 55.4, .9);
	T.hedge(97.6, 54.6, 102, 55.4, .9);
	T.privacy([86, 58], [86, 65]);
	T.privacy([104.5, 57.5], [104.5, 65]);
	T.steeple(144, 35, 150, 41, 14, 9, M.roof.black);
	const r = (s) => {
		const x = Math.sin(s * 91.7) * 43758.5;
		return x - Math.floor(x);
	};
	for (let i = 0; i < 26; i++) {
		const gx = 152 + i % 9 * 2.1 + (r(i) - .5) * .3, gz = 55.5 + Math.floor(i / 9) * 2.4 + (r(i + 7) - .5) * .3;
		const tall = r(i + 3) < .25;
		kit.box(gx, 0, gz, tall ? .36 : .62, tall ? 1.4 : .75 + r(i) * .3, .14, M.foundation, {
			rot: (r(i + 11) - .5) * .2,
			kind: "concrete"
		});
		if (tall) kit.box(gx, 1, gz, .7, .12, .14, M.foundation, {
			rot: (r(i + 11) - .5) * .2,
			col: false
		});
	}
	kit.box(161, 0, 53.4, 22, .7, .35, M.facade.brickDark, { kind: "concrete" });
	T.tree(141, 30, {
		h: 6,
		r: .32
	});
	T.tree(176, 54, { h: 5.5 });
	T.conifer(176, 30, { h: 11 });
	T.conifer(140, 58, { h: 9 });
	T.car(140, 47, .08, {
		paint: P.dark,
		seed: 21
	});
	kit.sign(143.2, 1.3, 47, -Math.PI / 2, "ST. BRENDAN'S\nSUNDAY MASS 9 AM\nGOD IS OUR REFUGE", {
		bg: "#2b2420",
		fg: "#e8e0c8",
		pw: 1.8,
		ph: 1.1,
		w: 512,
		h: 320,
		size: 56
	});
	kit.box(143.2, 0, 47, .12, .8, 1.9, M.woodDark, { col: false });
	T.picket([182.5, 28], [182.5, 63], {
		mat: M.trim.white,
		gaps: [[6, 8], [27, 29]]
	});
	T.car(19, 81.7, 0, {
		paint: P.gray,
		seed: 31
	});
	T.car(64, 81.8, Math.PI, {
		kind: "pickup",
		paint: P.blue,
		seed: 32
	});
	T.car(100.5, 85.5, .55, {
		paint: P.white,
		seed: 33,
		doorOpen: 1
	});
	T.car(150, 90.4, Math.PI, {
		kind: "wagon",
		paint: P.yellow,
		seed: 34,
		broken: true
	});
	T.car(171, 81.6, 0, {
		paint: P.red,
		seed: 35,
		flat: true
	});
	T.car(115.8, 84.6, 1.2, {
		paint: P.white,
		police: true,
		seed: 36
	});
	T.car(116.5, 89.6, -1, {
		paint: P.white,
		police: true,
		seed: 37,
		doorOpen: -1
	});
	for (const [x, z, a] of [
		[
			119.2,
			81.4,
			1.57
		],
		[
			119.3,
			87.2,
			1.4
		],
		[
			113,
			91.2,
			.2
		]
	]) {
		const c = Math.cos(a), s = Math.sin(a);
		kit.box(x, .85, z, 2.2, .22, .05, M.hazard, {
			rot: a,
			col: false
		});
		for (const k of [-.9, .9]) kit.box(x + c * k, 0, z - s * k, .06, .85, .5, M.painted.white, {
			rot: a,
			col: false
		});
		T.colLine([x - c * 1.1, z + s * 1.1], [x + c * 1.1, z - s * 1.1], 1, .1, "wood");
	}
	for (const x of [
		8,
		52,
		96,
		160
	]) T.bin(x, 78.2, 0, M.plasticBlack);
	T.hydrant(46.5, 78.6);
	T.hydrant(86, 93.6);
	T.hydrant(140.5, 78.4);
	for (const x of [26.6, 74.4]) {
		kit.box(x, .15, 78.7, 1.6, .06, .45, M.woodDark, { col: false });
		for (const k of [-.7, .7]) kit.box(x + k, .15, 78.7, .06, .4, .42, M.darkSteel, { col: false });
		kit.box(x, .55, 78.9, 1.6, .35, .05, M.woodDark, { col: false });
	}
	T.gasCanopy(142, 100, 160, 112, "QUIK-STOP", P.red);
	T.priceSign(139.6, 96.6, 0, "QUIK-STOP");
	T.car(148.5, 103.8, Math.PI / 2, {
		paint: P.green,
		seed: 41,
		doorOpen: 1
	});
	T.car(163, 118, .3, {
		kind: "pickup",
		paint: P.gray,
		seed: 42
	});
	kit.box(164.4, 0, 112.5, 1.2, 1.9, .8, P.blue, { kind: "metal" });
	for (let i = 0; i < 3; i++) kit.cyl(163.1 + i * .5, 0, 112.5, .18, .9, M.painted.white, {
		seg: 12,
		col: false
	});
	T.bin(165, 106.5, 0, M.plasticBlack);
	kit.marks = kit.marks || {};
	kit.marks.tanker = T.detached(scene, () => T.tanker(147.5, 120.5, 0, { cab: M.painted.red }));
	kit.marks.policeGen = T.generator(100.5, 110.75, 0);
	furnishMarrow(kit);
	T.car(62, 90.6, Math.PI, {
		paint: P.blue,
		seed: 51
	});
	kit.box(52, 0, 94.1, .1, 2.9, .1, M.galvanized, { col: false });
	kit.box(52.35, 2.3, 94.1, .6, .5, .01, P.red, {
		col: false,
		cast: false
	});
	T.picket([46, 123.6], [60, 123.6], { gaps: [[6, 8]] });
	T.picket([82, 123.6], [114, 123.6], { gaps: [[6, 8], [24, 26]] });
	walk(52.2, 122.6, 53.8, 123.6);
	walk(70.8, 122.6, 72.2, 123.6);
	walk(88.2, 122.6, 89.8, 123.6);
	walk(106.2, 122.6, 107.8, 123.6);
	T.car(62, 121.5, Math.PI / 2, {
		kind: "wagon",
		paint: P.red,
		seed: 61
	});
	for (const [x, m] of [
		[55, P.gray],
		[73.5, P.dark],
		[91, P.green],
		[109, P.gray]
	]) T.mailbox(x, 123.25, -Math.PI / 2, m);
	T.tree(47.2, 121.4);
	T.tree(81.5, 121.6, { h: 5 });
	T.tree(99.5, 121, { h: 4.4 });
	T.tree(114.5, 118);
	T.poleRun([
		[45, 123.3],
		[67, 123.3],
		[87, 123.3],
		[111, 123.3]
	], 0, { transformers: [1] });
	T.hedge(78, 112, 79.2, 120, 1.3);
	walk(4, 115, 40, 117);
	walk(20, 97, 22, 135);
	kit.box(21, .12, 116, 2.4, .4, 2.4, M.foundation, { kind: "concrete" });
	kit.box(21, .52, 116, 1.3, .5, 1.3, M.foundation);
	kit.box(21, 1.02, 116, .7, 3.6, .7, M.foundation);
	kit.sign(21, 1.6, 116.37, 0, "IN MEMORY OF\nTHE MEN OF\nMARROW CREEK", {
		bg: "#7a786f",
		fg: "#2a2825",
		pw: .6,
		ph: .5,
		w: 256,
		h: 220,
		size: 34
	});
	for (const [x, z] of [
		[8, 100],
		[32, 99],
		[12, 108],
		[30, 110],
		[6, 124],
		[16, 130],
		[34, 126],
		[38, 134],
		[26, 103]
	]) T.tree(x, z, {
		h: 5 + x % 3,
		r: .28
	});
	for (const [x, z] of [
		[4, 134],
		[10, 96.5],
		[39, 118],
		[3, 110]
	]) T.conifer(x, z, { h: 11 });
	for (const [x, z, a] of [
		[
			16,
			113.8,
			0
		],
		[
			26,
			113.8,
			0
		],
		[
			18.6,
			106,
			Math.PI / 2
		],
		[
			23.4,
			126,
			-Math.PI / 2
		]
	]) {
		const c = Math.cos(a), s = Math.sin(a);
		kit.box(x, .42, z, 1.8, .05, .5, M.woodDark, {
			rot: a,
			col: false
		});
		kit.box(x - s * .22, .6, z - c * .22, 1.8, .4, .05, M.woodDark, {
			rot: a,
			col: false
		});
		for (const k of [-.75, .75]) kit.box(x + c * k, 0, z - s * k, .06, .45, .5, M.darkSteel, {
			rot: a,
			col: false
		});
		T.colLine([x - c * .9, z + s * .9], [x + c * .9, z - s * .9], .45, .25, "wood");
	}
	for (const [x, z, a, o] of [
		[
			126.6,
			98,
			-1.57,
			{ paint: P.gray }
		],
		[
			131.4,
			104,
			-1.62,
			{
				kind: "pickup",
				paint: P.dark
			}
		],
		[
			126.4,
			109,
			-1.5,
			{
				kind: "wagon",
				paint: P.blue,
				doorOpen: -1
			}
		],
		[
			131.6,
			113.5,
			-1.57,
			{
				paint: P.cream,
				broken: true
			}
		],
		[
			126.8,
			119,
			-1.4,
			{
				paint: P.red,
				doorOpen: 1
			}
		],
		[
			131.2,
			124,
			-1.66,
			{
				kind: "pickup",
				paint: P.green
			}
		],
		[
			127.2,
			129.5,
			-1.2,
			{
				paint: P.white,
				flat: true
			}
		],
		[
			131.5,
			133.6,
			-1.57,
			{
				kind: "wagon",
				paint: P.gray,
				broken: true
			}
		]
	]) T.car(x, z, a, {
		seed: Math.floor(z),
		...o
	});
	T.poleRun([
		[137.6, 28],
		[137.6, 52],
		[137.6, 74]
	], Math.PI / 2, { transformers: [0] });
	for (const [x0, x1] of [[1, 123], [135, 199]]) {
		for (const [z, out] of [[137, -1], [139, 1]]) {
			kit.box((x0 + x1) / 2, 0, z + out * .012, x1 - x0, 2.4, .004, M.chainlink, {
				col: false,
				cast: false,
				tile: M.chainlink.userData.tile,
				uvo: 0
			});
			for (let x = x0 + .02; x <= x1; x += 1.07) kit.box(x, 0, z + out * .02, .03, 2.42, .03, M.galvanized, {
				col: false,
				cast: false
			});
		}
		T.razorWire([x0 + 1, 136.35], [x1 - 1, 136.35]);
	}
	kit.sign(118, 1.5, 136.96, Math.PI, "MILITARY QUARANTINE\nNO ENTRY BEYOND THIS POINT\nDEADLY FORCE AUTHORIZED", {
		bg: "#e6e2d2",
		fg: "#8a1510",
		pw: 2.2,
		ph: 1,
		w: 768,
		h: 350,
		size: 60
	});
	kit.sign(140, 1.5, 136.96, Math.PI, "CHECKPOINT 4\nSTOP  -  SHOW HANDS", {
		bg: "#e6e2d2",
		fg: "#1a1a1a",
		pw: 1.8,
		ph: .8,
		w: 640,
		h: 284,
		size: 64
	});
	kit.box(123.6, 0, 139.7, .3, 1.1, .3, M.painted.white, { kind: "metal" });
	kit.box(124.9, 1.6, 139.7, 3.4, .14, .1, M.hazard, {
		rot: {
			x: 0,
			y: 0,
			z: 1.05
		},
		col: false
	});
	T.jersey(127, 142.5, 0);
	T.jersey(131.5, 146.5, 0);
	T.jersey(127, 150.5, 0);
	T.sandbags([120.5, 145], [123.6, 145]);
	T.sandbags([134.6, 145], [137.8, 145]);
	T.sandbags([109.5, 147], [109.5, 152], 4);
	T.sandbags([88, 143.5], [94, 143.5], 4);
	for (const [x, z] of [[112, 146], [158, 141.5]]) kit.box(x, 0, z, 1, .9, .6, M.painted.green, { kind: "metal" });
	{
		const a = T.lightTower(112.5, 141.6, 0, Math.PI / 2 + .25);
		lights.add("mast", a.pos, { dir: a.dir });
		const b = T.lightTower(146.5, 141.6, 0, Math.PI / 2 - .3);
		lights.add("mast", b.pos, { dir: b.dir });
	}
	T.treeLine(-26, -26, -3, 186, 5);
	T.treeLine(203, -26, 226, 186, 5);
	T.treeLine(-3, -26, 203, -3, 5);
	T.treeLine(-3, 163, 203, 186, 5);
	return new THREE.Group();
}
// src/maps/marrow/index.js
var zones = [], blocks = [], doors = [], windows = [], innerWalls = [], ground = [];
var Z = (key, name, x0, z0, x1, z1, o = {}) => zones.push({
	key,
	name,
	x0,
	z0,
	x1,
	z1,
	h: 40,
	sky: true,
	floor: "lawn",
	wall: "corridor",
	...o
});
var G = (x0, z0, x1, z1, mat) => ground.push([
	x0,
	z0,
	x1,
	z1,
	mat
]);
/**
* A building (x1/z1 exclusive). Without rooms it is a solid block with a facade. With rooms it is
* an enterable shell: 1 m outer walls around a roofed interior zone.
*   door: side of the front door (n/s/e/w), 2 cells, centred unless doorAt is given
*   back: side of a second exit     split: 'x' | 'z' adds a partition with a doorway
*   win:  [[side, coord], ...] 2-cell window openings
*/
function building(x0, z0, x1, z1, o) {
	blocks.push({
		x0,
		z0,
		x1,
		z1,
		h: o.h,
		wall: o.wall,
		roof: o.roof || "roofTar",
		style: o.style
	});
	if (!o.rooms) return;
	zones.push({
		key: o.key,
		name: o.name,
		x0: x0 + 1,
		z0: z0 + 1,
		x1: x1 - 1,
		z1: z1 - 1,
		h: o.ih ?? 2.7,
		floor: o.floor || "wood",
		wall: o.paint || "office"
	});
	const cx = Math.floor((x0 + x1) / 2) - 1, cz = Math.floor((z0 + z1) / 2) - 1;
	const opening = (list, side, a) => {
		if (side === "n") list.push([
			a,
			z0,
			a + 1,
			z0
		]);
		if (side === "s") list.push([
			a,
			z1 - 1,
			a + 1,
			z1 - 1
		]);
		if (side === "w") list.push([
			x0,
			a,
			x0,
			a + 1
		]);
		if (side === "e") list.push([
			x1 - 1,
			a,
			x1 - 1,
			a + 1
		]);
	};
	const along = (side) => side === "n" || side === "s" ? cx : cz;
	opening(doors, o.door, o.doorAt ?? along(o.door));
	if (o.back) opening(doors, o.back, o.backAt ?? along(o.back) + 2);
	if (o.split === "x") {
		const px = cx + 1 + (o.splitOff || 0);
		innerWalls.push([
			px,
			z0 + 1,
			px,
			z1 - 2
		]);
		const dz = o.door === "n" ? z0 + 2 : z1 - 4;
		doors.push([
			px,
			dz,
			px,
			dz + 1
		]);
	} else if (o.split === "z") {
		const pz = cz + 1 + (o.splitOff || 0);
		innerWalls.push([
			x0 + 1,
			pz,
			x1 - 2,
			pz
		]);
		const dx = o.door === "w" ? x0 + 2 : x1 - 4;
		doors.push([
			dx,
			pz,
			dx + 1,
			pz
		]);
	}
	for (const [side, a] of o.win || []) opening(windows, side, a);
}
Z("outskirts", "MARROW CREEK", 1, 1, 199, 159);
Z("perimeter", "HALVARD PERIMETER", 1, 1, 199, 26);
Z("elm", "ELM STREET", 1, 26, 70, 64);
Z("birch", "BIRCH LANE", 70, 26, 121, 64);
Z("route9", "ROUTE 9", 121, 26, 137, 137);
Z("church", "ST. BRENDAN'S", 137, 26, 199, 64);
Z("main", "MAIN STREET", 1, 64, 121, 95);
Z("main_e", "MAIN STREET", 137, 64, 199, 95);
Z("park", "MEMORIAL PARK", 1, 95, 42, 137);
Z("cedar", "CEDAR COURT", 42, 95, 121, 137);
Z("gas", "GAS STATION", 137, 95, 199, 137);
Z("checkpoint", "QUARANTINE CHECKPOINT", 1, 137, 199, 159);
zones.push({
	key: "culvert",
	name: "STORM CULVERT",
	x0: 20,
	z0: 3,
	x1: 25,
	z1: 19,
	h: 2.4,
	floor: "floorConcreteWet",
	wall: "pump"
});
building(19, 2, 26, 19, {
	h: 3,
	wall: "concrete",
	roof: "lawn"
});
building(138, 8, 146, 14, {
	h: 3,
	wall: "cabin",
	style: {
		kind: "cabin",
		front: "s",
		sign: "SECURITY"
	}
});
building(60, 4, 84, 12, {
	h: 8,
	wall: "brickDark",
	style: {
		kind: "shop",
		front: "s",
		storefront: false,
		sign: "HALVARD BIOSCIENCES   ANNEX C",
		signOnWall: true,
		signBg: "#1c2a33",
		signFg: "#d8e2e6",
		upper: 7
	}
});
var house = (x0, z0, x1, z1, wall, h, style, o = {}) => building(x0, z0, x1, z1, {
	h,
	wall,
	style: {
		kind: "house",
		...style
	},
	...o
});
house(24, 29, 36, 38, "sidingWhite", 5.4, {
	front: "e",
	shutters: "black",
	porch: "entry",
	chimney: "end",
	roofColor: "black"
});
house(24, 46, 36, 56, "sidingBlue", 5.6, {
	front: "e",
	roof: "hip",
	porch: "full",
	chimney: "ridge"
}, {
	rooms: true,
	key: "h_elm2",
	name: "14 ELM STREET",
	paint: "home",
	door: "e",
	back: "w",
	split: "z",
	win: [
		["e", 47],
		["e", 53],
		["n", 29],
		["s", 31],
		["w", 48]
	]
});
house(6, 30, 18, 39, "brickDark", 5.2, {
	front: "n",
	roof: "hip",
	chimney: "ridge",
	roofColor: "brown",
	shutters: "white",
	trim: "cream"
});
house(6, 46, 18, 55, "sidingGreen", 3.4, {
	front: "n",
	ridge: "z",
	porch: "full",
	roofColor: "black",
	trim: "cream"
});
building(2, 30, 5, 34, {
	h: 2.4,
	wall: "sidingGray",
	style: {
		kind: "house",
		front: "s",
		roofColor: "gray",
		pitch: .4
	}
});
house(60, 28, 71, 38, "sidingRed", 3.4, {
	front: "w",
	ridge: "x",
	porch: "full",
	trim: "cream",
	chimney: "end"
}, {
	rooms: true,
	key: "h_elm1",
	name: "9 ELM STREET",
	paint: "homeBlue",
	door: "w",
	back: "e",
	split: "x",
	win: [
		["w", 29],
		["w", 35],
		["n", 62],
		["s", 66],
		["e", 30]
	]
});
house(76, 29, 86, 38, "sidingYellow", 3.2, {
	front: "s",
	roof: "hip",
	porch: "entry",
	shutters: "green",
	roofColor: "brown"
});
house(92, 29, 102, 38, "sidingWhite", 5.4, {
	front: "s",
	shutters: "black",
	porch: "entry",
	chimney: "end",
	roofColor: "black"
});
house(108, 29, 118, 38, "sidingGreen", 3.4, {
	front: "s",
	ridge: "z",
	porch: "full",
	trim: "cream"
});
house(74, 57, 85, 65, "sidingSlate", 3.4, {
	front: "n",
	pitch: .78,
	porch: "entry",
	roofColor: "black",
	chimney: "ridge"
}, {
	rooms: true,
	key: "h_birch",
	name: "31 BIRCH LANE",
	paint: "homeGreen",
	door: "n",
	win: [
		["n", 75],
		["n", 82],
		["s", 77],
		["e", 60],
		["w", 60]
	]
});
house(91, 57, 102, 65, "sidingRed", 3.2, {
	front: "n",
	roof: "hip",
	shutters: "white",
	chimney: "ridge"
});
house(108, 57, 118, 65, "sidingGray", 5.2, {
	front: "n",
	shutters: "black",
	porch: "entry",
	roofColor: "brown",
	chimney: "end"
});
building(150, 36, 172, 52, {
	h: 6.4,
	wall: "brickDark",
	style: {
		kind: "church",
		front: "w"
	},
	rooms: true,
	key: "church_in",
	name: "ST. BRENDAN'S",
	door: "w",
	ih: 5.6,
	floor: "floorTile",
	paint: "church",
	win: [
		["n", 154],
		["n", 160],
		["n", 166],
		["s", 154],
		["s", 160],
		["s", 166]
	]
});
building(144, 35, 150, 41, {
	h: 14,
	wall: "brickDark",
	roof: "roofTar"
});
house(172, 38, 180, 46, "brickDark", 4.6, {
	front: "w",
	roof: "hip",
	chimney: "ridge",
	trim: "cream",
	roofColor: "black"
});
house(186, 30, 196, 40, "sidingGreen", 5.2, {
	front: "w",
	porch: "entry",
	shutters: "black"
});
house(186, 50, 196, 60, "sidingCream", 3.4, {
	front: "w",
	ridge: "x",
	porch: "full",
	roofColor: "red"
});
var shop = (x0, z0, x1, z1, wall, h, style, o = {}) => building(x0, z0, x1, z1, {
	h,
	wall,
	style: {
		kind: "shop",
		...style
	},
	...o
});
shop(4, 66, 26, 77, "block", 6, {
	front: "s",
	sign: "DALE'S AUTO REPAIR",
	signBg: "#c9c2a8",
	signFg: "#7a1712",
	bays: [5, 9],
	doorAt: 15,
	band: "red"
});
shop(28, 66, 41, 77, "brickPainted", 5.2, {
	front: "s",
	sign: "CORNER MARKET",
	signBg: "#1f3a2a",
	signFg: "#e2dcc4",
	awning: "green",
	kick: "green"
}, {
	rooms: true,
	key: "corner",
	name: "CORNER MARKET",
	paint: "shop",
	door: "s",
	back: "n",
	win: [
		["s", 29],
		["s", 31],
		["s", 35],
		["s", 37],
		["e", 70]
	]
});
shop(56, 66, 72, 77, "brick", 7.4, {
	front: "s",
	sign: "HOLLIS HARDWARE",
	signBg: "#e0d8bd",
	signFg: "#5a1a14",
	awning: "red",
	ghost: {
		side: "w",
		text: "HOLLIS\nHARDWARE & FEED"
	}
});
shop(74, 66, 88, 77, "sidingWhite", 5, {
	front: "s",
	sign: "RAY'S DINER",
	signBg: "#8c1c17",
	signFg: "#f0e6cf",
	kick: "red",
	band: "red"
}, {
	rooms: true,
	key: "diner",
	name: "RAY'S DINER",
	paint: "diner",
	door: "s",
	back: "n",
	split: "z",
	splitOff: -2,
	win: [
		["s", 76],
		["s", 78],
		["s", 82],
		["s", 84],
		["e", 72]
	]
});
shop(90, 66, 106, 77, "brickPainted", 6.6, {
	front: "s",
	sign: "MARROW PHARMACY",
	signBg: "#eae6da",
	signFg: "#1d4f3a",
	awning: "blue"
}, {
	rooms: true,
	key: "pharmacy",
	name: "PHARMACY",
	paint: "clinic",
	door: "s",
	split: "z",
	splitOff: -1,
	win: [
		["s", 92],
		["s", 94],
		["s", 100],
		["s", 102]
	]
});
shop(108, 66, 120, 77, "brickDark", 8.2, {
	front: "s",
	storefront: false,
	sign: "GRANGE HALL  No. 48",
	signOnWall: true,
	signBg: "#4a3a2a",
	signFg: "#d8cfb2",
	upper: 3
});
shop(138, 66, 154, 77, "brick", 9, {
	front: "s",
	storefront: false,
	sign: "MARROW SAVINGS & LOAN",
	signOnWall: true,
	signBg: "#c9c3ae",
	signFg: "#23201b",
	upper: 4
});
shop(158, 66, 178, 77, "sidingBlue", 6.2, {
	front: "s",
	sign: "NORTHWOOD BAIT & TACKLE",
	signBg: "#d9cfa8",
	signFg: "#1d3456",
	awning: "tan"
});
shop(182, 66, 196, 77, "block", 4.8, {
	front: "s",
	sign: "SPIN CITY LAUNDROMAT",
	signBg: "#2a5d8a",
	signFg: "#f2f0e6"
});
shop(44, 96, 60, 107, "brick", 6.6, {
	front: "n",
	storefront: false,
	sign: "POST OFFICE   MARROW CREEK",
	signOnWall: true,
	signBg: "#20324a",
	signFg: "#e6e2d4",
	upper: 4
});
shop(64, 96, 80, 105, "sidingGreen", 5, {
	front: "n",
	sign: "KESSLER INSURANCE",
	signBg: "#e8e4d8",
	signFg: "#24402c",
	awning: "black"
});
shop(86, 96, 118, 110, "brickPainted", 7, {
	front: "n",
	storefront: false,
	sign: "MARROW CREEK POLICE DEPT.",
	signOnWall: true,
	signBg: "#14213a",
	signFg: "#e9e6da",
	upper: 8
}, {
	rooms: true,
	key: "police",
	name: "MARROW CREEK POLICE",
	paint: "station",
	door: "n",
	back: "s",
	split: "x",
	splitOff: -4,
	floor: "floorTile",
	ih: 3,
	win: [
		["n", 90],
		["n", 108],
		["n", 113],
		["e", 101]
	]
});
innerWalls.push([
	111,
	103,
	116,
	103
], [
	111,
	104,
	111,
	108
]);
doors.push([
	111,
	105,
	111,
	106
]);
zones.push({
	key: "armory",
	name: "ARMORY",
	x0: 112,
	z0: 104,
	x1: 117,
	z1: 109,
	h: 3,
	floor: "floorTile",
	wall: "station"
});
shop(166, 98, 184, 110, "block", 4.6, {
	front: "w",
	sign: "QUIK-STOP",
	signBg: "#b5231b",
	signFg: "#f6f2e6",
	band: "red",
	kick: "red"
}, {
	rooms: true,
	key: "gas_in",
	name: "QUIK-STOP",
	door: "w",
	floor: "floorTile",
	paint: "shop",
	ih: 3,
	win: [
		["w", 99],
		["w", 101],
		["w", 105],
		["w", 107],
		["n", 170],
		["n", 178]
	]
});
shop(186, 112, 196, 120, "block", 3.6, {
	front: "w",
	sign: "CAR WASH",
	signBg: "#1d4f86",
	signFg: "#f2f0e6",
	bays: [4]
});
house(48, 112, 58, 120, "sidingWhite", 3.2, {
	front: "s",
	roof: "hip",
	porch: "entry",
	shutters: "blue"
});
house(66, 112, 77, 120, "sidingTan", 5.2, {
	front: "s",
	porch: "full",
	roofColor: "black",
	chimney: "end"
}, {
	rooms: true,
	key: "h_cedar",
	name: "6 CEDAR COURT",
	paint: "homeRose",
	door: "s",
	win: [
		["s", 67],
		["s", 74],
		["n", 69],
		["e", 115],
		["w", 115]
	]
});
house(84, 112, 94, 120, "sidingCream", 5.4, {
	front: "s",
	shutters: "red",
	porch: "entry"
});
house(102, 112, 112, 120, "brick", 3.2, {
	front: "s",
	roof: "hip",
	roofColor: "brown",
	chimney: "ridge"
});
building(1, 137, 123, 139, {
	h: 2.4,
	wall: "hesco",
	roof: "hescoTop"
});
building(135, 137, 199, 139, {
	h: 2.4,
	wall: "hesco",
	roof: "hescoTop"
});
building(117, 140, 120, 143, {
	h: 2.4,
	wall: "hesco",
	roof: "hescoTop",
	style: {
		kind: "watchtower",
		front: "n"
	}
});
building(138, 140, 141, 143, {
	h: 2.4,
	wall: "hesco",
	roof: "hescoTop",
	style: {
		kind: "watchtower",
		front: "n"
	}
});
building(96, 146, 108, 153, {
	h: 2.8,
	wall: "cabin",
	style: {
		kind: "cabin",
		front: "n",
		sign: "FORWARD COMMAND"
	}
});
building(146, 145, 156, 152, {
	h: 2,
	wall: "canvasWhite",
	style: {
		kind: "tent",
		front: "w",
		cross: true
	}
});
building(60, 146, 70, 152, {
	h: 1.8,
	wall: "canvasOlive",
	style: {
		kind: "tent",
		front: "n"
	}
});
building(76, 146, 86, 152, {
	h: 1.8,
	wall: "canvasOlive",
	style: {
		kind: "tent",
		front: "n"
	}
});
G(1, 19, 199, 26, "asphaltDry");
G(124, 1, 134, 19, "asphaltDry");
G(44, 26, 52, 80, "asphalt");
G(52, 45, 124, 51, "asphalt");
G(1, 80, 199, 92, "asphalt");
G(124, 26, 134, 160, "asphalt");
G(137, 95, 186, 128, "asphaltDry");
G(44, 127, 124, 133, "asphalt");
G(1, 139, 199, 159, "asphaltDry");
G(36, 39, 41, 43, "asphaltDry");
G(55, 38, 60, 42, "asphaltDry");
G(86, 38, 91, 42, "asphaltDry");
G(86, 54, 90, 58, "asphaltDry");
G(59, 120, 65, 124, "asphaltDry");
var marrow_default = {
	id: "marrow",
	name: "MARROW CREEK",
	subtitle: "QUARANTINE LINE — 03:40",
	W: 200,
	D: 160,
	chunk: 24,
	outdoor: true,
	zones,
	doors,
	windows,
	innerWalls,
	blocks,
	ground,
	borderH: 3.4,
	borderWall: "hedge",
	borderTop: "needles",
	atmosphere: {
		sky: { cover: .52 },
		moonColor: 9613030,
		moonIntensity: .6,
		moonVol: .22,
		fog: {
			density: .014,
			color: [
				.0019,
				.0017,
				.0017
			]
		},
		exposure: {
			key: .06,
			maxE: 2
		}
	},
	spawns: [
		[4.5, 8.5],
		[40.5, 8.5],
		[100.5, 14.5],
		[160.5, 6.5],
		[195.5, 12.5],
		[2.5, 44.5],
		[23.5, 61.5],
		[86.5, 28.5],
		[103.5, 27.5],
		[119.5, 58.5],
		[196.5, 45.5],
		[182.5, 61.5],
		[2.5, 86.5],
		[196.5, 86.5],
		[64.5, 64.5],
		[180.5, 64.5],
		[8.5, 100.5],
		[30.5, 130.5],
		[62.5, 110.5],
		[120.5, 100.5],
		[192.5, 100.5],
		[196.5, 130.5],
		[44.5, 135.5],
		[114.5, 135.5]
	],
	playerStart: [
		22.5,
		0,
		5.5
	],
	waveTypes: [[
		"riot",
		3,
		.07,
		.012,
		.08,
		"RIOT UNITS — FLANK THE SHIELDS"
	]],
	survivalStart: {
		pos: [
			129.5,
			0,
			80.5
		],
		yaw: Math.PI / 2
	},
	menuStage: {
		at: [125.5, 80.5],
		yaw: Math.PI / 2,
		type: "walker",
		maxE: .85
	},
	corpses: [
		[
			47.5,
			40.5,
			"walker"
		],
		[
			60.5,
			85.5,
			"walker"
		],
		[
			96.5,
			89.5,
			"walker"
		],
		[
			128.5,
			70.5,
			"walker"
		],
		[
			150.5,
			104.5,
			"walker"
		],
		[
			126.5,
			126.5,
			"walker"
		],
		[
			31.5,
			54.5,
			"walker"
		]
	],
	dress: dressMarrow
};
export { marrow_default as default };
