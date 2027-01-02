import { f as RoofKit, t as WardKit } from "./wardprops-D_zymAu-.js";
import * as THREE from "three";
import { t as InteriorKit } from "./interiors-Cobqtz0G.js";
// src/maps/staldric/interior.js
var PI$1 = Math.PI, E = PI$1 / 2, W = -PI$1 / 2;
var V$1 = (x, y, z) => new THREE.Vector3(x, y, z);
var POWER = {
	wardB: [.92, .05],
	tunnel: [.42, .25],
	morgue: [.62, .14],
	records: [.5, .12],
	er: [.22, .14],
	gallery: [.4, .1],
	atrium: [.3, .1],
	wardCorr: [.28, .14],
	admin: [.4, .1],
	erWait: [.34, .14],
	lobbyN: [.34, .08],
	or: [.45, .1],
	corrG: [.24, .1],
	bay: [.2, .2],
	plant: [.2, .12],
	wardA: [.2, .12]
};
var hash = (x, z, f) => {
	const h = Math.sin(x * 12.9898 + z * 78.233 + f * 37.719) * 43758.5453;
	return h - Math.floor(h);
};
function dressInterior(K, lights, { ZONES, DOORS, WINDOWS, FY, H }) {
	const kit = K.kit, M = K.M, L = kit.level, [F0, F1, F2] = FY, I = new InteriorKit(kit);
	const ceil = (f) => FY[f] + H, air = (x, z, f) => L.cell(Math.floor(x), Math.floor(z), f) === 1;
	for (const zn of ZONES) {
		if (zn.sky) continue;
		const top = FY[zn.f] + zn.h;
		if (zn.ramp) {
			const { a, b, axis } = zn.ramp, d = Math.sign(b - a);
			for (const [u, y] of [[a + d * .8, 2.5], [b - d * .8, 4.65 + 2.45]]) axis === "x" ? K.batten(lights, u, FY[zn.f] + y, zn.z0, 0) : K.batten(lights, zn.x1, FY[zn.f] + y, u, W);
			continue;
		}
		const tall = zn.h > H + 1.5, step = zn.ceil ? 3 : 4, [dead, flick] = POWER[zn.key] || [.05, .08];
		for (let x = zn.x0 + step / 2; x < zn.x1 - .4; x += step) for (let z = zn.z0 + step / 2; z < zn.z1 - .4; z += step) {
			if (!air(x, z, zn.f)) continue;
			const u = hash(x, z, zn.f), off = u < dead, flicker = !off && u < dead + flick ? 1 : 0;
			if (zn.ceil) K.troffer(lights, x, top, z, 0, {
				flicker,
				off
			});
			else if (tall) K.pendant(lights, x, top, z, {
				flicker,
				off
			});
			else K.cageLamp(lights, x, top, z, {
				flicker,
				off
			});
		}
		if (zn.ceil) for (let x = zn.x0 + 4.5; x < zn.x1 - 1; x += 9) {
			const z = zn.z0 + 2.9;
			if (air(x + .6, z, zn.f)) K.vent(x + .6, top, z);
		}
	}
	for (const zn of ZONES) if (zn.ramp) K.stairDress(zn);
	const NAMES = {
		"1,21,0": "STAIR B",
		"10,26,0": "PLANT ROOM",
		"40,26,0": "MORTUARY",
		"8,40,1": "WAITING",
		"16,40,1": "TRAUMA",
		"6,26,1": "ER WAITING",
		"24,26,1": "EMERGENCY",
		"40,26,1": "LOBBY",
		"20,21,1": "ADMITTING",
		"1,21,2": "STAIR B",
		"20,21,2": "WARD A",
		"30,21,2": "WARD A",
		"45,21,2": "WARD B",
		"52,21,2": "WARD B",
		"6,26,2": "RECORDS",
		"24,26,2": "THEATRES",
		"43,26,2": "GALLERY",
		"53,26,2": "MAIN STAIR"
	};
	for (const d of DOORS) {
		if (d[4] === 3) continue;
		const key = `${d[0]},${d[1]},${d[4]}`, steel = d[4] === 0 && d[0] !== 40 || d[1] === 21 && d[0] === 1 || d[0] === 13 && d[1] === 16;
		const colour = {
			0: null,
			1: M.painted.blue,
			2: null
		}[d[4]];
		K.door(d, FY[d[4]], {
			kind: steel ? "steel" : "ward",
			mat: steel ? void 0 : d[4] === 2 && d[0] > 40 && d[1] === 21 ? M.laminateDark : colour || void 0,
			name: NAMES[key],
			nameSide: d[1] === 21 ? 1 : d[1] === 26 ? -1 : d[1] === 40 ? 1 : 0,
			into: d[1] === 21 ? -1 : 1,
			lean: key === "45,21,2" ? 1 : void 0
		});
	}
	for (const w of WINDOWS) K.windowPane(w[0], w[1], w[2], w[3], FY[w[4]]);
	for (const [z, x0, x1, n, f] of [
		[
			22,
			1.05,
			56.9,
			1,
			1
		],
		[
			26,
			1.05,
			56.9,
			-1,
			1
		],
		[
			22,
			1.05,
			56.9,
			1,
			2
		],
		[
			26,
			1.05,
			56.9,
			-1,
			2
		]
	]) K.railRun(z, x0, x1, FY[f], n, DOORS, f);
	K.ambulance(4.4, F1, 46.3, PI$1, lights);
	for (const [x, w] of [[5.2, 5.4], [14.6, 5.4]]) K.shutter(x, F1, 52, PI$1, w, 3.5, { dent: x > 10 });
	{
		const f = K.F(17.5, F1 + 3, 41, 0);
		f.rbox(0, 0, .08, 2.5, .62, .16, .02, M.steel);
		K.art(f, "lightbox", 0, 0, .163, 2.36, { h: .52 });
		lights.add("emergency", V$1(17.5, F1 + 2.6, 41.5), {
			dir: V$1(0, -.8, .7),
			intensity: 16,
			range: 7
		});
	}
	K.hangSign(9.5, F1 + 2.95, 42.4, 0, "WALK-IN PATIENTS", ceil(1) + 1, { w: 1.8 });
	K.gurney(7.9, F1, 43.2, .5, { sheet: true });
	K.gurney(14, F1, 47, 1.9, { tipped: true });
	K.wheelchair(18.9, F1, 42.6, .3);
	K.wheelchair(13.2, F1, 42.5, 2.2, { tipped: true });
	K.cylinders(20, F1, 45, W, 6, { gone: [1, 4] });
	K.wasteBin(19.5, F1, 47.3, W);
	K.wasteBin(19.4, F1, 51.2, W, { open: true });
	K.sandbags([11.4, 44], [13.6, 44], F1, 5);
	K.sandbags([9, 50.9], [12.2, 50.9], F1, 4);
	K.flare(8.9, F1, 47, .7, lights);
	K.vitals(9.2, F1, 43, .3, { art: null });
	K.ivPole(7.2, F1, 42.4);
	K.firePoint(12, F1, 41, 0);
	K.phone(14.6, F1, 41, 0, { off: true });
	K.poster(1, F1 + 1.6, 43, E, "masks", .6);
	K.litter(7, 42, 19, 51, 1, F1, 34, 3);
	K.hangSign(9.5, F1 + 2.6, 38.4, PI$1, "WAIT HERE TO BE CALLED", ceil(1), { w: 2 });
	K.waitingSeats(1.42, F1, 30.6, E, 5);
	K.waitingSeats(9.6, F1, 31.3, 0, 4);
	K.waitingSeats(9.6, F1, 30.6, PI$1, 4, { missing: [2] });
	K.vending(11.9, F1, 27.45, 0, {
		lit: true,
		lights
	});
	K.vending(10.9, F1, 27.45, 0, {
		broken: true,
		body: M.painted.red
	});
	K.nurseStation(11.5, F1, 36.7, W, 2.9, { label: "TRIAGE" });
	K.tv(1, F1 + 2.25, 34.3, E, lights);
	K.waterCooler(1.35, F1, 33, E);
	K.planter(1.6, F1, 27.7, .7, .7, {
		trees: [[
			0,
			0,
			.42
		]],
		h: .46
	});
	{
		const y = F1;
		K.table(2.7, y, 38.6, 0, .9, .6, {
			h: .45,
			top: M.plasticYellow
		});
		const f = K.F(2.7, y, 38.6);
		for (let i = 0; i < 9; i++) f.rbox(-.3 + i % 5 * .14, .49 + (i > 6 ? .06 : 0), -.12 + i * 7 % 4 * .08, .055, .055, .055, .006, [
			M.plasticRed,
			M.plasticBlue,
			M.painted.green
		][i % 3], {
			ry: i,
			cast: false
		});
		for (const [x, z, m] of [[
			2,
			38.5,
			M.plasticRed
		], [
			3.4,
			38.8,
			M.plasticBlue
		]]) {
			const q = K.F(x, y, z, x);
			q.rbox(0, .26, 0, .28, .04, .28, .012, m);
			q.rbox(0, .4, -.13, .28, .26, .03, .012, m);
			for (const a of [-1, 1]) for (const b of [-1, 1]) q.cyl(a * .11, .12, b * .11, .012, .24, M.steel, { seg: 6 });
		}
		const t = K.F(1.45, y, 37.5, 1.2);
		t.rbox(0, .14, 0, .16, .2, .12, .05, M.burlap);
		t.rbox(0, .3, .01, .13, .13, .12, .05, M.burlap);
		for (const s of [-1, 1]) {
			t.rbox(s * .055, .365, 0, .045, .045, .03, .014, M.burlap);
			t.rbox(s * .1, .16, .03, .05, .13, .05, .02, M.burlap, { rz: s * .6 });
			t.rbox(s * .05, .05, .1, .06, .06, .15, .025, M.burlap);
		}
	}
	K.poster(1, F1 + 1.6, 28.6, E, "visiting", .6);
	K.poster(4.2, F1 + 1.6, 27, 0, "booster", .55);
	K.board(3.6, F1 + 1.6, 40, PI$1, "cork", 1.5);
	K.poster(13, F1 + 1.6, 30.2, W, "hygiene", .5);
	K.exitSign(9.5, F1 + 2.9, 40, PI$1, { wall: true });
	K.twinFlood(7, F1 + 2.92, 27, 0, lights);
	K.gel(5.5, F1, 27, 0);
	K.clock(13, F1 + 2.35, 34.7, W);
	K.chair(4.6, F1, 34.6, 2, { tipped: true });
	K.wheelchair(5.4, F1, 28.6, .4);
	K.litter(2, 28, 11, 39, 1, F1, 30, 5);
	K.nurseStation(24, F1, 31, 0, 4.2);
	for (const [i, x] of [
		21.4,
		25.2,
		29
	].entries()) {
		K.bed(x, F1, 38.35, PI$1, {
			sheet: [
				"messy",
				"stripped",
				"messy"
			][i],
			rails: "down",
			blood: i !== 1,
			seed: 40 + i
		});
		K.headwall(x, F1, 40, PI$1, i + 1, {
			lit: i === 0,
			monitor: [
				"vitals",
				"",
				"vitals"
			][i]
		});
		K.locker(x - .95, F1, 39.65, PI$1, { open: i === 1 });
		K.vitals(x + .95, F1, 38.9, PI$1 + .4, { art: i === 1 ? null : "vitals" });
	}
	for (const [x, o] of [
		[19.6, .15],
		[23.3, .55],
		[27.1, .1],
		[30.9, .7]
	]) K.curtain([x, 35.5], [x, 39.9], F1, ceil(1), {
		open: o,
		mat: M.curtain.green
	});
	K.gurney(17.9, F1, 30.8, E, { sheet: true });
	K.orLamp(17.9, ceil(1), 30.8, .4);
	lights.add("cold", V$1(17.9, ceil(1) - 1.1, 30.8), { intensity: 55 });
	K.instruments(18.4, F1, 31.9, .1, {
		mess: true,
		blood: true
	});
	K.vitals(16.4, F1, 30.2, .9);
	K.kickBucket(17.2, F1, 31.9);
	K.ivPole(19.3, F1, 30.2);
	K.stool(16.9, F1, 32.3, {
		tipped: true,
		yaw: 1
	});
	K.anaesthesia(15.6, F1, 28.6, .6);
	K.board(14, F1 + 1.65, 30.4, E, "erBoard", 1.9, { tray: true });
	K.xrayBox(18.4, F1, 27, 0, lights);
	K.firePoint(22.6, F1, 27, 0);
	K.copier(28, F1, 27.45, 0);
	K.basin(30.4, F1, 27, 0);
	K.sharps(29.2, F1, 27, 0);
	K.crashCart(33.2, F1, 28.4, W, { open: 2 });
	K.rack(34, F1, 30.4, W, 1.5);
	K.medCabinet(34, F1, 35.6, W, { open: true });
	K.rack(34, F1, 37.2, W, 1.5);
	K.wasteBin(32, F1, 39.5, PI$1, { open: true });
	K.linenCart(27.4, F1, 34.4, .6, { tipped: true });
	K.chair(20.2, F1, 34.9, 2.4);
	K.exitSign(17.5, F1 + 2.9, 40, PI$1, { wall: true });
	K.twinFlood(33, F1 + 2.9, 27, 0, lights, { aim: -1 });
	K.hangingTile(27.3, ceil(1), 33.3, .4);
	K.missingTile(21.3, ceil(1), 34.3);
	K.scrawl(14, F1 + 1.75, 35, E, "handSmear", .36);
	K.litter(15, 28, 33, 39, 1, F1, 60, 7);
	K.floorLine([
		[15, 24],
		[33, 24],
		[41, 24],
		[41, 30]
	], F1, "blue");
	K.hangSign(38.6, F1 + 2.55, 24, E, "LOBBY  ·  WARDS  ·  OR 2F", ceil(1), { w: 2 });
	K.hangSign(22.8, F1 + 2.55, 24, E, "EMERGENCY  ·  ADMITTING", ceil(1), { w: 2 });
	for (const [i, x] of [
		31.2,
		33.4,
		35.6,
		37.8,
		46.6,
		48.8
	].entries()) K.bagged(x, F1, 22.62, E + Math.sin(i * 4) * .06, i % 3 !== 1);
	K.gurney(27, F1, 22.75, E, { bag: true });
	K.gurney(51.6, F1, 25.2, E + .12, { sheet: true });
	K.wheelchair(16.4, F1, 25.2, 2.7);
	K.ivPole(28.5, F1, 22.6);
	K.chair(9.4, F1, 22.6, .1);
	K.chair(10.1, F1, 22.6, -.1);
	K.board(28.6, F1 + 1.62, 22, 0, "missing", 2.2);
	K.board(12.2, F1 + 1.62, 22, 0, "cork", 1.4);
	K.poster(17.4, F1 + 1.6, 22, 0, "booster", .55);
	K.poster(36.6, F1 + 1.6, 26, PI$1, "visiting", .6);
	K.poster(30.6, F1 + 1.6, 26, PI$1, "masks", .6);
	K.poster(52.4, F1 + 1.6, 22, 0, "firePlan", .6);
	K.firePoint(23.4, F1, 22, 0);
	K.firePoint(47.5, F1, 26, PI$1, { gone: true });
	K.phone(44.8, F1, 26, PI$1, { off: true });
	K.gel(26.9, F1, 26, PI$1);
	K.gel(8.8, F1, 26, PI$1);
	K.clock(33, F1 + 2.4, 26, PI$1);
	K.scrawl(1, F1 + 1.75, 24, E, "quiet", 2);
	K.redLamp(57, F1 + 2.35, 24, W, lights);
	K.exitSign(4.6, F1 + 2.75, 24, E, { ceil: ceil(1) });
	K.linenCart(55.2, F1, 22.8, .2);
	K.hangingTile(43.3, ceil(1), 24.3, .9);
	K.missingTile(19.3, ceil(1), 23.3);
	K.litter(3, 22.5, 56, 25.6, 1, F1, 70, 9);
	for (const x of [
		17.5,
		22.5,
		27.5
	]) K.controlDesk(x, F1, 15.4, 0, 1.6, { deadOne: x === 22.5 ? 1 : -1 });
	K.nurseStation(25.4, F1, 18.4, 0, 5, {
		label: "ADMITTING",
		seed: 6
	});
	K.fileShelf(31.8, F1, 19.3, 0, 2.4, {
		seed: 5,
		spill: 8
	});
	for (const [x, o] of [
		[19.6, 0],
		[20.1, 1],
		[20.6, 0],
		[24.8, 0],
		[25.3, 0],
		[29.6, 1]
	]) I.fileCabinet(x, 13.32, 0, !!o);
	K.copier(33.45, F1, 17.2, W);
	K.waterCooler(14.35, F1, 19.9, E);
	for (const [i, x] of [
		24.4,
		25.2,
		26,
		28.2
	].entries()) K.chair(x, F1, 20.6, PI$1, { tipped: i === 3 });
	K.board(14, F1 + 1.6, 14.6, E, "cork", 1.4);
	K.clock(23.5, F1 + 2.35, 13, 0);
	K.poster(16, F1 + 1.65, 13, 0, "booster", .55);
	K.poster(29, F1 + 1.6, 21, PI$1, "visiting", .6);
	K.poster(17.4, F1 + 1.6, 21, PI$1, "hygiene", .5);
	{
		const f = K.F(27.6, F1 + 1.85, 13, 0);
		f.rbox(0, 0, .02, .86, 1.08, .04, .01, M.woodDark);
		K.art(f, "founder", 0, 0, .042, .74);
	}
	K.twinFlood(21, F1 + 2.92, 21, PI$1, lights);
	K.planter(33.5, F1, 20.5, .7, .7, {
		trees: [[
			0,
			0,
			.4
		]],
		h: .46
	});
	K.litter(15, 14, 33, 20.6, 1, F1, 60, 11);
	K.hangingTile(18.3, ceil(1), 17.3, .2);
	K.nurseStation(42, F1, 30.6, 0, 4, { label: "RECEPTION" });
	for (const x of [38, 47]) K.column(x, F1, 37.4, H);
	for (const [i, x] of [
		38.4,
		42.6,
		51
	].entries()) K.waitingSeats(x, F1, 44.6, i === 2 ? .12 : 0, 4, { missing: i === 1 ? [1] : [] });
	K.planter(45.6, F1, 41.3, 4.4, 1.5, { trees: [[
		-1.3,
		0,
		1.05
	], [
		.9,
		.1,
		1.2
	]] });
	K.totem(37.4, F1, 39.8, .5);
	K.kiosk(55.9, F1, 45.8, W);
	K.entrance(46, F1, 49, PI$1, 7.2);
	K.letters(46, F1 + 4.7, 49, PI$1, "ST. ALDRIC GENERAL", .52, {
		gone: [15],
		droop: 6
	});
	for (const x of [
		38.2,
		43.5,
		48.8
	]) K.hangBanner(x, F2 - .2, 38.02, 0, .8);
	K.sandbags([43.2, 47.2], [44.6, 47.2], F1, 5);
	K.sandbags([47.4, 47.2], [49.4, 47.2], F1, 5);
	K.gurney(41.2, F1, 47.6, 1.2, { tipped: true });
	K.wheelchair(50.4, F1, 40.2, 2.4);
	K.board(35, F1 + 1.7, 42, E, "missing", 2.4);
	K.board(35, F1 + 1.65, 34.4, E, "cork", 1.6);
	K.waterCooler(35.35, F1, 36.6, E);
	for (const [i, x] of [
		48.2,
		49,
		49.8
	].entries()) K.wheelchair(x, F1, 27.8, PI$1 + i * .05);
	{
		const f = K.F(46.6, F1 + 1.7, 27, 0);
		f.rbox(0, 0, .012, 1.26, .9, .024, .01, M.woodDark);
		K.art(f, "donors", 0, 0, .026, 1.14);
	}
	K.planter(51.2, F1, 31, .8, 2.2, { trees: [[
		0,
		-.5,
		.6
	], [
		0,
		.5,
		.7
	]] });
	K.poster(36.6, F1 + 1.6, 27, 0, "booster", .6);
	K.gel(38.6, F1, 27, 0);
	K.exitSign(41.5, F1 + 2.92, 27, 0, { wall: true });
	K.twinFlood(35, F1 + 3.6, 46.4, E, lights, { range: 13 });
	K.chair(37, F1, 47.6, .9, { tipped: true });
	K.litter(36, 28, 51, 37, 1, F1, 36, 13);
	K.litter(36, 38.5, 56, 48, 1, F1, 60, 14);
	K.floorLine([[2, 24], [56, 24]], F2, "green");
	K.wheelchair(28, F2, 24.9, 1.4);
	K.gurney(40, F2, 23, E + .1);
	K.ivPole(12, F2, 22.7);
	K.officeChair(48, F2, 24.8, 2.4, true);
	K.bed(34, F2, 24, 1.25, {
		sheet: "stripped",
		rails: "down",
		pole: false,
		seed: 91
	});
	K.restraints(34, F2, 24, 1.25);
	K.linenCart(17, F2, 23.1, .25);
	K.linenCart(42, F2, 25.2, 1.9, { tipped: true });
	K.linenCart(8.9, F2, 25.2, -.3);
	K.crashCart(51, F2, 22.7, .3, { open: 3 });
	K.hangSign(28, F2 + 2.55, 24, E, "THEATRES  ·  RECORDS  ·  STAIR B", ceil(2), { w: 2.2 });
	K.hangSign(41, F2 + 2.55, 24, E, "WARD B  ·  GALLERY", ceil(2), { w: 1.8 });
	K.exitSign(4.2, F2 + 2.75, 24, E, { ceil: ceil(2) });
	K.exitSign(52.4, F2 + 2.75, 24, E, { ceil: ceil(2) });
	K.board(28.2, F2 + 1.62, 26, PI$1, "cork", 1.6);
	K.poster(13.4, F2 + 1.6, 22, 0, "firePlan", .7);
	K.poster(23.9, F2 + 1.6, 22, 0, "visiting", .6);
	K.poster(35.6, F2 + 1.6, 22, 0, "hygiene", .5);
	K.poster(43.8, F2 + 1.6, 22, 0, "masks", .62);
	K.poster(12, F2 + 1.6, 26, PI$1, "booster", .55);
	K.poster(49.6, F2 + 1.6, 26, PI$1, "visiting", .6);
	K.firePoint(26.2, F2, 22, 0);
	K.firePoint(48.6, F2, 26, PI$1, { gone: true });
	K.phone(38.4, F2, 26, PI$1);
	K.clock(36.4, F2 + 2.4, 26, PI$1);
	for (const x of [
		19.3,
		29.3,
		44.3
	]) K.gel(x - .45, F2, 22, 0);
	K.scrawl(48.9, F2 + 1.75, 22, 0, "noGo", 1.9);
	K.scrawl(1, F2 + 1.8, 24, E, "exitUp", 1.8);
	K.scrawl(32.9, F2 + 1.55, 22, 0, "handSmear", .34);
	K.redLamp(57, F2 + 2.35, 24, W, lights);
	K.chair(14.2, F2, 25.4, PI$1);
	K.chair(15, F2, 25.4, PI$1 + .2);
	K.locker(37.4, F2, 25.6, PI$1, {
		fallen: false,
		open: true
	});
	K.vitals(30.2, F2, 25.4, PI$1);
	K.hangingTile(22.3, ceil(2), 23.3, .5);
	K.missingTile(37.3, ceil(2), 24.3);
	K.hangingTile(50.3, ceil(2), 22.3, -.4);
	K.litter(3, 22.5, 56, 25.6, 2, F2, 80, 17);
	for (const [i, x] of [
		16.2,
		20.2,
		24.2,
		28.2,
		32.2
	].entries()) {
		const n = i + 1;
		K.bed(x, F2, 14.35, 0, {
			sheet: [
				"made",
				"messy",
				"stripped",
				"messy",
				"messy"
			][i],
			body: i === 3,
			blood: i === 1 || i === 4,
			rails: i % 2 ? "half" : "up",
			pole: i !== 2,
			seed: 42 + i
		});
		K.headwall(x, F2, 13, 0, n, {
			lit: i === 0 || i === 3,
			monitor: [
				"vitals",
				"",
				"vitals",
				"vitals",
				""
			][i]
		});
		K.locker(x + .95, F2, 13.35, 0, {
			open: i === 1,
			flowers: i === 0 || i === 3,
			fallen: i === 4
		});
		if (i !== 2) K.overbed(x + (i === 1 ? 1.1 : .2), F2, i === 1 ? 16.4 : 14.9, i === 1 ? .7 : 0, { bare: i === 3 });
		if (i < 4) K.curtain([x + 2, 13.05], [x + 2, 17.2], F2, ceil(2), {
			open: [
				.1,
				.62,
				.3,
				.8
			][i],
			mat: M.curtain.blue
		});
		if (i % 2 === 0) K.chair(x - 1.15, F2, 15.2, .7 + i * .2, { tipped: i === 4 });
	}
	K.restraints(24.2, F2, 14.35, 0);
	K.restraints(32.2, F2, 14.35, 0);
	K.scrawl(26.2, F2 + 2.35, 13, 0, "tally", .8);
	K.scrawl(14, F2 + 1.8, 17.6, E, "sick", 3.4);
	K.basin(15.5, F2, 21, PI$1);
	K.board(18, F2 + 1.62, 21, PI$1, "wardBoard", 1.6, { tray: true });
	K.medCabinet(24.2, F2, 21, PI$1, { open: true });
	K.rack(25.8, F2, 21, PI$1, 1.5);
	K.sharps(23.2, F2, 21, PI$1);
	K.poster(27.6, F2 + 1.6, 21, PI$1, "visiting", .6);
	K.wheelchair(33.1, F2, 19.4, 2.2);
	K.vitals(21.6, F2, 15.4, .5);
	K.linenCart(28.4, F2, 19.9, .1);
	K.poster(34, F2 + 1.6, 18.2, W, "booster", .55);
	K.twinFlood(21, F2 + 2.92, 21, PI$1, lights);
	K.hangingTile(26.3, ceil(2), 18.3, 1.2);
	K.litter(15, 15.5, 33.5, 20.6, 2, F2, 46, 19);
	for (const [i, x] of [
		37.2,
		41.2,
		45.2,
		49.2,
		53.2
	].entries()) {
		K.bed(x, F2, 14.35, i === 3 ? .25 : 0, {
			sheet: [
				"stripped",
				"messy",
				"messy",
				"stripped",
				"messy"
			][i],
			body: false,
			blood: true,
			rails: "up",
			pole: i < 3,
			seed: 105 + i
		});
		K.headwall(x, F2, 13, 0, i + 6, { monitor: i === 1 ? "vitalsLive" : "" });
		K.restraints(x, F2, 14.35, i === 3 ? .25 : 0);
		if (i !== 1) K.locker(x + .95, F2, 13.35, 0, {
			open: i === 2,
			fallen: i === 3
		});
		if (i === 2 || i === 3) K.curtain([x + 2, 13.05], [x + 2, 17.2], F2, ceil(2), {
			open: i === 2 ? .45 : .85,
			mat: M.curtain.blue
		});
	}
	for (const [a, b, t] of [
		[
			[39.5, 13.1],
			[39.5, 17.1],
			0
		],
		[
			[39.5, 17.1],
			[43, 17.1],
			.5
		],
		[
			[43, 13.1],
			[43, 17.1],
			.12
		]
	]) K.poly(a, b, F2, ceil(2), { torn: t });
	K.vitals(42.3, F2, 14, -.4, { art: "vitalsLive" });
	lights.add("cold", V$1(41.9, F2 + 1.75, 14.2), {
		dir: V$1(-.3, -.6, .7),
		intensity: 7,
		range: 5,
		angle: 1.3
	});
	K.art(K.F(41.25, F2 + 1.7, 17.17, 0), "biohazard", -1.2, 0, 0, .42);
	K.board(38.6, F2 + 1.6, 21, PI$1, "wardBoard", 1.5);
	K.rack(50.2, F2, 21, PI$1, 1.8, { art: "halvardCrate" });
	K.cylinders(41.2, F2, 21, PI$1, 5, { gone: [2] });
	for (const [x, z, o] of [
		[
			42.9,
			20.4,
			{ open: true }
		],
		[
			43.7,
			20.5,
			{}
		],
		[
			36,
			19.9,
			{ tipped: true }
		]
	]) K.wasteBin(x, F2, z, PI$1, o);
	K.bed(48.5, F2, 18.7, 1.35, {
		sheet: "stripped",
		rails: "down",
		pole: false,
		seed: 141
	});
	K.locker(47.6, F2, 20.4, .5, { fallen: true });
	K.chair(50.4, F2, 19.6, 1.1, { tipped: true });
	K.gurney(43.4, F2, 18.5, .5, { tipped: true });
	K.twinFlood(46, F2 + 2.92, 21, PI$1, lights, {
		intensity: 46,
		range: 12
	});
	K.redLamp(57, F2 + 2.35, 17.2, W, lights, {
		intensity: 30,
		range: 12
	});
	K.redLamp(35, F2 + 2.35, 18.6, E, lights, { intensity: 24 });
	K.scrawl(57, F2 + 1.7, 19.2, W, "handSmear", .4);
	K.scrawl(47.2, F2 + 2.2, 13, 0, "tally", .9);
	K.missingTile(45.3, ceil(2), 16.3);
	K.hangingTile(51.3, ceil(2), 18.3, .8);
	K.missingTile(38.3, ceil(2), 19.3);
	K.litter(36, 15.5, 56.5, 20.6, 2, F2, 70, 23);
	for (const z of [
		29.6,
		32.1,
		34.6,
		37.1
	]) for (const x of [3.2, 9.3]) K.fileShelf(x, F2, z, 0, 2.4, {
		seed: x * 7 + z,
		spill: z === 34.6 ? 6 : 2
	});
	K.controlDesk(9.6, F2, 39.7, PI$1, 1.8, {
		deadOne: 0,
		chair: false
	});
	K.board(5.4, F2 + 1.62, 41, PI$1, "evidence", 2.3);
	K.table(5.4, F2, 40.35, 0, 1.7, .7);
	K.officeChair(5.2, F2, 39.3, .3);
	{
		const f = K.F(5.4, F2, 40.35, PI$1);
		for (let i = 0; i < 14; i++) f.box(-.65 + i * .37 % 1.3, .765 + i * .0015, -.2 + i * .23 % .42, .21, .002, .297, M.paper, {
			ry: i * 1.3,
			cast: false
		});
		for (let i = 0; i < 6; i++) f.box(-.62, .79 + i * .045, .02, .26, .04, .32, [
			M.painted.blue,
			M.cardboard,
			M.painted.red
		][i % 3], { ry: (i % 3 - 1) * .12 });
		f.cyl(.2, .81, -.1, .04, .09, M.plasticWhite, { seg: 14 });
		f.cyl(.6, .77, .12, .08, .02, M.darkSteel, { seg: 20 });
		f.pipe([
			V$1(.6, .78, .12),
			V$1(.68, 1.08, .16),
			V$1(.5, 1.26, .06)
		], .009, M.darkSteel);
		f.cyl(.47, 1.23, .04, .075, .1, M.painted.green, {
			rz: .5,
			seg: 18
		});
		f.cyl(.455, 1.185, .035, .05, .01, M.lampWhite, {
			rz: .5,
			seg: 14,
			cast: false
		});
		lights.add("fluoroWarm", f.world(.42, 1.12, -.05), {
			dir: f.world(-.1, .9, .3).sub(f.world(.42, 1.5, -.05)),
			intensity: 16,
			range: 5,
			angle: 1.25
		});
	}
	{
		const f = K.F(11.9, F2, 37.2, .05);
		f.rbox(0, .06, 0, .74, .1, 1.9, .045, M.curtain.green);
		f.rbox(0, .15, -.72, .5, .1, .32, .045, M.linen);
		f.rbox(.05, .13, .35, .7, .06, 1, .028, M.curtain.sand, { ry: .1 });
		for (let i = 0; i < 4; i++) f.cyl(-.55 + i % 2 * .09, .055, -.4 + i * .1, .036, .11, i % 2 ? M.steel : M.painted.red, { seg: 14 });
	}
	K.poster(1, F2 + 1.6, 28.4, E, "firePlan", .6);
	K.clock(13, F2 + 2.35, 30.5, W);
	K.twinFlood(7, F2 + 2.92, 27, 0, lights, { intensity: 26 });
	K.litter(2, 28, 12.5, 40, 2, F2, 60, 29);
	K.hangingTile(6.3, ceil(2), 35.3, .3);
	K.scrubSink(15.4, F2, 27, 0, 3, { gown: true });
	K.scrubSink(30.5, F2, 27, 0, 3);
	K.crashCart(26.9, F2, 27.5, 0, { open: 2 });
	K.staffLockers(21.3, F2, 27, 0, 4, {
		open: [1, 3],
		mat: M.painted.green
	});
	K.board(14, F2 + 1.62, 28.6, E, "orBoard", 1.4);
	K.poster(34, F2 + 1.6, 28.6, W, "hygiene", .5);
	for (const [i, x] of [[0, 19], [1, 29]]) {
		K.orTable(x, F2, 36, 0);
		K.orLamp(x, ceil(2), 36, .3 + i * .5);
		lights.add("cold", V$1(x, ceil(2) - .9, 36), {
			intensity: 60,
			flicker: i
		});
		K.anaesthesia(x + 1.5, F2, 33.9, W + .5 + i * .2, { art: i ? "vitals" : "vitalsLive" });
		K.instruments(x - 1.35, F2, 36.6, E + .1, {
			mess: true,
			blood: true
		});
		K.instruments(x - 1.2, F2, 38.4, .2, { mess: i === 1 });
		K.kickBucket(x + .75, F2, 37.2);
		K.stool(x - .9, F2, 35, {
			tipped: i === 0,
			yaw: 2
		});
		K.ivPole(x + .9, F2, 34.8);
	}
	K.F(19, F2, 36).box(.05, .945, .15, .34, .004, .6, M.blood, { cast: false });
	K.F(29, F2, 36).box(0, .945, .1, .4, .004, .8, M.blood, {
		ry: .2,
		cast: false
	});
	K.restraints(29, F2 + .19, 35.9, 0);
	K.gurney(22, F2, 38.7, .3, { tipped: true });
	K.xrayBox(14, F2, 35.5, E, lights);
	K.xrayBox(34, F2, 35, W);
	K.rack(16.2, F2, 41, PI$1, 1.6);
	K.medCabinet(18.4, F2, 41, PI$1);
	K.medCabinet(28.2, F2, 41, PI$1, { open: true });
	K.rack(30.2, F2, 41, PI$1, 1.6, { art: "halvardCrate" });
	K.wasteBin(22.9, F2, 40.3, PI$1, { open: true });
	K.clock(20.6, F2 + 2.4, 41, PI$1);
	K.clock(26.2, F2 + 2.4, 41, PI$1);
	K.plate(K.F(18, F2 + 2.4, 30, PI$1), "THEATRE 1", -1.9, 0, .012, .6, { h: .16 });
	K.plate(K.F(28, F2 + 2.4, 30, PI$1), "THEATRE 2", -1.9, 0, .012, .6, { h: .16 });
	K.scrawl(25, F2 + 1.6, 33.6, E, "handSmear", .4);
	K.twinFlood(25, F2 + 2.92, 27, 0, lights, { intensity: 24 });
	K.litter(15, 31, 23.6, 40, 2, F2, 26, 31);
	K.litter(25.4, 31, 33.4, 40, 2, F2, 26, 32);
	K.railing([35.05, 37.95], [51.95, 37.95], F2, { glass: true });
	K.railing([51.95, 30.05], [51.95, 37.95], F2, { glass: true });
	K.planter(43.4, F2, 32.6, 3.6, 1, { trees: [[
		-1.1,
		0,
		.62
	], [
		.9,
		0,
		.7
	]] });
	K.waitingSeats(39.2, F2, 34.4, 0, 4);
	K.waitingSeats(47.4, F2, 34.6, -.08, 4, { missing: [3] });
	K.vending(35.5, F2, 29.2, E, {
		broken: true,
		body: M.painted.blue
	});
	K.vending(35.5, F2, 30.2, E, {});
	K.sandbags([48.6, 36.7], [50.8, 36.7], F2, 6);
	kit.crate(49.9, 35.6, .6, .3, F2);
	kit.boxStack(51.1, 28.6, .1, F2, 3);
	K.chair(48.8, F2, 35.6, .2);
	K.table(40, F2, 28, 0, 1.4, .7);
	K.chair(39.4, F2, 28.9, PI$1);
	K.chair(40.8, F2, 29, PI$1 - .4, { tipped: true });
	{
		const f = K.F(35, F2 + 1.85, 34.6, E);
		f.rbox(0, 0, .02, 1, 1.24, .04, .01, M.woodDark);
		K.art(f, "founder", 0, 0, .042, .88, { h: 1.12 });
	}
	K.board(38, F2 + 1.62, 27, 0, "missing", 1.9);
	K.poster(48, F2 + 1.6, 27, 0, "booster", .6);
	K.firePoint(49.2, F2, 27, 0);
	K.twinFlood(44.5, F2 + 2.92, 27, 0, lights);
	K.exitSign(47, F2 + 2.75, 29.6, E, { ceil: ceil(2) });
	K.litter(36, 28, 51, 37, 2, F2, 36, 37);
	const slab = ceil(0);
	K.pipeBank(1.1, 51.9, 22.06, slab, [
		[
			.12,
			M.painted.green,
			.38
		],
		[
			.085,
			M.painted.red,
			.36
		],
		[
			.06,
			M.galvanized,
			.34
		],
		[
			.06,
			M.painted.blue,
			.34
		]
	]);
	K.cableTray(1.1, 51.9, 25.62, slab - .42);
	K.switchboard(14.4, F0, 22, 0, {
		open: true,
		dead: true
	});
	K.tug(27.4, F0, 25.2, W, 2);
	K.cylinders(33.4, F0, 22, 0, 6, { gone: [3] });
	for (const [x, z, y, o] of [
		[
			45,
			22.5,
			0,
			{}
		],
		[
			45.8,
			22.5,
			.1,
			{ open: true }
		],
		[
			46.9,
			22.9,
			.6,
			{ tipped: true }
		]
	]) K.wasteBin(x, F0, z, y, o);
	for (const [i, x] of [
		43.2,
		45.4,
		47.6,
		49.8
	].entries()) K.bagged(x, F0, 25.35, E + Math.sin(i * 7) * .08, i === 2);
	K.gurney(38.2, F0, 25.3, E, { bag: true });
	K.gurney(36, F0, 22.8, E + .3, { bag: true });
	K.linenCart(7.2, F0, 22.8, .2);
	K.linenCart(8.6, F0, 22.9, -.1);
	K.plate(K.F(39, F0 + 1.9, 26, PI$1), "MORTUARY  >", 0, 0, .012, 1, {
		h: .24,
		bg: "#22313f",
		fg: "#e6e3d6"
	});
	K.plate(K.F(13.2, F0 + 1.9, 26, PI$1), "PLANT  >", 0, 0, .012, .9, {
		h: .24,
		bg: "#22313f",
		fg: "#e6e3d6"
	});
	K.plate(K.F(5, F0 + 1.9, 22, 0), "<  STAIR B", 0, 0, .012, .9, {
		h: .24,
		bg: "#22313f",
		fg: "#e6e3d6"
	});
	K.redLamp(1, F0 + 2.2, 24, E, lights);
	K.redLamp(52, F0 + 2.2, 24, W, lights);
	K.redLamp(24, F0 + 2.2, 26, PI$1, lights, { intensity: 22 });
	K.twinFlood(41, F0 + 2.62 + .02, 22, 0, lights, { intensity: 24 });
	K.scrawl(18.6, F0 + 1.55, 26, PI$1, "handSmear", .4);
	K.scrawl(31, F0 + 1.7, 26, PI$1, "quiet", 1.8);
	K.firePoint(19.9, F0, 22, 0);
	K.phone(30.6, F0, 22, 0, { off: true });
	K.floorLine([[2, 24], [51, 24]], F0, "yellow", .08);
	K.litter(3, 22.6, 51, 25.4, 0, F0, 46, 41);
	for (const [x, z] of [
		[5, 33],
		[11, 33],
		[5, 41],
		[11, 41]
	]) K.boiler(x, F0, z, 0, {
		ceilY: slab,
		mat: x > 8 ? M.painted.gray : M.painted.teal
	});
	for (const [x, z] of [
		[19, 31],
		[22, 31],
		[25, 31],
		[19, 41],
		[22, 41]
	]) K.pump(x, F0, z, E);
	K.genset(19.4, F0, 36, 0, {
		ceilY: slab,
		lights
	});
	for (const z of [30.2, 43.6]) kit.pipeRun(V$1(1.6, F0 + 2.75, z), V$1(28.4, F0 + 2.75, z), .14, M.painted.green, 3);
	kit.pipeRun(V$1(1.6, F0 + 2.95, 37), V$1(28.4, F0 + 2.95, 37), .09, M.rusty || M.darkSteel, 3);
	for (const [x, z, t] of [
		[
			26.5,
			44.5,
			false
		],
		[
			27.3,
			44.2,
			false
		],
		[
			26.9,
			45.3,
			true
		]
	]) kit.drum(x, z, M.painted.yellow, {
		y: F0,
		tipped: t,
		rot: 1
	});
	K.switchboard(30, F0, 40.4, W);
	K.staffLockers(16.4, F0, 47, PI$1, 5, { open: [2] });
	K.table(20.6, F0, 46.5, 0, 1.9, .75, { bench: true });
	K.firePoint(23, F0, 47, PI$1);
	K.cylinders(1, F0, 37, E, 4);
	K.redLamp(30, F0 + 2.2, 33.2, W, lights);
	K.plate(K.F(26, F0 + 1.8, 27, 0), "EAR PROTECTION", 0, 0, .012, .8, {
		h: .2,
		bg: "#c79a1c",
		fg: "#17150e"
	});
	K.morgueCabinet(36, F0, 28, 0, 4, 3, {
		depth: 1,
		open: [[1, 0], [3, 2]]
	});
	K.morgueCabinet(44, F0, 28, 0, 4, 3, {
		depth: 1,
		open: [[0, 1]],
		empty: true
	});
	for (const [i, x] of [38, 45].entries()) {
		K.autopsyTable(x, F0, 34, E, {
			body: i === 0,
			blood: i === 1
		});
		K.orLamp(x, slab, 34, .8 + i);
		lights.add("cold", V$1(x, slab - .95, 34), {
			intensity: 52,
			flicker: i
		});
		K.instruments(x + .2, F0, 35.3, .05, {
			mess: i === 1,
			blood: true
		});
		K.kickBucket(x - .9, F0, 35.1);
		K.stool(x + 1.3, F0, 32.9);
	}
	K.steelBench(43.6, F0, 41, PI$1, 5.2, {
		sinks: [-1.7, .9],
		scale: -.4,
		jars: 5
	});
	K.board(31, F0 + 1.65, 32.6, E, "morgueBoard", 1.6, { tray: true });
	K.xrayBox(52, F0, 35.4, W, lights);
	K.staffLockers(52, F0, 31.2, W, 4, {
		open: [0],
		mat: M.painted.gray
	});
	K.rack(48.6, F0, 41, PI$1, 1.6);
	for (let i = 0; i < 6; i++) K.bagged(32.2 + i * .86, F0, 39.7 + Math.sin(i * 5) * .08, Math.sin(i * 3) * .06, i === 3);
	K.bagged(32.4, F0, 37.7, E - .1);
	K.gurney(50.4, F0, 37, .3, { bag: true });
	K.gurney(48.7, F0, 30.4, .15, { sheet: true });
	K.gurney(34.4, F0, 34, .1, { bag: true });
	K.wasteBin(47.4, F0, 40.3, PI$1, {
		open: true,
		nav: false
	});
	K.basin(50.4, F0, 27, 0);
	K.exitSign(41, F0 + 2.92, 27, 0, { wall: true });
	K.redLamp(31, F0 + 2.35, 38.2, E, lights, { intensity: 22 });
	K.clock(40.4, F0 + 2.4, 41, PI$1);
	K.missingTile(41.3, slab, 37.3);
	K.litter(32, 30.5, 51, 40, 0, F0, 34, 43);
}
// src/maps/staldric/roof.js
var V = (x, y, z) => new THREE.Vector3(x, y, z);
var PI = Math.PI;
function dressRoof(kit, lights, Y) {
	const K = new RoofKit(kit), M = kit.M;
	K.flashing(Y);
	kit.box(14.09, Y + 2.72, 18, .2, .06, 2.6, M.coping, { col: false });
	lights.add("cage", V(14.35, Y + 2.95, 18), {
		dir: V(.35, -1, 0),
		intensity: 46,
		range: 11
	});
	kit.box(14.14, Y + 2.95, 18, .26, .16, .2, M.darkSteel, { col: false });
	kit.box(14.3, Y + 2.9, 18, .2, .05, .16, M.lampWhite, {
		col: false,
		cast: false
	});
	K.wallSign(14.01, Y + 2.1, 15.7, PI / 2, "STAIR B", { w: .8 });
	for (const z of [13.6, 19.9]) {
		const f = K.F(14.02, Y + 1.6, z, PI / 2);
		f.box(0, 0, 0, 1.1, 1, .05, M.hvacDark);
		for (let i = 0; i < 9; i++) f.box(0, -.42 + i * .105, .045, 1, .012, .09, M.galvanized, {
			rx: .7,
			cast: false
		});
	}
	{
		const f = K.F(6.5, Y, 22.14, 0);
		for (const s of [-1, 1]) f.tube(V(s * .21, .2, 0), V(s * .21, 4.4, 0), .02, M.galvanized);
		for (let i = 0; i < 14; i++) f.tube(V(-.21, .4 + i * .28, 0), V(.21, .4 + i * .28, 0), .012, M.galvanized, {
			seg: 6,
			cast: false
		});
	}
	K.mast(4.5, Y + 3.5, 18.5, 9.5, lights);
	K.ventilator(10, Y + 3.5, 15.5, 1.2);
	K.ventilator(10, Y + 3.5, 19.5, 1);
	K.rtu(20.5, Y, 15.6, 0, { rpm: 210 });
	K.rtu(27.6, Y, 15.6, PI, { mat: M.hvac });
	K.coolingTower(35, Y, 16.2, 0, { rpm: 95 });
	K.coolingTower(40.4, Y, 16.2, 0);
	K.rtu(48.4, Y, 15.8, 0, { L: 4.4 });
	K.rtu(53.8, Y, 19.8, PI / 2);
	K.duct([[23, 15.6], [25.1, 15.6]], Y, .6, .9, .7, { drop: false });
	K.duct([[
		45,
		20.6,
		1
	], [50.6, 20.6]], Y, .55, .9, .6);
	K.pipeRack([31.6, 19.4], [43.8, 19.4], Y, [
		[.09, M.painted.green],
		[.09, M.painted.blue],
		[.04, M.painted.yellow]
	]);
	for (const [x, z, s] of [
		[
			17.2,
			20.9,
			1
		],
		[
			31,
			14.3,
			.9
		],
		[
			44.3,
			14.4,
			1.1
		]
	]) K.ventilator(x, Y, z, s);
	K.stacks(24.2, Y, 20.6, 4);
	K.stacks(56, Y, 25.5, 3, PI / 2);
	K.gooseneck(30.3, Y, 21.6, .4);
	K.gooseneck(46.5, Y, 23.4, 2.6);
	K.floodTower(43.6, Y, 24.6, 2.5, [36, 21], lights, {
		intensity: 260,
		range: 20,
		H: 4.4
	});
	K.helipad(25.2, Y, 32, 8, 0, lights);
	K.windsock(35.2, Y, 40.1);
	K.floodTower(16, Y, 24.4, -.7, [25, 32], lights, {
		intensity: 560,
		range: 27
	});
	K.floodTower(34.6, Y, 24.3, .8, [26, 32], lights, { mains: true });
	K.switchPost(35.6, Y, 36.6, -Math.PI / 2, "HELIPAD LIGHTS");
	for (const [x, z, a] of [
		[
			19.6,
			37.8,
			.4
		],
		[
			30.9,
			37.5,
			2.1
		],
		[
			31.2,
			26.6,
			4
		]
	]) K.flare(x, Y, z, a, lights);
	K.gurney(22.4, Y, 33.6, 1.1, { sheet: true });
	K.gurney(28.9, Y, 29.4, 2.5, { tipped: true });
	K.wheelchair(20.6, Y, 27.4, .7, { tipped: true });
	K.ivPole(23.6, Y, 34.6, { seed: 3 });
	K.waterTank(3.6, Y, 25);
	for (const [x, z, a, o] of [
		[
			8.2,
			25,
			.08,
			{ sheet: true }
		],
		[
			10.2,
			25.2,
			-.1,
			{ bag: true }
		],
		[
			12.2,
			24.9,
			.05,
			{}
		]
	]) K.gurney(x, Y, z, a, o);
	K.ivPole(9.2, Y, 24.2, { seed: 11 });
	K.ivPole(11.2, Y, 24.4, { seed: 21 });
	K.crashCart(6.6, Y, 28, .5, { open: 2 });
	kit.boxStack(12.6, 28.4, .2, Y, 3);
	kit.crate(11.2, 28.9, .8, .5, Y);
	kit.crate(3, 29.4, .9, .1, Y);
	for (let i = 0; i < 6; i++) K.bagged(1.62 + i % 2 * .1, Y, 30.6 + i * .98, PI / 2 + Math.sin(i * 5) * .12, i % 3 === 1);
	K.paint("help", 8.6, Y, 34.4, 8.4, 6.2, 0, 1024, (g, w, h) => {
		g.lineCap = "round";
		g.lineJoin = "round";
		g.strokeStyle = "#dcdad0";
		const st = (pts, lw = 50) => {
			for (let k = 0; k < 3; k++) {
				g.lineWidth = lw * (1 - k * .12);
				g.beginPath();
				pts.forEach(([x, y], i) => {
					const q = Math.sin(i * 9.1 + k * 4.7 + x) * 6;
					g[i ? "lineTo" : "moveTo"](x * w + q, y * h + q * .6);
				});
				g.stroke();
			}
		};
		st([[.06, .08], [.065, .55]]);
		st([[.22, .07], [.215, .56]]);
		st([[.06, .31], [.22, .3]]);
		st([
			[.44, .08],
			[.31, .085],
			[.315, .55],
			[.45, .54]
		]);
		st([[.315, .31], [.42, .3]]);
		st([
			[.55, .07],
			[.555, .55],
			[.69, .54]
		]);
		st([
			[.79, .56],
			[.785, .08],
			[.91, .09],
			[.95, .19],
			[.9, .31],
			[.79, .32]
		]);
		st([
			[.16, .7],
			[.1, .84],
			[.24, .84]
		], 30);
		st([[.2, .74], [.2, .94]], 30);
		st([
			[.29, .72],
			[.37, .71],
			[.33, .8],
			[.38, .87],
			[.33, .94],
			[.28, .92]
		], 30);
		st([[.05, .92], [.43, .74]], 22);
		st([
			[.53, .73],
			[.59, .7],
			[.6, .78],
			[.52, .93],
			[.62, .93]
		], 32);
		g.fillStyle = "#dcdad0";
		g.font = `700 ${h * .19}px Rajdhani, Arial Narrow, sans-serif`;
		g.textBaseline = "middle";
		g.fillText("ALIVE", w * .68, h * .83);
	}, .4);
	lights.add("flood", V(1.35, Y + 1.9, 28.6), {
		dir: V(1, -.55, .35),
		intensity: 60,
		range: 14
	});
	{
		const f = K.F(1.12, Y + 1.5, 28.6, PI / 2);
		f.box(0, 0, 0, .3, .8, .1, M.galvanized);
		f.rbox(0, .3, .1, .42, .16, .16, .03, M.plasticCream);
		for (const k of [-.12, .12]) f.cyl(k, .42, .18, .07, .08, M.lampWhite, {
			rx: PI / 2,
			seg: 14,
			cast: false
		});
	}
	K.sandbags([14.8, 21.6], [17.6, 21.6], Y);
	K.sandbags([12.6, 38.6], [12.6, 40.4], Y, 4);
	K.bulkhead(33.4, Y + 2.65, 17.8, 0, 1, lights);
	K.bulkhead(50.6, Y + 1.7, 15.2, 1, 0, lights, {
		flicker: 1,
		intensity: 38
	});
	K.bulkhead(8.6, Y + 2.7, 22.02, 0, 1, lights);
	K.bulkhead(42.55, Y + 1.7, 31.2, 1, 0, lights);
	K.bulkhead(56.98, Y + .8, 34.5, -1, 0, lights, { intensity: 36 });
	K.bulkhead(38.5, Y + .8, 48.98, 0, -1, lights, { intensity: 36 });
	K.skylight(41, 39.6, 53, 45.4, Y, { broken: .1 });
	K.rtu(41.5, Y, 31.6, PI / 2);
	K.rtu(52.5, Y, 32.5, 0, { rpm: 160 });
	K.duct([[41.5, 34.2], [
		41.5,
		36.6,
		1
	]], Y, .6, .9, .7);
	K.pipeRack([45.4, 28.2], [56.2, 28.2], Y, [
		[.07, M.painted.gray],
		[.05, M.painted.red],
		[.03, M.galvanized]
	]);
	K.ventilator(47, Y, 34.6, 1.1);
	K.ventilator(38.2, Y, 44.6, 1);
	K.ventilator(55.4, Y, 37.8, .9);
	K.stacks(38.4, Y, 28, 3, .4);
	K.gooseneck(47.2, Y, 47.9, PI);
	lights.add("emergency", V(56.8, Y + 1.7, 42.5), {
		dir: V(-1, -.5, 0),
		intensity: 22,
		range: 11
	});
	kit.box(56.94, Y + 1.6, 42.5, .1, .22, .34, M.darkSteel, { col: false });
	kit.box(56.87, Y + 1.64, 42.5, .06, .14, .26, M.lampRed, {
		col: false,
		cast: false
	});
	K.gurney(45.2, Y, 47.2, 1.4, { bag: true });
	K.bagged(55.8, Y, 45.2, .2, true);
	K.bagged(55.6, Y, 47, -.15);
	kit.gb.forceStorey = 3;
	K.rtu(8, 4.5, 47.5, 0);
	K.ventilator(15, 4.5, 46, 1.1);
	K.stacks(4, 4.5, 50, 3);
	kit.gb.forceStorey = void 0;
}
// src/maps/staldric/index.js
var F0 = -4.65, F1 = 0, F2 = 4.65, F3 = 9.3, H = 3.2, TALL = 7.8500000000000005;
var FY = [
	F0,
	F1,
	F2,
	F3
];
var hosp = (o) => ({
	h: H,
	ceil: "dropCeiling",
	...o
});
var roof = (o) => ({
	f: 3,
	h: 30,
	sky: true,
	floor: "roofTar",
	wall: "hospFacade",
	...o
});
var ZONES = [
	hosp({
		key: "coreB",
		name: "SERVICE STAIR",
		f: 0,
		x0: 1,
		z0: 15,
		x1: 3,
		z1: 21,
		floor: "floorConcrete",
		wall: "hospPlant",
		ceil: void 0
	}),
	{
		key: "flightB",
		name: "SERVICE STAIR",
		f: 0,
		x0: 3,
		z0: 15,
		x1: 11,
		z1: 17,
		h: TALL,
		floor: "floorConcrete",
		wall: "hospPlant",
		ramp: {
			axis: "x",
			a: 3,
			b: 11,
			y0: 0,
			y1: 4.65
		}
	},
	hosp({
		key: "tunnel",
		name: "SERVICE TUNNEL",
		f: 0,
		x0: 1,
		z0: 22,
		x1: 52,
		z1: 26,
		floor: "floorConcrete",
		wall: "hospPlant",
		ceil: void 0
	}),
	hosp({
		key: "plant",
		name: "PLANT ROOM",
		f: 0,
		x0: 1,
		z0: 27,
		x1: 30,
		z1: 47,
		floor: "floorConcreteWet",
		wall: "hospPlant",
		ceil: void 0
	}),
	hosp({
		key: "morgue",
		name: "MORGUE",
		f: 0,
		x0: 31,
		z0: 27,
		x1: 52,
		z1: 41,
		floor: "vinylWet",
		wall: "hospTile"
	}),
	hosp({
		key: "bay",
		name: "AMBULANCE BAY",
		f: 1,
		x0: 1,
		z0: 41,
		x1: 20,
		z1: 52,
		h: 4.2,
		floor: "floorConcrete",
		wall: "hospPlant",
		ceil: void 0
	}),
	hosp({
		key: "erWait",
		name: "ER WAITING",
		f: 1,
		x0: 1,
		z0: 27,
		x1: 13,
		z1: 40,
		floor: "vinylSand",
		wall: "hospLobby"
	}),
	hosp({
		key: "er",
		name: "EMERGENCY",
		f: 1,
		x0: 14,
		z0: 27,
		x1: 34,
		z1: 40,
		floor: "vinylBlue",
		wall: "hospER"
	}),
	hosp({
		key: "corrG",
		name: "GROUND CORRIDOR",
		f: 1,
		x0: 1,
		z0: 22,
		x1: 57,
		z1: 26,
		floor: "vinylGray",
		wall: "hospCorr"
	}),
	hosp({
		key: "admin",
		name: "ADMITTING",
		f: 1,
		x0: 14,
		z0: 13,
		x1: 34,
		z1: 21,
		floor: "vinylGray",
		wall: "hospOffice"
	}),
	hosp({
		key: "coreG",
		name: "SERVICE STAIR",
		f: 1,
		x0: 11,
		z0: 15,
		x1: 13,
		z1: 21,
		floor: "floorConcrete",
		wall: "hospPlant",
		ceil: void 0
	}),
	{
		key: "flightG",
		name: "SERVICE STAIR",
		f: 1,
		x0: 3,
		z0: 18,
		x1: 11,
		z1: 20,
		h: TALL,
		floor: "floorConcrete",
		wall: "hospPlant",
		ramp: {
			axis: "x",
			a: 11,
			b: 3,
			y0: 0,
			y1: 4.65
		}
	},
	hosp({
		key: "lobbyN",
		name: "LOBBY",
		f: 1,
		x0: 35,
		z0: 27,
		x1: 52,
		z1: 38,
		floor: "vinylSand",
		wall: "hospLobby"
	}),
	{
		key: "atrium",
		name: "ATRIUM",
		f: 1,
		x0: 35,
		z0: 38,
		x1: 57,
		z1: 49,
		h: TALL,
		floor: "vinylSand",
		wall: "hospLobby"
	},
	{
		key: "stairA",
		name: "MAIN STAIR",
		f: 1,
		x0: 52,
		z0: 30,
		x1: 57,
		z1: 38,
		h: TALL,
		floor: "vinylGray",
		wall: "hospLobby",
		ramp: {
			axis: "z",
			a: 38,
			b: 30,
			y0: 0,
			y1: 4.65
		}
	},
	hosp({
		key: "coreW",
		name: "SERVICE STAIR",
		f: 2,
		x0: 1,
		z0: 15,
		x1: 3,
		z1: 21,
		floor: "floorConcrete",
		wall: "hospPlant",
		ceil: void 0
	}),
	{
		key: "flightW",
		name: "SERVICE STAIR",
		f: 2,
		x0: 3,
		z0: 15,
		x1: 11,
		z1: 17,
		h: TALL,
		floor: "floorConcrete",
		wall: "hospPlant",
		ramp: {
			axis: "x",
			a: 3,
			b: 11,
			y0: 0,
			y1: 4.65
		}
	},
	hosp({
		key: "wardCorr",
		name: "WARD CORRIDOR",
		f: 2,
		x0: 1,
		z0: 22,
		x1: 57,
		z1: 26,
		floor: "vinylGreen",
		wall: "hospCorr"
	}),
	hosp({
		key: "wardA",
		name: "WARD A",
		f: 2,
		x0: 14,
		z0: 13,
		x1: 34,
		z1: 21,
		floor: "vinylGreen",
		wall: "hospWard"
	}),
	hosp({
		key: "wardB",
		name: "WARD B",
		f: 2,
		x0: 35,
		z0: 13,
		x1: 57,
		z1: 21,
		floor: "vinylGreen",
		wall: "hospWard"
	}),
	hosp({
		key: "records",
		name: "RECORDS",
		f: 2,
		x0: 1,
		z0: 27,
		x1: 13,
		z1: 41,
		floor: "vinylGray",
		wall: "hospOffice"
	}),
	hosp({
		key: "or",
		name: "OR SUITE",
		f: 2,
		x0: 14,
		z0: 27,
		x1: 34,
		z1: 41,
		floor: "vinylOR",
		wall: "hospTileGreen"
	}),
	hosp({
		key: "gallery",
		name: "GALLERY",
		f: 2,
		x0: 35,
		z0: 27,
		x1: 52,
		z1: 38,
		floor: "vinylSand",
		wall: "hospLobby"
	}),
	hosp({
		key: "landing",
		name: "MAIN STAIR",
		f: 2,
		x0: 52,
		z0: 27,
		x1: 57,
		z1: 30,
		floor: "vinylGray",
		wall: "hospLobby"
	}),
	hosp({
		key: "coreR",
		name: "ROOF STAIR",
		f: 3,
		x0: 11,
		z0: 15,
		x1: 13,
		z1: 21,
		floor: "floorConcrete",
		wall: "hospPlant",
		ceil: void 0
	}),
	roof({
		key: "roofN",
		name: "ROOF PLANT",
		x0: 14,
		z0: 13,
		x1: 57,
		z1: 23
	}),
	roof({
		key: "pad",
		name: "HELIPAD",
		x0: 14,
		z0: 23,
		x1: 36,
		z1: 41,
		floor: "roofDeck"
	}),
	roof({
		key: "roofW",
		name: "ROOF",
		x0: 1,
		z0: 22,
		x1: 14,
		z1: 41
	}),
	roof({
		key: "roofE",
		name: "ROOF",
		x0: 36,
		z0: 23,
		x1: 57,
		z1: 49
	})
];
var DOORS = [
	[
		1,
		21,
		2,
		21,
		0
	],
	[
		10,
		26,
		11,
		26,
		0
	],
	[
		30,
		35,
		30,
		36,
		0
	],
	[
		40,
		26,
		41,
		26,
		0
	],
	[
		8,
		40,
		10,
		40,
		1
	],
	[
		16,
		40,
		18,
		40,
		1
	],
	[
		13,
		32,
		13,
		33,
		1
	],
	[
		6,
		26,
		7,
		26,
		1
	],
	[
		24,
		26,
		25,
		26,
		1
	],
	[
		34,
		32,
		34,
		33,
		1
	],
	[
		40,
		26,
		42,
		26,
		1
	],
	[
		20,
		21,
		21,
		21,
		1
	],
	[
		13,
		16,
		13,
		17,
		1
	],
	[
		1,
		21,
		2,
		21,
		2
	],
	[
		20,
		21,
		21,
		21,
		2
	],
	[
		30,
		21,
		31,
		21,
		2
	],
	[
		45,
		21,
		46,
		21,
		2
	],
	[
		52,
		21,
		53,
		21,
		2
	],
	[
		6,
		26,
		7,
		26,
		2
	],
	[
		13,
		32,
		13,
		33,
		2
	],
	[
		24,
		26,
		25,
		26,
		2
	],
	[
		18,
		30,
		19,
		30,
		2
	],
	[
		27,
		30,
		28,
		30,
		2
	],
	[
		43,
		26,
		45,
		26,
		2
	],
	[
		53,
		26,
		55,
		26,
		2
	],
	[
		13,
		17,
		13,
		18,
		3
	]
];
var WINDOWS = [
	[
		13,
		36,
		13,
		37,
		1
	],
	[
		20,
		26,
		21,
		26,
		1
	],
	[
		17,
		26,
		18,
		26,
		2
	],
	[
		21,
		30,
		22,
		30,
		2
	],
	[
		31,
		30,
		32,
		30,
		2
	]
];
function dress(kit, lights) {
	dressInterior(new WardKit(kit), lights, {
		ZONES,
		DOORS,
		WINDOWS,
		FY,
		H
	});
	dressRoof(kit, lights, F3);
}
var staldric_default = {
	id: "staldric",
	name: "ST. ALDRIC",
	subtitle: "NOBODY IS DISCHARGED",
	W: 58,
	D: 53,
	floorY: FY,
	set: "hospital",
	zones: ZONES,
	doors: DOORS,
	windows: WINDOWS,
	innerWalls: [[
		14,
		30,
		33,
		30,
		2
	], [
		24,
		31,
		24,
		40,
		2
	]],
	water: {
		f: 0,
		y: -4.130000000000001
	},
	ambience: [
		[
			"machine",
			19.4,
			-3.3500000000000005,
			36,
			.85,
			4
		],
		[
			"machine",
			8,
			-3.6500000000000004,
			37,
			.3,
			3
		],
		[
			"hum",
			24,
			3,
			24,
			.07,
			2
		],
		[
			"hum",
			47,
			3,
			36,
			.08,
			2
		],
		[
			"hum",
			24,
			7.45,
			24,
			.07,
			2
		],
		[
			"drips",
			26,
			-3.6500000000000004,
			24,
			.45,
			3
		],
		[
			"drips",
			42,
			-3.6500000000000004,
			34,
			.4,
			3
		],
		[
			"drips",
			9,
			-3.6500000000000004,
			37,
			.4,
			3
		],
		[
			"machine",
			24,
			10.5,
			15.6,
			.3,
			4
		]
	],
	spawns: [
		[
			3.5,
			50.5,
			1
		],
		[
			18.5,
			49.5,
			1
		],
		[
			6.5,
			37.5,
			1
		],
		[
			32.5,
			38.5,
			1
		],
		[
			55.5,
			24.5,
			1
		],
		[
			45.5,
			47.5,
			1
		],
		[
			32.5,
			14.5,
			1
		],
		[
			2.5,
			23.5,
			2
		],
		[
			55.5,
			23.5,
			2
		],
		[
			16.5,
			19.5,
			2
		],
		[
			55.5,
			14.5,
			2
		],
		[
			2.5,
			39.5,
			2
		],
		[
			32.5,
			39.5,
			2
		],
		[
			2.5,
			45.5,
			0
		],
		[
			28.5,
			28.5,
			0
		],
		[
			50.5,
			39.5,
			0
		],
		[
			50.5,
			23.5,
			0
		],
		[
			55.5,
			14.5,
			3
		],
		[
			55.5,
			47.5,
			3
		],
		[
			2.5,
			39.5,
			3
		],
		[
			37.5,
			47.5,
			3
		],
		[
			15.5,
			14.5,
			3
		]
	],
	waveTypes: [[
		"patient",
		1,
		.45,
		.04,
		.35,
		"CHECK THE BEDS"
	]],
	playerStart: [
		10.5,
		0,
		48.5
	],
	survivalStart: {
		pos: [
			44.5,
			0,
			33.5
		],
		yaw: Math.PI
	},
	menuStage: {
		at: [33.5, 24.5],
		yaw: Math.PI / 2,
		type: "patient",
		maxE: .62
	},
	caps: [[
		0,
		12,
		14,
		22,
		12.8
	]],
	outside: {
		wall: "hospFacade",
		roof: "roofTar",
		coping: "coping"
	},
	atmosphere: {
		sky: {
			cover: .54,
			zenith: [
				.01,
				.014,
				.028
			],
			horizon: [
				.034,
				.031,
				.038
			],
			glow: [
				.125,
				.062,
				.026
			],
			cloudLit: [
				.07,
				.05,
				.038
			]
		},
		moonColor: 0x9db6ea,
		moonIntensity: 2.1,
		moonVol: .07,
		moonShadowR: 34,
		fog: {
			density: .014,
			color: [
				.0021,
				.0018,
				.0017
			]
		},
		exposure: {
			key: .066,
			maxE: 2.4
		}
	},
	corpses: [
		[
			16.4,
			44.6,
			"walker",
			1
		],
		[
			24.5,
			33.5,
			"walker",
			1
		],
		[
			44.5,
			24.5,
			"walker",
			1
		],
		[
			30.5,
			23.5,
			"walker",
			2
		],
		[
			20.5,
			17.5,
			"walker",
			2
		],
		[
			8.5,
			33.5,
			"walker",
			2
		],
		[
			40.5,
			32.5,
			"walker",
			0
		],
		[
			16.5,
			30.5,
			"crawler",
			0
		]
	],
	dress
};
export { staldric_default as default };
