import * as THREE from "three";
import { n as rng, o as Afloat, s as Tarp, t as modelFile } from "./index-B3rVRZfj.js";
import { l as rnd, n as Sheet, o as face, u as std } from "./wardprops-D_zymAu-.js";
import { n as CAR, r as MetroKit, t as Fire } from "./fire-B9Q-R_Wu.js";
import { t as TownKit } from "./townprops-C7LxRNN9.js";
// src/world/portart.js
function shipSheet(M) {
	if (M.shipSheet) return M.shipSheet;
	M.shipSheet = new Sheet(2048, 3072, (s) => std({
		map: s.tex,
		roughness: .58,
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -2,
		polygonOffsetUnits: -2
	}, { mapAlpha: true }));
	const L = Object.keys(LINES);
	for (const l of L) shipName(M, l);
	for (const l of L) shipLoad(M, l);
	for (const l of L) for (const n of [
		1,
		2,
		3
	]) shipMark(M, l, n);
	shipWarn(M, "haz");
	shipWarn(M, "warn");
	return M.shipSheet;
}
/** flakes, scratches and runs taken out of fresh paint */
var wear = (g, w, h, seed, k = 1) => {
	const r = rnd(seed);
	g.globalCompositeOperation = "destination-out";
	for (let i = 0; i < 260 * k; i++) {
		const x = r() * w, y = r() * h, q = .6 + r() ** 4 * 9;
		g.globalAlpha = .35 + r() * .6;
		g.beginPath();
		g.ellipse(x, y, q, q * (.5 + r()), r() * 3, 0, 7);
		g.fill();
	}
	for (let i = 0; i < 26 * k; i++) {
		g.globalAlpha = .25 + r() * .5;
		g.lineWidth = .6 + r() * 1.6;
		const x = r() * w, y = r() * h, l = 20 + r() * w * .3;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + l, y + (r() - .5) * 10);
		g.stroke();
	}
	for (let i = 0; i < 40 * k; i++) {
		g.globalAlpha = .05 + r() * .16;
		g.fillRect(r() * w, r() * h * .5, 1 + r() * 7, h * (.2 + r() * .8));
	}
	g.globalAlpha = .14;
	g.fillRect(-9, -9, w + 18, h + 18);
	g.globalCompositeOperation = "source-over";
	g.globalAlpha = 1;
};
var mid = (g, s, x, y, max) => {
	g.textAlign = "center";
	g.fillText(s, x, y, max);
	g.textAlign = "left";
};
var fnt = (g, px, fam, wt = 900, st = "") => {
	g.font = `${st} ${wt} ${px}px ${fam}`;
};
var SANS = "\"Arial Black\", Impact, Arial, sans-serif", NARROW = "Rajdhani, \"Arial Narrow\", Arial, sans-serif", SERIF = "Georgia, \"Times New Roman\", serif";
var W$1 = "#dfe1da";
/** the lines: [colours their boxes come in, owner code, ink, drawing on 880 x 200] */
var LINES = {
	halvard: [
		["white", "gray"],
		"HLVU",
		"#1f4a3c",
		(g, w, h) => {
			g.beginPath();
			g.moveTo(20, h - 34);
			g.lineTo(82, 30);
			g.lineTo(144, h - 34);
			g.lineTo(112, h - 34);
			g.lineTo(82, 96);
			g.lineTo(52, h - 34);
			g.fill();
			fnt(g, 128, NARROW, 700);
			g.fillText("HALVARD", 176, 146, 690);
		}
	],
	nordvik: [
		["blue", "navy"],
		"NVKU",
		W$1,
		(g, w) => {
			fnt(g, 122, SANS);
			mid(g, "NORDVIK", w / 2, 128, w - 20);
			g.fillRect(14, 156, w - 28, 14);
			g.fillRect(14, 178, w - 28, 6);
		}
	],
	kestrel: [
		["red", "maroon"],
		"KSTU",
		W$1,
		(g, w) => {
			g.beginPath();
			g.moveTo(14, 60);
			g.quadraticCurveTo(90, 40, 150, 100);
			g.quadraticCurveTo(190, 50, 250, 26);
			g.quadraticCurveTo(214, 90, 168, 168);
			g.quadraticCurveTo(118, 96, 14, 60);
			g.fill();
			fnt(g, 112, SERIF, 700, "italic");
			g.fillText("Kestrel", 262, 140, 600);
		}
	],
	baltara: [
		["green", "teal"],
		"BLTU",
		W$1,
		(g, w) => {
			fnt(g, 150, NARROW, 700);
			mid(g, "BALTARA", w / 2, 150, w - 30);
		}
	],
	osterlin: [
		["orange", "cream"],
		"OSTU",
		"#1c2226",
		(g, w) => {
			g.lineWidth = 20;
			g.strokeStyle = g.fillStyle;
			g.beginPath();
			g.arc(104, 100, 68, 0, 7);
			g.stroke();
			g.fillRect(40, 92, 128, 16);
			fnt(g, 96, SANS);
			g.fillText("osterlin", 200, 134, 660);
		}
	],
	panora: [
		["teal", "blue"],
		"PNRU",
		"#d9c27a",
		(g, w) => {
			for (let i = 0; i < 4; i++) g.fillRect(16 + i * 8, 46 + i * 30, 150 - i * 16, 16);
			fnt(g, 118, SANS);
			g.fillText("PANORA", 196, 142, 670);
		}
	],
	tarn: [
		[
			"gray",
			"maroon",
			"green"
		],
		"TRNU",
		W$1,
		(g, w) => {
			g.lineWidth = 12;
			g.strokeStyle = g.fillStyle;
			g.strokeRect(20, 22, 320, 156);
			fnt(g, 118, SANS);
			mid(g, "TARN", 180, 142, 290);
			fnt(g, 62, NARROW, 700);
			g.fillText("CONTAINER LEASING", 366, 122, 500);
		}
	],
	coldreach: [
		["white"],
		"CRHU",
		"#1d5c8c",
		(g, w) => {
			g.save();
			g.translate(98, 100);
			g.lineWidth = 12;
			g.lineCap = "round";
			g.strokeStyle = g.fillStyle;
			for (let i = 0; i < 6; i++) {
				g.rotate(Math.PI / 3);
				g.beginPath();
				g.moveTo(0, 0);
				g.lineTo(0, 76);
				g.moveTo(-20, 62);
				g.lineTo(0, 42);
				g.lineTo(20, 62);
				g.stroke();
			}
			g.restore();
			fnt(g, 100, NARROW, 700);
			g.fillText("COLDREACH", 200, 134, 660);
		}
	]
};
var ink = (line) => LINES[line][2];
var shipName = (M, line) => shipSheet(M).put("n_" + line, 880, 200, (g, w, h) => {
	g.fillStyle = ink(line);
	LINES[line][3](g, w, h);
	wear(g, w, h, line.length * 7 + line.charCodeAt(0), 1.3);
});
/** owner code, number and type, as on every box: top right of each side and on the door */
var shipMark = (M, line, n) => shipSheet(M).put(`m_${line}${n}`, 330, 96, (g, w, h) => {
	const r = rnd(n * 31 + line.length);
	let d = "";
	for (let i = 0; i < 6; i++) d += r() * 10 | 0;
	g.fillStyle = ink(line);
	fnt(g, 46, NARROW, 700);
	g.fillText(`${LINES[line][1]} ${d}`, 2, 40, 268);
	g.lineWidth = 3;
	g.strokeStyle = g.fillStyle;
	g.strokeRect(282, 5, 38, 38);
	g.fillText(String(r() * 10 | 0), 290, 40);
	fnt(g, 40, NARROW, 700);
	g.fillText(line === "coldreach" ? "45R1" : r() < .5 ? "22G1" : "42G1", 220, 88);
	wear(g, w, h, n + 5, .5);
});
var shipLoad = (M, line) => shipSheet(M).put("l_" + line, 300, 300, (g, w, h) => {
	g.fillStyle = ink(line);
	fnt(g, 27, NARROW, 700);
	[
		[
			"MAX. GROSS",
			"30,480 KG",
			"67,200 LB"
		],
		[
			"TARE",
			"2,230 KG",
			"4,920 LB"
		],
		[
			"NET",
			"28,250 KG",
			"62,280 LB"
		],
		[
			"CU. CAP.",
			"33.2 CU.M",
			"1,172 CU.FT"
		]
	].forEach(([a, b, c], i) => {
		g.fillText(a, 4, 30 + i * 72);
		g.textAlign = "right";
		g.fillText(b, 292, 30 + i * 72);
		g.fillText(c, 292, 58 + i * 72);
		g.textAlign = "left";
	});
	wear(g, w, h, 77, .6);
});
var shipWarn = (M, k) => shipSheet(M).put("w_" + k, 150, 150, (g, w, h) => {
	if (k === "haz") {
		g.save();
		g.translate(75, 75);
		g.rotate(Math.PI / 4);
		g.fillStyle = "#c8651c";
		g.fillRect(-50, -50, 100, 100);
		g.strokeStyle = "#111";
		g.lineWidth = 3;
		g.strokeRect(-44, -44, 88, 88);
		g.restore();
		g.fillStyle = "#111";
		g.beginPath();
		g.moveTo(75, 34);
		g.quadraticCurveTo(104, 66, 88, 92);
		g.lineTo(62, 92);
		g.quadraticCurveTo(44, 66, 75, 34);
		g.fill();
		fnt(g, 30, NARROW, 700);
		mid(g, "3", 75, 128);
	} else {
		g.fillStyle = "#c9a318";
		g.beginPath();
		g.moveTo(75, 10);
		g.lineTo(144, 134);
		g.lineTo(6, 134);
		g.fill();
		g.fillStyle = "#16171a";
		fnt(g, 92, SANS);
		mid(g, "!", 75, 122);
	}
	wear(g, w, h, 9, .35);
});
/** sprayed by hand: numbers of the army and words of whoever hid here */
var spray = (M, s, col = "#c5431f") => shipSheet(M).put("s_" + s + col, Math.min(900, 60 + s.length * 62), 130, (g, w, h) => {
	const r = rnd(s.length * 13 + 3);
	g.textBaseline = "alphabetic";
	let x = 14;
	for (const ch of s) {
		fnt(g, 96, "\"Segoe Print\", \"Comic Sans MS\", cursive", 700);
		const cw = g.measureText(ch).width;
		g.save();
		g.translate(x, 96 + (r() - .5) * 12);
		g.rotate((r() - .5) * .12);
		g.fillStyle = g.strokeStyle = col;
		g.shadowColor = col;
		g.shadowBlur = 9;
		g.lineWidth = 5;
		g.globalAlpha = .9;
		g.fillText(ch, 0, 0);
		g.strokeText(ch, 0, 0);
		g.restore();
		if (r() < .3) {
			g.fillStyle = col;
			g.globalAlpha = .75;
			g.fillRect(x + cw * .5, 84, 3, 10 + r() * 34);
			g.globalAlpha = 1;
		}
		x += Math.min(cw, 64) * .94;
	}
});
var fill = (g, w, h, c) => {
	g.fillStyle = c;
	g.fillRect(-6, -6, w + 12, h + 12);
};
var grime = (g, w, h, seed, k = 1) => {
	const r = rnd(seed);
	for (let i = 0; i < 60 * k; i++) {
		g.fillStyle = `rgba(${60 + r() * 40},${34 + r() * 20},14,${.03 + r() * .1})`;
		const x = r() * w, y = r() < .5 ? r() * 14 : r() * h;
		g.fillRect(x, y, 1 + r() * 4, r() * h * .6);
	}
	for (let i = 0; i < 90 * k; i++) {
		g.fillStyle = `rgba(30,24,18,${r() * .16})`;
		g.beginPath();
		g.arc(r() * w, r() * h, r() * 5, 0, 7);
		g.fill();
	}
	for (let i = 0; i < 8 * k; i++) {
		const e = r() * 4 | 0;
		g.fillStyle = "#5a3018";
		g.globalAlpha = .7;
		g.beginPath();
		g.arc(e < 2 ? e * w : r() * w, e < 2 ? r() * h : (e - 2) * h, 2 + r() * 8, 0, 7);
		g.fill();
		g.globalAlpha = 1;
	}
};
var plate = (w, h, bg, fg, lines, o = {}) => [
	"print",
	w,
	h,
	(g) => {
		fill(g, w, h, bg);
		if (o.frame !== 0) {
			g.strokeStyle = fg;
			g.lineWidth = o.frame || 5;
			g.strokeRect(9, 9, w - 18, h - 18);
		}
		g.fillStyle = fg;
		const n = lines.length, H = h - 40 - (o.bar ? 46 : 0);
		if (o.bar) {
			g.fillStyle = o.bar;
			g.fillRect(-6, -6, w + 12, 62);
			g.fillStyle = o.barFg || "#fff";
			face(g, 42, 700);
			mid(g, o.head, w / 2, 44, w - 30);
			g.fillStyle = fg;
		}
		lines.forEach((l, i) => {
			const px = (l[1] || 1) * Math.min(92, H / n * .86);
			face(g, px, 700);
			mid(g, l[0], w / 2, 20 + (o.bar ? 46 : 0) + (i + .5) * H / n + px * .34, w - 44);
		});
		grime(g, w, h, w + lines[0][0].length * 17, o.grime ?? 1);
	}
];
var sheetPaper = (w, h, seed, draw, col = "#cfc8b2") => [
	"print",
	w,
	h,
	(g) => {
		fill(g, w, h, col);
		draw(g, w, h);
		const r = rnd(seed);
		for (let i = 0; i < 9; i++) {
			const q = g.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 60 + r() * 120);
			q.addColorStop(0, "rgba(70,52,26,0.14)");
			q.addColorStop(1, "rgba(70,52,26,0)");
			g.fillStyle = q;
			g.fillRect(0, 0, w, h);
		}
	}
];
var row = (c) => [
	"print",
	180,
	180,
	(g, w, h) => {
		fill(g, w, h, "#c99a16");
		g.fillStyle = "#14161a";
		fnt(g, 150, SANS);
		mid(g, c, w / 2, 142);
		grime(g, w, h, c.charCodeAt(0));
	}
];
var PORT = {
	pier: [
		"print",
		900,
		170,
		(g, w, h) => {
			fill(g, w, h, "#16324a");
			g.strokeStyle = "#b98a2a";
			g.lineWidth = 6;
			g.strokeRect(12, 12, w - 24, h - 24);
			face(g, 112, 700);
			g.fillStyle = "#e6e0cc";
			mid(g, "PIER 9", w / 2, 124);
			const r = rnd(4);
			g.fillStyle = "rgba(40,36,30,0.55)";
			for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h);
			for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1);
			for (let i = 0; i < 46; i++) g.fillRect((r() * w / 6 | 0) * 6, (r() * h / 6 | 0) * 6, 6, 6);
		}
	],
	up: plate(420, 120, "#16324a", "#e6e0cc", [["HARBOR  →"]]),
	yard: plate(1040, 120, "#c99a16", "#15150f", [["PIER 9   CONTAINER YARD"]], { frame: 7 }),
	gate: plate(420, 420, "#d9d6ca", "#1b1d1f", [
		["HARD HAT AND VEST"],
		["REPORT TO GATEHOUSE"],
		["SPEED LIMIT 10"],
		["NO PEDESTRIANS", .95]
	], {
		bar: "#1d4d84",
		head: "PORT AUTHORITY"
	}),
	army: plate(560, 360, "#d8b21c", "#14140e", [
		["MILITARY CHECKPOINT", 1],
		["STOP. ENGINES OFF.", .9],
		["STAY IN YOUR VEHICLE", .8],
		["DEADLY FORCE AUTHORIZED", .7]
	], {
		bar: "#7c1712",
		head: "RESTRICTED AREA"
	}),
	boat: sheetPaper(300, 420, 3, (g, w) => {
		g.fillStyle = "#1a1c1e";
		face(g, 46, 700);
		mid(g, "EVACUATION", w / 2, 62);
		mid(g, "BY SEA", w / 2, 108);
		g.fillRect(30, 126, w - 60, 4);
		face(g, 27, 700);
		[
			"BOATS LEAVE PIER 9",
			"DAILY 06:00 AND 18:00",
			"",
			"ONE BAG PER PERSON",
			"NO ANIMALS",
			"FEVER = NO BOARDING"
		].forEach((s, i) => mid(g, s, w / 2, 172 + i * 34));
		g.save();
		g.translate(w / 2, 360);
		g.rotate(-.16);
		g.strokeStyle = g.fillStyle = "#a11d14";
		g.lineWidth = 6;
		g.strokeRect(-118, -34, 236, 62);
		face(g, 46, 700);
		mid(g, "SUSPENDED", 0, 14);
		g.restore();
	}),
	volts: plate(300, 300, "#d8b21c", "#14140e", [
		["DANGER"],
		["11 000 V"],
		["KEEP OUT", .8]
	], {}),
	sub: plate(520, 130, "#d9d6ca", "#1b1d1f", [["SUBSTATION P9-2"]]),
	workshop: plate(760, 130, "#274a5c", "#e2ddcc", [["CRANE WORKSHOP"]]),
	office: plate(900, 120, "#20313c", "#e6e4da", [["HARBOR OFFICE"]]),
	cold: plate(820, 150, "#d3d6d2", "#1d5c8c", [["COLD STORE 2"]]),
	pump: plate(520, 120, "#d9d6ca", "#1b1d1f", [["FIRE WATER PUMPS"]]),
	shed: plate(820, 150, "#26323a", "#d6cfb8", [["TRANSIT SHED 9"]]),
	crane: plate(520, 220, "#c99a16", "#14140e", [["CRANE 9A"], ["SWL 45 T UNDER SPREADER", .55]]),
	load: plate(420, 220, "#d9d6ca", "#8a1c14", [["OVERHEAD LOADS", .9], ["DO NOT STAND UNDER", .7]], {
		bar: "#8a1c14",
		head: "WARNING"
	}),
	water: plate(420, 220, "#d9d6ca", "#1b1d1f", [["DEEP WATER", 1], ["LIFE RINGS EVERY 50 M", .7]], {
		bar: "#1d4d84",
		head: "NOTICE"
	}),
	A: row("A"),
	B: row("B"),
	C: row("C"),
	D: row("D"),
	n1: row("1"),
	n2: row("2"),
	n3: row("3"),
	n4: row("4"),
	n5: row("5"),
	chart: sheetPaper(700, 500, 8, (g, w, h) => {
		g.fillStyle = "#b9ccd0";
		g.fillRect(14, 14, w - 28, h - 28);
		g.fillStyle = "#d8caa0";
		g.beginPath();
		g.moveTo(14, 14);
		g.lineTo(w - 14, 14);
		g.lineTo(w - 14, 190);
		g.lineTo(560, 196);
		g.lineTo(552, 290);
		g.lineTo(500, 290);
		g.lineTo(500, 200);
		g.lineTo(150, 204);
		g.lineTo(146, 300);
		g.lineTo(110, 300);
		g.lineTo(108, 210);
		g.lineTo(14, 220);
		g.fill();
		g.strokeStyle = "#53646a";
		g.lineWidth = 2;
		g.stroke();
		g.fillRect(60, 410, 250, 14);
		g.fillRect(390, 410, 250, 14);
		const r = rnd(12);
		face(g, 15, 600);
		g.fillStyle = "#42565c";
		for (let i = 0; i < 70; i++) g.fillText((3 + r() * 14).toFixed(1), 20 + r() * (w - 60), 310 + r() * 170);
		for (let k = 0; k < 4; k++) {
			g.beginPath();
			g.ellipse(350, 360, 90 + k * 60, 20 + k * 16, 0, 0, 7);
			g.stroke();
		}
		g.fillStyle = "#1a2226";
		face(g, 30, 700);
		g.fillText("PIER 9 AND APPROACHES", 30, 54);
		face(g, 18, 600);
		g.fillText("SOUNDINGS IN METRES", 30, 80);
		g.fillText("BREAKWATER", 130, 402);
		g.strokeStyle = g.fillStyle = "#a11d14";
		g.lineWidth = 4;
		g.beginPath();
		g.ellipse(215, 418, 46, 26, 0, 0, 7);
		g.stroke();
		fnt(g, 22, "\"Segoe Print\", \"Comic Sans MS\", cursive", 700);
		g.fillText("what goes in here?", 270, 462);
	}),
	tides: sheetPaper(260, 360, 9, (g, w) => {
		g.fillStyle = "#1b2226";
		face(g, 28, 700);
		mid(g, "TIDE TABLE", w / 2, 40);
		face(g, 18, 600);
		for (let i = 0; i < 13; i++) {
			const r = rnd(i + 2);
			g.fillText(String(i + 9).padStart(2, "0"), 20, 76 + i * 21);
			for (let k = 0; k < 4; k++) g.fillText(`${String(k * 6 + r() * 5 | 0).padStart(2, "0")}:${String(r() * 59 | 0).padStart(2, "0")}`, 58 + k * 49, 76 + i * 21);
		}
	}),
	roster: sheetPaper(420, 300, 10, (g, w, h) => {
		g.fillStyle = "#1b2226";
		face(g, 30, 700);
		g.fillText("CRANE CREW  DAY SHIFT", 18, 42);
		g.strokeStyle = "#6a6a60";
		g.lineWidth = 1.5;
		for (let i = 0; i < 7; i++) {
			g.beginPath();
			g.moveTo(14, 62 + i * 34);
			g.lineTo(w - 14, 62 + i * 34);
			g.stroke();
		}
		face(g, 22, 600);
		[
			"OSMAN",
			"LINDQVIST",
			"PETERS",
			"ARONSEN, J.",
			"DUBOIS",
			"WARD"
		].forEach((s, i) => {
			g.fillText(s, 22, 87 + i * 34);
			g.fillText([
				"sick",
				"sick",
				"ok",
				"moved to Line 4",
				"sick",
				"?"
			][i], 230, 87 + i * 34);
		});
	}),
	halvard: sheetPaper(300, 400, 11, (g, w) => {
		g.fillStyle = "#1f4a3c";
		g.fillRect(-6, -6, w + 12, 74);
		g.fillStyle = "#e8e6da";
		face(g, 44, 700);
		mid(g, "HALVARD", w / 2, 48);
		g.fillStyle = "#1b2226";
		face(g, 24, 700);
		[
			"TEMPORARY HOLDING AREA",
			"SEALED CARGO",
			"",
			"DO NOT OPEN",
			"DO NOT LISTEN AT DOORS",
			"REPORT ANY SOUND",
			"TO YOUR SUPERVISOR"
		].forEach((s, i) => mid(g, s, w / 2, 112 + i * 38, w - 24));
	}),
	kitty: [
		"ink",
		620,
		120,
		(g, w, h) => {
			g.fillStyle = "#e8dcb8";
			face(g, 104, 700);
			mid(g, "KITTIWAKE", w / 2, 98, w - 10);
		}
	],
	home: [
		"ink",
		620,
		190,
		(g, w) => {
			g.fillStyle = "#e8dcb8";
			face(g, 104, 700);
			mid(g, "KITTIWAKE", w / 2, 92, w - 10);
			face(g, 60, 700);
			mid(g, "HARBOR TUG 4", w / 2, 166);
		}
	]
};
// src/world/portprops.js
var V$3 = (x, y, z) => new THREE.Vector3(x, y, z);
V$3(0, 1, 0);
var BOX = new THREE.BoxGeometry(1, 1, 1);
var CYL = {};
var cyl = (n) => CYL[n] || (CYL[n] = new THREE.CylinderGeometry(1, 1, 1, n, 1));
var _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _p = new THREE.Vector3();
var COLORS = [
	"red",
	"blue",
	"green",
	"gray",
	"orange",
	"teal",
	"navy",
	"cream",
	"maroon",
	"white"
];
var W = 2.438, H = 2.6, PITCH = .278, DEPTH = .036;
var CLEAR = /* @__PURE__ */ new Set(["glass", "lamp"]);
var CASTLESS = /* @__PURE__ */ new Set([
	"cast",
	"galv",
	"rubber",
	"dark",
	"tag"
]);
var KEYS = Object.keys(LINES).filter((k) => k !== "coldreach");
var pickColor = (r) => COLORS[r() * COLORS.length | 0];
var pickLine = (r, color) => {
	const l = KEYS.filter((k) => LINES[k][0].includes(color));
	return l.length ? l[r() * l.length | 0] : "tarn";
};
var PortKit = class {
	constructor(kit) {
		this.kit = kit;
		this.M = kit.M;
		this.level = kit.level;
		this.r = rng(909);
		this.sets = {};
		this._dec = {};
		for (const f of [
			"portbox",
			"portset",
			"tug"
		]) for (const m of modelFile(f) || []) (this.sets[m.part] ||= []).push(m);
		for (const list of Object.values(this.sets)) for (const m of list) if (m.mat === "skin" || m.mat === "frame" || m.mat === "inner") {
			const P = m.geo.attributes.position, N = m.geo.attributes.normal, U = m.geo.attributes.uv, k = 1 / 5.2;
			for (let i = 0; i < P.count; i++) {
				const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
				if (ay > ax && ay > az) U.setXY(i, z * k, (x + 1.3) * k);
				else if (ax >= az) U.setXY(i, z * k, y * k);
				else U.setXY(i, x * k, y * k);
			}
		}
	}
	/** a Blender part in frame f. o.mats: { name: material }; o.uvo / o.uvV shift the painted surfaces */
	part(f, name, lm = null, o = {}) {
		const m = lm ? new THREE.Matrix4().multiplyMatrices(f.m, lm) : f.m, M = this.M;
		for (const p of this.sets[name] || []) {
			const mat = o.mats?.[p.mat] || M.port[p.mat] || M.painted.gray, steel = p.mat === "skin" || p.mat === "frame" || p.mat === "inner";
			this.kit.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, {
				cast: o.cast !== false && !CLEAR.has(p.mat) && !(o.box && CASTLESS.has(p.mat)),
				keepUV: steel,
				uvOffset: o.uvo ?? 0,
				uvV: steel ? o.uvV ?? 0 : void 0
			});
		}
	}
	/** a drawing of portart.js on a side of a box, following its folds. side: 1 / -1 (x) or 0 (the door end); u, y: its middle as seen from outside; flat: smooth sides */
	_onBox(f, L, side, u, y, w, rect, o = {}) {
		const h = w * o.ar, key = [
			L,
			side,
			u,
			y,
			w,
			rect.u0,
			rect.v0
		].join(), x0 = u - w / 2, x1 = u + w / 2;
		let g = this._dec[key];
		if (!g) {
			const pr = [], a = -(L / 2 - .13), b = -a;
			if (side && !o.flat) {
				const n = Math.max(1, Math.round((b - a) / PITCH)), p = (b - a) / n;
				pr.push([a, 0]);
				for (let i = 0; i < n; i++) {
					const s = a + i * p;
					pr.push([s + p * .135, 0], [s + p * .365, DEPTH], [s + p * .635, DEPTH], [s + p * .865, 0]);
				}
				pr.push([b, 0]);
			} else pr.push([-9, 0], [9, 0]);
			const pos = [], nrm = [], uv = [], idx = [], out = (o.flat ? W / 2 - .008 : W / 2 - .01) + .004;
			for (let i = 0; i + 1 < pr.length; i++) {
				let [t0, d0] = pr[i], [t1, d1] = pr[i + 1];
				if (t1 <= x0 || t0 >= x1) continue;
				const D = (t) => d0 + (d1 - d0) * (t - t0) / (t1 - t0), ta = Math.max(t0, x0), tb = Math.min(t1, x1), da = D(ta), db = D(tb), n = pos.length / 3, l = Math.hypot(tb - ta, db - da), nz = (db - da) / l, nx = (tb - ta) / l;
				for (const [t, d] of [[ta, da], [tb, db]]) for (const v of [0, 1]) {
					const q = rect.u0 + (rect.u1 - rect.u0) * (t - x0) / w, yy = y + (v - .5) * h;
					if (side) {
						pos.push(side * (out - d), yy, -side * t);
						nrm.push(side * nx, 0, -side * nz);
					} else {
						pos.push(t, yy, .004 + (o.z || 0));
						nrm.push(0, 0, 1);
					}
					uv.push(q, rect.v0 + (rect.v1 - rect.v0) * v);
				}
				idx.push(n, n + 2, n + 3, n, n + 3, n + 1);
			}
			g = new THREE.BufferGeometry();
			g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
			g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
			g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
			g.setIndex(idx);
			this._dec[key] = g;
		}
		this.kit.gb.add(g, f.m, shipSheet(this.M).mat, 1, {
			keepUV: true,
			cast: false
		});
	}
	/** words sprayed on the side of a box that stands in frame f */
	spray(f, L, side, u, y, w, text, col) {
		const r = spray(this.M, text, col), ar = 130 / Math.min(900, 60 + text.length * 62);
		this._onBox(f, L, side, u, y, w, r, { ar });
	}
	/** a local frame: box / cyl placed in it, all merged into the static chunks */
	F(x, y, z, yaw = 0, pitch = 0, roll = 0) {
		const m = new THREE.Matrix4().compose(V$3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")), V$3(1, 1, 1)), gb = this.kit.gb;
		const put = (g, lx, ly, lz, sx, sy, sz, mat, o) => {
			_q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0));
			_l.compose(_p.set(lx, ly, lz), _q, _s.set(sx, sy, sz)).premultiply(m);
			gb.add(g, _l, mat, o.tile ?? mat.userData.tile ?? 2.4, {
				cast: o.cast !== false,
				uvOffset: o.uvo ?? 0
			});
		};
		return {
			m,
			box: (lx, ly, lz, w, h, d, mat, o = {}) => put(BOX, lx, ly, lz, w, h, d, mat, o),
			cyl: (lx, ly, lz, r, h, mat, o = {}) => put(cyl(o.seg || 14), lx, ly, lz, r, h, r, mat, o),
			world: (lx, ly, lz) => V$3(lx, ly, lz).applyMatrix4(m)
		};
	}
	/**
	* a shipping container in frame f: origin at the middle of its underside, long axis z, doors at +z.
	* o: open (doors swung back), dent, reefer, line (shipping line), ends [front, doors] shown or hidden behind a neighbour, under (seen from below), bare (no names)
	*/
	_box(f, len, color, o = {}) {
		const M = this.M, S = M.ship, r = this.r, long = len > 7, L = long ? 11.97 : len < 5.9 ? len - .03 : 5.97, short = L < 5.9 ? new THREE.Matrix4().makeScale(1, 1, L / 5.97) : null, E = new THREE.Matrix4(), at = (z, flip) => E.makeRotationY(flip ? Math.PI : 0).setPosition(0, 0, z), ends = o.ends || [true, true];
		const line = o.line || (o.reefer ? "coldreach" : pickLine(r, color)), q = {
			mats: {
				skin: S.skin[color] || S.skin.gray,
				frame: S.frame[color] || S.frame.gray
			},
			uvo: r(),
			uvV: r() < .5 ? 0 : .5,
			box: true,
			cast: !!(o.open || o.dent)
		};
		if (!this.sets.c20) {
			f.box(0, H / 2, 0, W, H, L, M.corrugated[color] || M.corrugated.gray);
			return line;
		}
		if (!q.cast) {
			const sd = o.sides || [1, -1], x = (s) => W / 2 + (sd.includes(s) ? -.07 : .03), z = (e) => L / 2 + (e ? -.08 : .03);
			this.kit.gb.caster(-x(-1), -.05, -z(ends[0]), x(1), 2.5300000000000002, z(ends[1]), f.m);
		}
		this.part(f, o.reefer ? "r40" : long ? "c40" : o.dent ? "c20d" : "c20", short, q);
		if (o.under) this.part(f, long ? "under40" : "under20", short, q);
		this.part(f, o.reefer && ends[0] ? "reef" : "front", at(-L / 2, true), q);
		if (!ends[1]) this.part(f, "front", at(L / 2, false), q);
		else if (!o.open) for (const d of [
			"doorL",
			"doorR",
			"plate"
		]) this.part(f, d, at(L / 2, false), q);
		else {
			if (!long) this.part(f, "in20", null, q);
			for (const [s, a] of [[1, o.open[0]], [-1, o.open[1]]]) {
				const m = new THREE.Matrix4().makeTranslation(s * 1.12, 0, L / 2 - .01).multiply(new THREE.Matrix4().makeRotationY(s * a)).multiply(new THREE.Matrix4().makeTranslation(-s * 1.12, 0, .01));
				this.part(f, s > 0 ? "doorL" : "doorR", m, q);
				this.part(f, s > 0 ? "backL" : "backR", m, q);
			}
		}
		if (o.bare || o.dent) return line;
		const no = 1 + (r() * 3 | 0), name = shipName(M, line), mark = shipMark(M, line, no), nw = Math.min(L - 1.3, long ? 5.6 : line === "baltara" ? 4.2 : 3.5), flat = !!o.reefer;
		for (const s of o.sides || [1, -1]) {
			this._onBox(f, L, s, long ? -1.2 : 0, 1.45, nw, name, {
				ar: 200 / 880,
				flat
			});
			this._onBox(f, L, s, L / 2 - .95, 2.28, 1.15, mark, {
				ar: 96 / 330,
				flat
			});
		}
		if (ends[1] && !o.open) {
			const g = { m: new THREE.Matrix4().multiplyMatrices(f.m, at(L / 2 - .012, false)) };
			this._onBox(g, L, 0, .54, 2.12, .8, mark, { ar: 96 / 330 });
			this._onBox(g, L, 0, .56, 1.6, .42, shipLoad(M, line), { ar: 1 });
			if (r() < .25) this._onBox(g, L, 0, -.5, 1.58, .3, shipWarn(M, r() < .5 ? "haz" : "warn"), { ar: 1 });
		}
		return line;
	}
	/** a 20 ft tank in its frame, same origin */
	tank(f, color = "blue") {
		const S = this.M.ship;
		this.part(f, "tank20", null, {
			mats: { frame: S.frame[color] },
			uvo: this.r()
		});
	}
	container(x, y, z, yaw, len = 6.06, color = null, o = {}) {
		this._box(this.F(x, y, z, yaw, o.pitch || 0, o.roll || 0), len, color || COLORS[this.r() * COLORS.length | 0], o);
		if (o.solid) {
			const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (W * c + len * s) / 2, hz = (W * s + len * c) / 2;
			this.level.addBox(V$3(x - hx, y, z - hz), V$3(x + hx, y + H, z + hz), { kind: "metal" });
		}
	}
	/** a block of boxes filling x0..x1, z0..z1, n high, lying along its longer side (or o.along). tanks: some of the top boxes are tanks */
	stack({ x0, z0, x1, z1, n, on = 0, along = null, tanks = 0, plain = false }) {
		const X = along ? along === "x" : x1 - x0 >= z1 - z0, L = X ? x1 - x0 : z1 - z0, T = X ? z1 - z0 : x1 - x0, rows = Math.max(1, Math.round(T / 2.5)), pitch = T / rows, r = this.r, N = Math.round(n - on / H);
		for (let lv = 0; lv < N; lv++) for (let q = 0; q < rows; q++) {
			let u = 0;
			while (u < L - 1) {
				const left = L - u, len = left >= 11.9 && r() < .5 ? 12 : Math.min(left, 6), t = (q + .5) * pitch, c = u + len / 2, y = on + lv * H, j = (r() - .5) * .05, flip = r() < .5;
				const yaw = (X ? Math.PI / 2 : 0) + (flip ? Math.PI : 0), f = this.F(X ? x0 + c : x0 + t + j, y, X ? z0 + t + j : z0 + c, yaw), lo = u < .1, hi = u + len > L - .1;
				const sides = rows === 1 ? [1, -1] : [1, -1].filter((s) => {
					const w = f.world(s * 1.3, 0, 0), v = X ? w.z - z0 : w.x - x0;
					return v < .25 || v > T - .25;
				});
				if (tanks && lv === N - 1 && len < 7 && r() < tanks) this.tank(f, [
					"blue",
					"gray",
					"red"
				][r() * 3 | 0]);
				else {
					const reefer = len > 7 && r() < .22;
					this._box(f, len, reefer ? "white" : pickColor(r), {
						ends: flip ? [hi, lo] : [lo, hi],
						sides,
						reefer,
						bare: plain
					});
				}
				u += len;
			}
		}
	}
	/** riveted steel plates laid over a gap: top at y */
	plates(x0, z0, x1, z1, y) {
		const M = this.M, n = Math.max(1, Math.round((x1 - x0) / 2));
		for (let i = 0; i < n; i++) {
			const w = (x1 - x0) / n;
			this.F(x0 + (i + .5) * w, y - .02 - i % 2 * .008, (z0 + z1) / 2, (this.r() - .5) * .02).box(0, 0, 0, w + .06, .03, z1 - z0 + .3, M.floorDiamond, { tile: 1 });
		}
	}
	/** a ramp zone as a mobile yard ramp: plate deck on two box girders with legs and kerbs */
	yardRamp(zn) {
		const M = this.M, r = zn.ramp, X = r.axis === "x", run = r.b - r.a, rise = r.y1 - r.y0, L = Math.hypot(run, rise), w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1, w = w1 - w0;
		const mid = (r.a + r.b) / 2, yaw = X ? run > 0 ? Math.PI / 2 : -Math.PI / 2 : run > 0 ? 0 : Math.PI, pitch = -Math.atan2(rise, Math.abs(run));
		const f = this.F(X ? mid : (w0 + w1) / 2, (r.y0 + r.y1) / 2, X ? (w0 + w1) / 2 : mid, yaw, pitch);
		f.box(0, -.03, 0, w - .1, .06, L, M.floorDiamond, { tile: 1 });
		for (const s of [-1, 1]) {
			f.box(s * (w / 2 - .1), -.2, 0, .14, .34, L, M.painted.yellow);
			f.box(s * (w / 2 - .07), .06, 0, .1, .16, L, M.hazard || M.painted.yellow);
		}
		for (let t = -L / 2 + .5; t < L / 2; t += .9) f.box(0, -.12, t, w - .3, .12, .08, M.darkSteel, { cast: false });
		for (const k of [.45, .94]) for (const s of [-1, 1]) {
			const u = r.a + run * k, t = (w0 + w1) / 2 + s * (w / 2 - .3), h = r.y0 + rise * k - .35, g = this.F(X ? u : t, 0, X ? t : u);
			g.box(0, h / 2, 0, .14, h, .14, M.darkSteel);
			g.box(0, .04, 0, .4, .08, .4, M.darkSteel);
		}
	}
	/** a ramp zone as an open steel stair: treads, stringers, handrails (colliders only for the rails) */
	steelStair(zn, o = {}) {
		const M = this.M, r = zn.ramp, X = r.axis === "x", L = this.level, w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1, w = w1 - w0, mid = (w0 + w1) / 2;
		for (const { ua, ub, y } of L.stairTreads(zn)) {
			if (y - Math.min(r.y0, r.y1) < .02) continue;
			const c = (ua + ub) / 2, d = Math.abs(ub - ua), f = this.F(X ? c : mid, y, X ? mid : c, X ? Math.PI / 2 : 0);
			f.box(0, -.02, 0, w - .1, .04, d + .03, M.floorDiamond, { tile: 1 });
			f.box(0, -.03, (r.b - r.a) * (r.y1 - r.y0) > 0 ? -d / 2 : d / 2, w - .12, .05, .02, M.painted.yellow, { cast: false });
		}
		const run = Math.abs(r.b - r.a), rise = Math.abs(r.y1 - r.y0), len = Math.hypot(run, rise), up = r.b > r.a === r.y1 > r.y0 ? 1 : -1, yaw = X ? up > 0 ? Math.PI / 2 : -Math.PI / 2 : up > 0 ? 0 : Math.PI, um = (r.a + r.b) / 2, ym = (r.y0 + r.y1) / 2;
		for (const s of [-1, 1]) {
			const t = mid + s * (w / 2 - .03), f = this.F(X ? um : t, ym, X ? t : um, yaw, -Math.atan2(rise, run));
			f.box(0, -.1, 0, .05, .28, len, M.painted.gray);
			if (o.rails === false) continue;
			f.cyl(0, 1, 0, .024, len, M.painted.yellow, {
				rx: Math.PI / 2,
				seg: 8
			});
			f.cyl(0, .52, 0, .018, len, M.painted.yellow, {
				rx: Math.PI / 2,
				seg: 6
			});
			const n = Math.max(2, Math.round(run / 1.3)), lo = Math.min(r.a, r.b);
			for (let i = 0; i <= n; i++) {
				const u = lo + run * i / n, y = r.y0 + (r.y1 - r.y0) * (u - r.a) / (r.b - r.a);
				this.F(X ? u : t, y, X ? t : u).box(0, .52, 0, .04, 1.08, .04, M.painted.yellow);
			}
			for (let i = 0; i < n; i++) {
				const a = lo + run * i / n, b = a + run / n, ya = r.y0 + (r.y1 - r.y0) * (a - r.a) / (r.b - r.a), yb = r.y0 + (r.y1 - r.y0) * (b - r.a) / (r.b - r.a), y0 = Math.min(ya, yb), y1 = Math.max(ya, yb) + 1;
				L.addBox(X ? V$3(a, y0, t - .03) : V$3(t - .03, y0, a), X ? V$3(b, y1, t + .03) : V$3(t + .03, y1, b), {
					kind: "metal",
					nav: false,
					porous: .15
				});
			}
		}
		if (Math.min(r.y0, r.y1) < .1) for (const s of [-1, 1]) {
			const u = r.y1 > r.y0 ? r.b : r.a, h = Math.max(r.y0, r.y1) - .1, t = mid + s * (w / 2 - .1), uu = u - Math.sign((r.b - r.a) * (r.y1 - r.y0)) * .1;
			this.F(X ? uu : t, 0, X ? t : uu).box(0, h / 2, 0, .12, h, .12, M.painted.gray);
		}
	}
	/** railing along a straight edge a -> b at height y, with a thin collider */
	rail(a, b, y, o = {}) {
		const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = this.F(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1])), n = Math.max(1, Math.round(L / 1.5)), mat = o.mat || M.painted.yellow;
		for (let i = 0; i <= n; i++) f.box(0, .53, i * L / n, .045, 1.06, .045, mat);
		f.cyl(0, 1.05, L / 2, .024, L, mat, {
			rx: Math.PI / 2,
			seg: 8
		});
		f.cyl(0, .55, L / 2, .018, L, mat, {
			rx: Math.PI / 2,
			seg: 6
		});
		f.box(0, .06, L / 2, .02, .12, L, mat);
		this.level.addBox(V$3(Math.min(a[0], b[0]) - .03, y, Math.min(a[1], b[1]) - .03), V$3(Math.max(a[0], b[0]) + .03, y + 1.05, Math.max(a[1], b[1]) + .03), {
			kind: "metal",
			nav: false,
			porous: .15
		});
	}
	/** flat wagon: deck top at 1.1 */
	wagon(x0, z0, x1, z1) {
		const M = this.M, L = x1 - x0, f = this.F((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.PI / 2);
		f.box(0, 1.04, 0, z1 - z0 - .1, .12, L, M.woodDark, { tile: 1.5 });
		for (const s of [-1, 1]) f.box(s * ((z1 - z0) / 2 - .1), .86, 0, .12, .34, L, M.rusty);
		f.box(0, .8, 0, .5, .3, L, M.darkSteel);
		for (const e of [-1, 1]) {
			for (const k of [-.9, .9]) {
				f.cyl(0, .46, e * (L / 2 - 2.2) + k, .06, 2, M.darkSteel, {
					rz: Math.PI / 2,
					seg: 8
				});
				for (const s of [-1, 1]) f.cyl(s * .72, .46, e * (L / 2 - 2.2) + k, .46, .12, M.rusty, {
					rz: Math.PI / 2,
					seg: 18
				});
			}
			for (const s of [-1, 1]) {
				f.box(s * .95, .5, e * (L / 2 - 2.2), .1, .25, 2.3, M.darkSteel);
				f.cyl(s * .85, .95, e * (L / 2 + .22), .2, .06, M.darkSteel, { rx: Math.PI / 2 });
				f.cyl(s * .85, .95, e * (L / 2 + .1), .07, .3, M.darkSteel, {
					rx: Math.PI / 2,
					seg: 8
				});
			}
		}
	}
	/** a pair of rails set in the ground along x or z */
	track(a, b, gauge = 1.435, mat = this.M.rusty) {
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = this.F((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]));
		for (const s of [-1, 1]) f.box(s * gauge / 2, .03, 0, .07, .07, L, mat, { cast: false });
	}
	/** the quay's edge: a concrete kerb with a steel angle, bollards, tyres on the wall. side: which way the water lies */
	quay(a, b, side, o = {}) {
		const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), f = this.F(a[0], 0, a[1], yaw), s = side;
		f.box(-s * .16, .14, L / 2, .32, .28, L, M.slabDry);
		f.box(s * .01, .2, L / 2, .05, .18, L, M.rusty, { cast: false });
		this.level.addBox(V$3(Math.min(a[0], b[0], f.world(-s * .32, 0, 0).x), 0, Math.min(a[1], b[1], f.world(-s * .32, 0, 0).z)), V$3(Math.max(a[0], b[0], f.world(-s * .32, 0, 0).x), .28, Math.max(a[1], b[1], f.world(-s * .32, 0, 0).z)), {
			kind: "concrete",
			nav: false
		});
		for (let i = 1; i < L / 3; i++) f.box(-s * .16, .141, i * 3, .325, .285, .018, M.darkSteel, { cast: false });
		let k = 0;
		for (let t = o.from ?? 4; t < L - 1; t += o.every ?? 9, k++) {
			this.part(f, "bollard", this._lm(-s * .75, 0, t, k * 1.3));
			const p = f.world(-s * .75, 0, t);
			this.level.addBox(V$3(p.x - .22, 0, p.z - .22), V$3(p.x + .22, .66, p.z + .22), {
				kind: "metal",
				nav: false
			});
			if (k % 3 === 1 && t + 3 < L) this.part(f, "ladder", this._lm(s * .02, 0, t + 3, s > 0 ? Math.PI / 2 : -Math.PI / 2), { cast: false });
			if (k % 2 === 0 && t + 1.1 < L) {
				const m = this._lm(-s * 1.15, 0, t + 1.3, k * 2.1);
				this.part(f, "coil", m, { cast: false });
				this.kit.gb.caster(-.3, 0, -.3, .3, .12, .3, m.premultiply(f.m));
			}
			if (k % 4 === 2 && t + 4.4 < L) this.part(f, "lifering", this._lm(-s * .16, .28, t + 4.4, s > 0 ? -Math.PI / 2 : Math.PI / 2));
		}
		for (let t = 1.5; t < L; t += 3) this.part(f, "tyre", this._lm(s * .02, -.12 - .16 * Math.sin(t * 2.3), t, s > 0 ? Math.PI / 2 : -Math.PI / 2), { cast: false });
	}
	_lm(x, y, z, yaw = 0, rx = 0, rz = 0, k = 1) {
		return new THREE.Matrix4().compose(V$3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, "YXZ")), V$3(k, k, k));
	}
	/** a slack rope or cable from a to b (world points), sag in metres */
	rope(a, b, sag, r = .03, mat = this.M.ropeFibre, n = 12) {
		let p = a.clone();
		for (let i = 1; i <= n; i++) {
			const t = i / n, q = a.clone().lerp(b, t);
			q.y -= sag * 4 * t * (1 - t);
			this.kit.tube(p, q, r, mat, {
				seg: 6,
				cast: r > .02
			});
			p = q;
		}
	}
	/** chain of stud links from a to b */
	chain(a, b, sag = 0, k = 1) {
		const L = a.distanceTo(b) + sag, n = Math.max(2, Math.round(L / (.4 * k))), at = (t) => {
			const q = a.clone().lerp(b, t);
			q.y -= sag * 4 * t * (1 - t);
			return q;
		}, m = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion();
		for (let i = 0; i < n; i++) {
			const p = at(i / n), q = at((i + 1) / n);
			Q.setFromUnitVectors(V$3(0, 0, 1), q.clone().sub(p).normalize());
			R.setFromAxisAngle(V$3(0, 0, 1), i % 2 ? .9 : -.67);
			m.compose(p.add(q).multiplyScalar(.5), Q.multiply(R), V$3(k, k, k));
			for (const g of this.sets.link || []) this.kit.gb.add(g.geo, m, this.M.rusty, 1.5);
		}
	}
	_solid(f, x0, y0, z0, x1, y1, z1, o = {}) {
		const P = [
			[x0, z0],
			[x1, z0],
			[x0, z1],
			[x1, z1]
		].map(([x, z]) => f.world(x, 0, z)), y = f.world(0, 0, 0).y;
		this.level.addBox(V$3(Math.min(...P.map((p) => p.x)), y + y0, Math.min(...P.map((p) => p.z))), V$3(Math.max(...P.map((p) => p.x)), y + y1, Math.max(...P.map((p) => p.z))), {
			kind: "metal",
			...o
		});
	}
	/** container truck, cab towards +z of yaw. o.load: container colour, 'tank' or null (flat deck); o.cab: 0..3 paint */
	truck(x, z, yaw, o = {}) {
		const f = this.F(x, 0, z, yaw), mats = { cab: this.M.cabs[o.cab ?? 0] };
		if (o.lamp) mats.lamp = o.lamp;
		for (const p of ["truck", "trucklamp"]) this.part(f, p, null, {
			mats,
			uvo: this.r()
		});
		const b = {
			m: new THREE.Matrix4().multiplyMatrices(f.m, this._lm(0, 1.225, -1.5, Math.PI)),
			cyl: null
		};
		b.world = (lx, ly, lz) => V$3(lx, ly, lz).applyMatrix4(b.m);
		if (o.load === "tank") this.tank(b, "gray");
		else if (o.load) this._box(b, 6, o.load, { line: o.line });
		else this.part(f, "flatdeck");
		this._solid(f, -1.3, 0, -4.6, 1.3, 3.55, 5.4);
	}
	armyTruck(x, z, yaw) {
		const f = this.F(x, 0, z, yaw);
		this.part(f, "army");
		this.part(f, "armylamp");
		this._solid(f, -1.25, 0, -3.75, 1.25, 2.95, 4.5);
	}
	forklift(x, z, yaw) {
		const f = this.F(x, 0, z, yaw);
		this.part(f, "fork");
		this.part(f, "forklamp");
		this._solid(f, -.65, 0, -1.3, .65, 2.2, 1.9);
	}
	/** a part with its own block: half sizes hx, hz, height h */
	prop(name, x, y, z, yaw, hx, hz, h, o = {}) {
		const f = this.F(x, y, z, yaw);
		this.part(f, name, null, o);
		if (hx) this._solid(f, -hx, 0, -hz, hx, h, hz, {
			decal: true,
			...o.box
		});
		return f;
	}
	/** concrete foot, corner posts, coping and downpipes along a wall from a to b (seen with a on the left), h high. gaps: [from, to] along it, where doors are */
	front(a, b, h, o = {}) {
		const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), f = this.F(a[0], 0, a[1], yaw), gaps = [...o.gaps || [], [L, L]];
		let u = 0;
		for (const [g0, g1] of gaps) {
			if (g0 - u > .05 && !o.noFoot) {
				f.box((u + g0) / 2, .28, .04, g0 - u, .56, .1, M.slabDry);
				f.box((u + g0) / 2, .57, .045, g0 - u, .03, .12, M.galvanized, { cast: false });
			}
			u = g1;
		}
		f.box(L / 2, h + .03, .02, L + .16, .09, .34, o.cap || M.galvanized);
		f.box(L / 2, h - .12, .05, L + .12, .22, .08, o.trim || M.port.dark);
		if (o.posts !== false) for (const q of [.05, L - .05]) f.box(q, h / 2, .03, .16, h, .1, o.trim || M.port.dark);
		for (const q of o.pipes || []) {
			f.cyl(q, h / 2 + .1, .13, .06, h - .3, M.galvanized, { seg: 10 });
			f.box(q, h - .28, .13, .28, .3, .22, M.galvanized);
			for (let y = 1; y < h - .5; y += 1.8) f.box(q, y, .08, .18, .04, .16, M.darkSteel, { cast: false });
			f.cyl(q, .16, .2, .06, .24, M.galvanized, {
				seg: 10,
				rx: 1.1
			});
		}
		return f;
	}
	/** steel window band in frame f: n panes of pw x ph with their sill at y; lit, broken: lists of panes */
	panes(f, u, y, n, pw, ph, o = {}) {
		const M = this.M, w = n * pw;
		f.box(u, y + ph / 2, .012, w, ph, .02, M.winBack.dark, { cast: false });
		for (let i = 0; i < n; i++) if (!(o.broken || []).includes(i)) f.box(u - w / 2 + (i + .5) * pw, y + ph / 2, .03, pw - .04, ph - .04, .008, (o.lit || []).includes(i) ? M.winLitPort ||= (() => {
			const m = M.lampOff.clone();
			m.onBeforeCompile = M.lampOff.onBeforeCompile;
			m.customProgramCacheKey = M.lampOff.customProgramCacheKey;
			m.emissive.setHex(0xd8a860);
			m.emissiveIntensity = .5;
			return m;
		})() : M.carGlass, { cast: false });
		for (let i = 0; i <= n; i++) f.box(u - w / 2 + i * pw, y + ph / 2, .05, .05, ph, .07, M.port.dark, { cast: false });
		for (const v of [
			0,
			ph * .55,
			ph
		]) f.box(u, y + v, .05, w + .05, .05, .07, M.port.dark, { cast: false });
		f.box(u, y - .05, .1, w + .2, .06, .2, M.galvanized);
	}
	/** steel door with its frame, closer and handle */
	steelDoor(f, u, y = 0, mat = this.M.painted.teal, w = 1) {
		const M = this.M, h = 2.1;
		f.box(u, y + h / 2, .03, w, h, .05, mat);
		for (const s of [-1, 1]) f.box(u + s * (w / 2 + .05), y + h / 2, .05, .1, 2.2, .12, M.port.dark);
		f.box(u, y + h + .05, .05, w + .2, .1, .12, M.port.dark);
		f.box(u - w * .38, y + 1.02, .07, .03, .14, .03, M.stainless, { cast: false });
		f.box(u - w * .38 + .06, y + 1.04, .1, .15, .025, .025, M.stainless, { cast: false });
		f.box(u, y + .15, .058, w - .06, .28, .006, M.stainless, { cast: false });
		f.box(u + .2, y + h - .12, .09, .3, .07, .06, M.port.dark, { cast: false });
		f.box(u, y + h + .32, .32, w + .5, .04, .64, M.galvanized, { rx: .12 });
		f.box(u, y + .03, .3, w + .3, .06, .5, M.slabDry);
	}
	louvre(f, u, y, w, h) {
		const M = this.M;
		f.box(u, y, .03, w, h, .05, M.plasticBlack, { cast: false });
		for (let v = -h / 2 + .06; v < h / 2; v += .11) f.box(u, y + v, .07, w - .06, .09, .015, M.galvanized, {
			rx: .6,
			cast: false
		});
		for (const s of [-1, 1]) {
			f.box(u + s * w / 2, y, .05, .06, h + .06, .1, M.galvanized);
			f.box(u, y + s * h / 2, .05, w + .06, .06, .1, M.galvanized);
		}
	}
	/** coils of razor wire along the top of a wall: drawing only, out of reach */
	wire(a, b, y) {
		const M = this.M, g = this._coil ||= new THREE.TorusGeometry(.3, .006, 3, 14), L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), m = new THREE.Matrix4(), f = this.F(a[0], y, a[1], yaw);
		for (let t = .1; t < L; t += .2) this.kit.gb.add(g, m.multiplyMatrices(f.m, this._lm(t, .28, 0, Math.PI / 2 + .35 * Math.sin(t * 3))), M.galvanized, 1, { cast: false });
		for (let t = .5; t < L; t += 2.5) for (const s of [-1, 1]) f.box(t, .24, s * .14, .03, .55, .03, M.galvanized, {
			rx: s * .5,
			cast: false
		});
	}
	/** in situ concrete wall: joints, tie holes and a worn top, on the face a -> b (a on the left) */
	wallFace(a, b, h) {
		const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), f = this.F(a[0], 0, a[1], yaw);
		for (let u = 2.4; u < L - .3; u += 2.4) f.box(u, h / 2, 0, .03, h, .012, M.darkSteel, { cast: false });
		f.box(L / 2, h + .05, -.1, L, .12, .5, M.slabDry);
		f.box(L / 2, .12, .05, L, .24, .1, M.slabDry);
		return f;
	}
	/** ship-to-shore gantry crane: legs at x0/x1 on rails z0/z1, boom out over the water to zb */
	crane(x0, x1, z0, z1, zb, o = {}) {
		const M = this.M, B = M.painted.crane, H1 = 27, xm = (x0 + x1) / 2, Ye = M.port.yellow, UP = V$3(0, 1, 0);
		const beam = (a, b, w, h, mat = B, cast = true) => {
			const d = b.clone().sub(a), L = d.length();
			d.normalize();
			const X = Math.abs(d.y) > .98 ? V$3(1, 0, 0) : new THREE.Vector3().crossVectors(UP, d).normalize(), Yy = new THREE.Vector3().crossVectors(d, X), m = new THREE.Matrix4().makeBasis(X.multiplyScalar(w), Yy.multiplyScalar(h), d.multiplyScalar(L)).setPosition(a.clone().add(b).multiplyScalar(.5));
			this.kit.gb.add(BOX, m, mat, 2.4, { cast });
		};
		const collar = (p, w, h, d) => {
			beam(V$3(p.x, p.y - h / 2, p.z), V$3(p.x, p.y + h / 2, p.z), w, d);
			for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (const q of [-1, 1]) this.kit.gb.add(cyl(6), new THREE.Matrix4().compose(V$3(p.x + sx * (w / 2 + .02), p.y + q * h * .36, p.z + (i - 1.5) * d * .24), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V$3(.035, .05, .035)), M.galvanized, 1.5, { cast: false });
		};
		const run = (a, b, side = 0) => {
			beam(a, b, .8, .05, M.galvanized);
			const d = b.clone().sub(a), L = d.length(), n = Math.round(L / 1.6), x = new THREE.Vector3().crossVectors(UP, d).normalize().multiplyScalar(.4);
			for (const s of side ? [side] : [-1, 1]) {
				const o2 = x.clone().multiplyScalar(s);
				for (const y of [.55, 1.05]) beam(a.clone().add(o2).add(V$3(0, y, 0)), b.clone().add(o2).add(V$3(0, y, 0)), .035, .035, Ye, false);
				for (let i = 0; i <= n; i++) {
					const p = a.clone().lerp(b, i / n).add(o2);
					beam(p, p.clone().add(V$3(0, 1.05, 0)), .035, .035, Ye, false);
				}
			}
		};
		for (const x of [x0, x1]) for (const z of [z0, z1]) {
			beam(V$3(x, 1.5, z), V$3(x, H1, z), 1.1, 1.1);
			this.level.addBox(V$3(x - .55, 1.2, z - .55), V$3(x + .55, 6, z + .55), { kind: "metal" });
			this.part(this.F(x, 0, z, Math.PI / 2), "bogie");
			for (const y of [
				1.75,
				9.5,
				18.2,
				26.5
			]) collar(V$3(x, y, z), 1.24, y === 9.5 ? 1.9 : .5, 1.24);
			this.level.addBox(V$3(x - 2.2, 0, z - .5), V$3(x + 2.2, 1.6, z + .5), { kind: "metal" });
			for (const q of [-1, 1]) beam(V$3(x + q * .56, 2.2, z), V$3(x + q * .56, 8.4, z), .02, .5, M.hazard || Ye, false);
		}
		for (const z of [z0, z1]) {
			beam(V$3(x0, 9.5, z), V$3(x1, 9.5, z), 1, 1.4);
			beam(V$3(x0, H1, z), V$3(x1, H1, z), 1, 1.4);
			for (const s of [-1, 1]) beam(V$3(xm + s * 1.2, 10.1, z), V$3(xm + s * (xm - x0 - .5), 17.6, z), .3, .3);
			beam(V$3(x0, 18.2, z), V$3(x1, 18.2, z), .5, .6);
		}
		for (const x of [x0, x1]) {
			beam(V$3(x, 10.2, z0), V$3(x, 26, z1), .5, .5);
			beam(V$3(x, 9.5, z0), V$3(x, 9.5, z1), .7, .9);
			beam(V$3(x, 26.8, z0), V$3(x, 26.8, z1), .7, .9);
			beam(V$3(x, 10.2, z1), V$3(x, 18.2, z0 + (z1 - z0) * .46), .34, .34);
		}
		run(V$3(x0 - .9, 10.3, z0), V$3(x0 - .9, 10.3, z1));
		this._signs?.(x0, z0, z1);
		for (let i = 0; i < 6; i++) {
			const y = 1.7 + i * 1.45, s = i % 2 ? 1 : -1, a = V$3(x1 + 1, y, z0 + s * -1.5), b = V$3(x1 + 1, y + 1.45, z0 + s * 1.5);
			beam(a, b, .7, .05, M.galvanized);
			for (const q of [-.35, .35]) {
				beam(a.clone().add(V$3(q, .95, 0)), b.clone().add(V$3(q, .95, 0)), .035, .035, Ye, false);
				beam(a.clone().add(V$3(q, -.08, 0)), b.clone().add(V$3(q, -.08, 0)), .04, .2, B, false);
			}
			beam(b.clone().add(V$3(0, 0, 0)), b.clone().add(V$3(0, 0, s * .7)), .8, .05, M.galvanized);
		}
		const zA = z0 - 9;
		for (const s of [-1, 1]) {
			const x = xm + s * 2.6;
			beam(V$3(x, 28.2, zA), V$3(x, 28.2, zb), .62, 1.7);
			for (const q of [-.84, .84]) beam(V$3(x, 28.2 + q, zA), V$3(x, 28.2 + q, zb), .86, .07);
			for (let z = zA + 1; z < zb; z += 2.2) beam(V$3(x + s * .34, 27.4, z), V$3(x + s * .34, 29, z), .08, .05, B, false);
			beam(V$3(x - s * .5, 27.42, zA), V$3(x - s * .5, 27.42, zb), .09, .12, M.rusty, false);
		}
		for (let z = zA; z <= zb; z += 5.5) {
			beam(V$3(xm - 2.6, 28.6, z), V$3(xm + 2.6, 28.6, z), .3, .5);
			if (z + 5.5 <= zb) beam(V$3(xm - 2.4, 28.9, z), V$3(xm + 2.4, 28.9, z + 5.5), .14, .14, B, false);
		}
		run(V$3(xm + 3.5, 28, zA), V$3(xm + 3.5, 28, zb - 1));
		const top = [V$3(xm - 1.2, 41, z1 - 3), V$3(xm + 1.2, 41, z1 - 3)];
		for (const s of [-1, 1]) {
			const T = V$3(xm + s * 1.2, 41, z1 - 3);
			beam(V$3(xm + s * 2.6, 28, z1), T, .7, .7);
			beam(V$3(xm + s * 2.6, 28, z0), T, .45, .45);
			for (const t of [.45, .95]) {
				const e = V$3(xm + s * 2.6, 29, z1 + (zb - z1) * t), a = V$3(xm + s * 1.3, 40.6, z1 - 3);
				for (const q of [-.16, .16]) beam(a.clone().add(V$3(q, 0, 0)), e.clone().add(V$3(q, 0, 0)), .05, .14, M.port.dark);
				beam(e.clone().add(V$3(0, -.1, 0)), e.clone().add(V$3(0, .6, 0)), .5, .5);
				for (const k of [.33, .66]) beam(a.clone().lerp(e, k).add(V$3(-.25, 0, 0)), a.clone().lerp(e, k).add(V$3(.25, 0, 0)), .14, .26, M.port.dark, false);
			}
			for (const k of [.3, .62]) beam(V$3(xm + s * 2.6, 28, z1).lerp(T, k), V$3(xm + s * 2.6, 28, z0).lerp(T, k), .22, .22);
		}
		beam(top[0], top[1], .7, .7);
		for (const k of [.3, .62]) beam(V$3(xm - 2.6, 28, z1).lerp(top[0], k), V$3(xm + 2.6, 28, z1).lerp(top[1], k), .3, .3);
		beam(V$3(xm, 41.3, z1 - 3), V$3(xm, 44, z1 - 3), .06, .06, M.galvanized, false);
		for (const sx of [-.8, .8]) this.kit.gb.add(cyl(18), new THREE.Matrix4().compose(V$3(xm + sx, 41.5, z1 - 3), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V$3(.55, .14, .55)), M.port.dark, 1.5);
		const hz = z0 - 3, k2 = this.kit;
		M.ship.skin.white;
		k2.box(xm, 29.05, hz, 4.6, 3.4, 7, M.corrugated.gray, {
			col: false,
			tile: 2.4
		});
		k2.box(xm, 32.45, hz, 4.9, .12, 7.3, B, { col: false });
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) k2.box(xm + sx * 2.3, 29.05, hz + sz * 3.5, .18, 3.4, .18, B, { col: false });
		{
			const f = this.F(xm - 2.3, 29.05, hz, -Math.PI / 2);
			this.louvre(f, -1.9, 2, 1.6, 1.2);
			this.louvre(f, 1.9, 2, 1.6, 1.2);
			const g = this.F(xm, 29.05, hz + 3.5, 0);
			this.steelDoor(g, 1.2, 0, M.painted.gray, .9);
		}
		const tz = o.trolley ?? z1 + 4, hy = o.hook ?? 14;
		const own = o.detach || ((fn) => {
			fn();
			return null;
		}), out = {
			xm,
			H1,
			tz,
			hy
		};
		out.trolley = own(() => {
			k2.box(xm, 26.95, tz, 4.5, .5, 3.4, M.port.dark, { col: false });
			for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.kit.gb.add(cyl(20), new THREE.Matrix4().compose(V$3(xm + sx * 2.1, 27.7, tz + sz * 1.3), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V$3(.32, .2, .32)), M.rusty, 1.5);
			for (const sx of [-.9, .9]) this.kit.gb.add(cyl(24), new THREE.Matrix4().compose(V$3(xm + sx, 27.4, tz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V$3(.5, .5, .5)), M.port.dark, 1.5);
			this.part(this.F(xm - 1.2, 26.7, tz - 3.1, 0), "cranecab");
		});
		out.ropes = own(() => {
			for (const sx of [-.9, .9]) for (const sz of [-.42, .42]) for (const e of [-.3, .3]) this.kit.tube(V$3(xm + sx, hy + 1.24, tz + sz + e), V$3(xm + sx, H1, tz + sz + e), .018, M.darkSteel, {
				seg: 5,
				cast: false
			});
		});
		out.spreader = own(() => this.part(this.F(xm, hy, tz, .05), "spreader"));
		if (o.load) out.load = own(() => this._box(this.F(xm, hy - 2.62, tz, Math.PI / 2 + .05), 6, o.load, {
			under: true,
			line: o.line
		}));
		if (o.detach && o.long) {
			out.arms = own(() => {
				const f = this.F(xm, hy, tz, 0);
				for (const s of [-1, 1]) {
					for (const z of [-.28, .28]) f.box(s * 4.35, .37, z, 3.3, .2, .14, M.port.yellow);
					f.box(s * 5.95, .28, 0, .14, .36, 2.4, M.port.yellow);
					for (const z of [-1.12, 1.12]) {
						f.box(s * 5.95, .08, z, .2, .16, .2, M.port.dark);
						f.cyl(s * 5.95, -.03, z, .03, .22, M.port.dark, { seg: 10 });
					}
				}
			});
			out.long = own(() => this._box(this.F(xm, hy - 2.62, tz, Math.PI / 2), 12, o.long, {
				under: true,
				line: o.line
			}));
		}
		return out;
	}
	/** the tug Kittiwake as a group of its own, afloat: { group, lamps }. K: the kit that hangs up drawings. Move the group; update(t) lets her ride the swell */
	tug(T, K, x, z, yaw, y) {
		const M = this.M, c = (tint) => this._std(tint), mats = this._tug ||= {
			...M.port,
			hull: c(2050626),
			boot: c(6168344),
			deck: c(5910566),
			cream: M.port.cream,
			ochre: c(0xb07a26),
			steel: M.stainless,
			brass: M.brass,
			lampR: M.lampRed,
			lampG: M.lampOff
		};
		const res = T.detached(this.kit.scene, () => {
			const f = this.F(0, 0, 0);
			for (const p of [
				"hull",
				"house",
				"gear",
				"mast",
				"lamps",
				"glass"
			]) this.part(f, p, null, { mats });
			for (const s of [-1, 1]) {
				const g = K.F(s * 3.02, 2.62, 9.15, s * 1.07);
				K.art(g, PORT.kitty, 0, 0, .02, 2.1, {
					id: "p_kitty",
					rx: .24
				});
			}
			K.art(K.F(0, 1.48, -11.94, Math.PI), PORT.home, 0, 0, .03, 2.6, { id: "p_home" });
		});
		const g = res.group;
		g.position.set(x, y, z);
		g.rotation.set(0, yaw, 0, "YXZ");
		res.update = (t) => {
			g.position.y = y + .05 * Math.sin(t * .9) + .03 * Math.sin(t * 1.7 + 1);
			g.rotation.z = .018 * Math.sin(t * .8 + .6);
			g.rotation.x = .008 * Math.sin(t * 1.1);
		};
		res.update(0);
		return res;
	}
	_std(tint) {
		const m = this.M.port.grey.clone();
		return this.M.paintedLike?.(tint) || m;
	}
	/** a floodlight on a bracket: stands off a wall at (x, y, z) whose outside is +z of yaw, aimed at a point. Returns { pos, dir } of its light */
	flood(x, y, z, yaw, aim, lamp) {
		const M = this.M, f = this.F(x, y, z, yaw), p = f.world(0, 0, .42), d = aim.clone().sub(p).normalize();
		f.box(0, 0, .02, .22, .3, .04, M.galvanized, { cast: false });
		f.box(0, .02, .2, .05, .05, .36, M.galvanized, { cast: false });
		f.box(0, -.1, .2, .04, .04, .38, M.galvanized, {
			rx: -.5,
			cast: false
		});
		const g = this.F(p.x, p.y, p.z, Math.atan2(d.x, d.z), Math.asin(-d.y));
		g.box(0, 0, -.09, .44, .32, .18, M.port.dark);
		for (let i = -3; i <= 3; i++) g.box(i * .055, 0, -.2, .012, .28, .06, M.port.dark, { cast: false });
		g.box(0, 0, .012, .47, .35, .025, M.galvanized, { cast: false });
		g.box(0, 0, .03, .38, .26, .012, lamp, { cast: false });
		g.box(0, .19, .08, .48, .015, .18, M.port.dark, { cast: false });
		for (const s of [-1, 1]) g.box(s * .245, 0, -.08, .015, .1, .14, M.galvanized, { cast: false });
		return {
			pos: p.clone().addScaledVector(d, .15),
			dir: d
		};
	}
	/** a tall lamp mast: returns where its light comes from */
	mast(x, z, h, yaw, lamp) {
		const M = this.M, f = this.F(x, 0, z, yaw);
		f.box(0, .3, 0, .9, .6, .9, M.slabDry);
		f.cyl(0, .63, 0, .34, .06, M.galvanized, { seg: 20 });
		for (let i = 0; i < 6; i++) f.cyl(.27 * Math.cos(i * 1.047), .69, .27 * Math.sin(i * 1.047), .025, .09, M.galvanized, {
			seg: 6,
			cast: false
		});
		for (let i = 0; i < 4; i++) {
			const a = h / 4 * i + .6, b = Math.min(h - .3, h / 4 * (i + 1) + .75);
			f.cyl(0, (a + b) / 2, 0, .2 - i * .03, b - a, M.galvanized, { seg: 14 });
		}
		f.box(0, 1.1, .2, .2, .5, .06, M.port.grey, { cast: false });
		for (let y = 2.6; y < h - .4; y += .45) f.box(0, y, -.22, .34, .03, .03, M.galvanized, { cast: false });
		for (const q of [-.17, .17]) f.box(q, h / 2 + 1, -.24, .03, h - 3, .03, M.galvanized, { cast: false });
		for (const p of ["masthead", "mastlamp"]) this.part(f, p, this._lm(0, h, .12), lamp ? { mats: { lamp } } : {});
		this.level.addBox(V$3(x - .45, 0, z - .45), V$3(x + .45, 3, z + .45), { kind: "metal" });
		return f.world(0, h - .3, .5);
	}
};
// src/maps/pier9/horizon.js
var V$2 = (x, y, z) => new THREE.Vector3(x, y, z), PI$2 = Math.PI;
function horizon(kit, T, P, blink) {
	const M = kit.M, r = rng(77);
	const win = (() => {
		const c = document.createElement("canvas");
		c.width = c.height = 256;
		const g = c.getContext("2d");
		g.fillStyle = "#6d6c67";
		g.fillRect(0, 0, 256, 256);
		for (let j = 0; j < 8; j++) {
			g.fillStyle = "#5a5955";
			g.fillRect(0, j * 32, 256, 4);
			for (let i = 0; i < 8; i++) {
				const k = r();
				g.fillStyle = k < .06 ? "#a98f5c" : k < .2 ? "#4a4f52" : "#23282b";
				g.fillRect(i * 32 + 7, j * 32 + 9, 18, 17);
			}
		}
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.anisotropy = 4;
		return new THREE.MeshStandardMaterial({
			map: t,
			roughness: .9,
			metalness: 0
		});
	})();
	const mat = (c) => new THREE.MeshStandardMaterial({
		color: c,
		roughness: .85,
		metalness: 0
	}), dark = mat(3883075), hull = mat(3810850), white = mat(0xb9bab4), steel = mat(3426650), rock = mat(4145213), cols = COLORS.map((k) => M.ship.skin[k].color?.getHex?.() && M.ship.skin[k]);
	T.detached(kit.scene, () => {
		const B = (x, y, z, w, h, d, m, rot = 0, tile = 1) => kit.box(x, y, z, w, h, d, m, {
			col: false,
			cast: false,
			rot,
			tile
		});
		for (let i = 0; i < 34; i++) {
			const a = PI$2 * (.92 + 1.16 * (i + r() * .7) / 34), near = i % 2, R = near ? 118 + r() * 24 : 160 + r() * 40, x = 75 + Math.cos(a) * R * 1.12, z = 62 + Math.sin(a) * R, h = (near ? 15 : 26) + r() * r() * 52, w = 13 + r() * 14, d = 12 + r() * 12;
			B(x, -2, z, w, h, d, win, 0, 26);
			B(x, h - 2, z, w * .4, 3, d * .5, dark);
			if (r() < .4) B(x + w * .2, h - 2, z, .3, 9, .3, dark);
		}
		const crane = (x, z, yaw, k = 1) => {
			const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], b = (u, y, v, w, h, d) => {
				const [X, Z] = at(u, v);
				B(X, y, Z, w * k, h * k, d * k, steel, yaw);
			};
			for (const u of [-8, 8]) for (const v of [-7.5, 7.5]) b(u * k, -1, v * k, 1.2, 28, 1.2);
			for (const v of [-7.5, 7.5]) {
				b(0, 9 * k, v * k, 16, 1.4, 1);
				b(0, 26 * k, v * k, 16, 1.4, 1);
			}
			b(0, 27 * k, 12 * k, 5.5, 1.8, 62);
			for (const u of [-1.5, 1.5]) {
				const [X0, Z0] = at(u * k, 5 * k), [X1, Z1] = at(u * k, 38 * k);
				kit.tube(V$2(X0, 42 * k, Z0), V$2(X1, 28.5 * k, Z1), .18, steel, {
					seg: 4,
					cast: false
				});
			}
			b(0, 27 * k, 5 * k, 2.4, 15, 1.2);
		};
		crane(214, 92, .1);
		crane(254, 92, .1);
		crane(-62, 86, -.05);
		B(232, -3, 88, 130, 4, 46, rock);
		B(-70, -3, 84, 120, 4, 36, rock);
		for (let i = 0; i < 26; i++) {
			const x = 176 + i % 9 * 12.6, z = 84 - (i / 9 | 0) * 5;
			for (let k = 0; k < 1 + r() * 3; k++) B(x, 1 + k * 2.6, z, 12, 2.55, 2.4, cols[r() * cols.length | 0] || dark, 0, 5.2);
		}
		for (let i = 0; i < 46; i++) B(-90 + i * 6.2, -4, 226 + Math.sin(i * 1.7) * 1.5, 7.5, 5.2 + r() * 1.4, 9 + r() * 3, rock, r() * .5);
		{
			const f = P.F(196, 0, 227);
			f.cyl(0, 2, 0, 5, 6, rock, {
				cast: false,
				seg: 18
			});
			f.cyl(0, 11, 0, 2.1, 16, white, {
				cast: false,
				seg: 20
			});
			f.cyl(0, 11, 0, 2.15, 3.4, M.port.red, {
				cast: false,
				seg: 20
			});
			f.cyl(0, 19.4, 0, 2.9, .4, dark, {
				cast: false,
				seg: 20
			});
			f.cyl(0, 20.8, 0, 1.4, 2.4, dark, {
				cast: false,
				seg: 12
			});
			f.cyl(0, 20.9, 0, 1.5, 1.5, blink(M.lampWhite, 7.5, 1.1, 5), {
				cast: false,
				seg: 16
			});
			f.cyl(0, 22.3, 0, 1.7, .6, M.port.red, {
				cast: false,
				seg: 12
			});
		}
		const ship = new THREE.Shape([
			[-58, -6],
			[-58, 7],
			[-40, 7],
			[-38, 5],
			[44, 5],
			[48, 8],
			[62, 9],
			[53, -6]
		].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(ship, {
			depth: 17,
			bevelEnabled: false
		}).translate(0, 0, -8.5), f = P.F(66, 0, 192, .24, 0, .022);
		kit.gb.add(g, f.m, hull, 8, { cast: false });
		f.box(-48, 15, 0, 9, 17, 15, white, { cast: false });
		f.box(-48, 24, 0, 6, 3, 19, white, { cast: false });
		f.box(-43.4, 24.2, 0, .1, 1.3, 18, dark, { cast: false });
		for (let y = 10; y < 23; y += 2.8) f.box(-43.4, y, 0, .1, .8, 12, dark, { cast: false });
		f.box(-54, 17, 0, 4, 9, 5, M.port.red, { cast: false });
		f.cyl(-48, 30, 0, .3, 9, dark, {
			cast: false,
			seg: 6
		});
		f.cyl(56, 13, 0, .3, 8, dark, {
			cast: false,
			seg: 6
		});
		for (let i = 0; i < 6; i++) for (let q = -3; q < 3; q++) for (let k = 0; k < 1 + (i * 7 + q * 3 + 30) % 4; k++) if (r() < .9) f.box(-31 + i * 13, 6.3 + k * 2.6, q * 2.6 + 1.3, 12, 2.55, 2.4, cols[r() * cols.length | 0] || dark, {
			cast: false,
			tile: 5.2
		});
	}).group.traverse((o) => {
		if (o.isMesh) o.castShadow = o.receiveShadow = false;
	});
}
// src/maps/pier9/events.js
var V$1 = (x, y, z) => new THREE.Vector3(x, y, z), PI$1 = Math.PI;
var ease = (a, b, t) => {
	const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
	return k * k * (3 - 2 * k);
};
var PIER = 101.4;
function setPieces(kit, { crane, chain, own, P, K, T, M }) {
	const L = kit.level, E = L.events ||= {};
	E.crane = craneEvent(kit, crane);
	E.chain = chainEvent(kit, chain);
	E.flare = flareEvent(kit);
	L.tug = new Tug(kit, P.tug(T, K, 91.3, 114.5, PI$1, SEA.y));
	E.tug = (on, now, audio, g) => {
		if (!on) L.tug.hide();
		else if (now) L.tug.moor();
		else L.tug.arrive(44, audio, g);
	};
	const door = own(() => seaDoor(kit, P));
	door.visible = false;
	L.seaDoor = door;
	if (typeof location !== "undefined" && new URLSearchParams(location.search).has("tug")) L.tug.moor();
}
function craneEvent(kit, C) {
	const L = kit.level, G = {
		z: C.tz,
		y: C.hy
	}, x = 101;
	let t = -1, box = null, held = true, audio = null, said = 0;
	const pose = (z, hook, loaded, mission) => {
		G.z = z;
		G.y = hook;
		const dz = z - C.tz, dy = hook - C.hy, s = (C.H1 - hook - 1.24) / (C.H1 - C.hy - 1.24);
		C.trolley.position.z = C.ropes.position.z = C.spreader.position.z = C.arms.position.z = dz;
		C.ropes.scale.y = s;
		C.ropes.position.y = C.H1 * (1 - s);
		C.spreader.position.y = C.arms.position.y = dy;
		C.load.visible = !mission;
		C.long.visible = C.arms.visible = !!mission;
		if (mission) C.long.position.set(0, loaded ? dy : -(C.hy - 2.62), loaded ? dz : PIER - C.tz);
	};
	const shut = (on) => {
		if (on === !!box) return;
		if (on) box = L.addBox(V$1(94.9, 0, 100.18), V$1(107.1, 2.6, 102.62), {
			kind: "metal",
			nav: false
		});
		else {
			L.removeBox(box);
			box = null;
		}
		L.setSealed(96, 100, 105, 102, on);
	};
	const f = (on, now, a) => {
		audio = a;
		said = 0;
		held = false;
		t = -1;
		if (!on) {
			shut(true);
			pose(C.tz, C.hy, false, true);
		} else if (now) {
			shut(false);
			pose(PIER, 16, true, true);
			held = true;
		} else {
			t = 0;
			audio?.play("machine", {
				x,
				y: 20,
				z: 90
			}, {
				vol: 1.1,
				ref: 14,
				occlude: false
			});
		}
	};
	f.rest = () => {
		t = -1;
		shut(false);
		pose(C.tz, C.hy, true, false);
	};
	const cue = (n, at, fn) => {
		if (said === n && t >= at) {
			said++;
			fn();
		}
	};
	kit.dynamic.push({ update(dt, time) {
		if (t < 0) {
			if (held) {
				const q = .012 * Math.sin(time * .6);
				C.long.rotation.z = 0;
				C.long.position.x = C.arms.position.x = C.spreader.position.x = q * 6;
			}
			return;
		}
		t += dt;
		const z = C.tz + (PIER - C.tz) * ease(0, 6, t), down = ease(6, 11.5, t), up = ease(13, 25, t), hook = C.hy + (2.62 - C.hy) * down + (16 - 2.62) * up;
		pose(z, hook, t > 12.6, true);
		if (up > .16) shut(false);
		cue(0, 6, () => audio?.play("machine", {
			x,
			y: 16,
			z: PIER
		}, {
			vol: 1.1,
			ref: 14,
			occlude: false
		}));
		cue(1, 11.5, () => audio?.play("clunk", {
			x,
			y: 3,
			z: PIER
		}, {
			vol: 1.2,
			ref: 14,
			occlude: false
		}));
		cue(2, 13, () => {
			audio?.play("machine", {
				x,
				y: 8,
				z: PIER
			}, {
				vol: 1.2,
				ref: 14,
				occlude: false,
				rate: .85
			});
			audio?.play("clunk", {
				x,
				y: 3,
				z: PIER
			}, {
				vol: 1,
				ref: 12,
				occlude: false,
				rate: .7
			});
		});
		cue(3, 19, () => audio?.play("machine", {
			x,
			y: 14,
			z: PIER
		}, {
			vol: .9,
			ref: 14,
			occlude: false,
			rate: .9
		}));
		if (t > 26) {
			t = -1;
			held = true;
		}
	} });
	f.rest();
	return f;
}
/** the storm chain: slack off, and its own weight takes it down, from the winch outwards */
function chainEvent(kit, g) {
	let k = 0, to = 0, audio = null, n = 0;
	const f = (on, now, a) => {
		audio = a;
		to = on ? 1 : 0;
		n = 0;
		if (now) k = to;
	};
	f.rest = () => f(false, true);
	kit.dynamic.push({ update(dt, t) {
		if (k !== to) {
			k = to > k ? Math.min(to, k + dt / 9) : to;
			if (Math.floor(k * 6) >= n) {
				n++;
				audio?.play(n % 2 ? "clunk" : "machine", {
					x: 22.5,
					y: 1,
					z: 130
				}, {
					vol: .9,
					ref: 6,
					rate: .8 + n * .03
				});
			}
		}
		const e = k * k;
		g.position.y = .05 * Math.sin(t * .9) * (1 - k) - 4.2 * e;
		g.rotation.z = -.02 * Math.sin(k * PI$1);
		g.visible = k < .999;
	} });
	return f;
}
/** a red parachute flare: up in three seconds, then it hangs over the harbor for most of a minute and paints it red */
function flareEvent(kit) {
	let t = -1, g = null, smoke = 0;
	const p = V$1(0, 0, 0), from = V$1(101, 1.7, 133.6), red = new THREE.Color(1, .13, .05), white = new THREE.Color();
	const stop = () => {
		if (t >= 0 && g) {
			g.world.moon.color.copy(white);
			g.world.moon.intensity = g.world.storm?.moon0 ?? g.world.moon.intensity;
		}
		t = -1;
	};
	const f = (on, now, audio, game) => {
		stop();
		if (!on || now || !game) return;
		g = game;
		white.copy(g.world.moon.color);
		{
			const a = g.player.yaw;
			from.set(g.player.pos.x - Math.sin(a) * .45 + Math.cos(a) * .1, g.player.pos.y + 1.92, g.player.pos.z - Math.cos(a) * .45 - Math.sin(a) * .1);
		}
		t = 0;
		audio?.play("shot_launcher", null, {
			vol: 1,
			rate: 1.25
		});
		audio?.play("flare", null, {
			vol: .9,
			rateVar: 0
		});
		g.fx.add.emit({
			pos: from.clone(),
			life: .12,
			size: .5,
			color: [
				1,
				.3,
				.12
			],
			glow: 9
		});
	};
	f.rest = stop;
	kit.dynamic.push({ update(dt) {
		if (t < 0) return;
		t += dt;
		const up = Math.min(1, t / 3.1), h = 78 * (1 - (1 - up) ** 2.2), d = Math.max(0, t - 3.1);
		p.set(from.x - 3 * up + d * .9 + Math.sin(d * .8) * .8, from.y + h - d * 1.1, from.z + 22 * up + d * .5);
		const q = (t < 2.6 ? .25 : Math.min(1, (t - 2.6) / .25) * Math.min(1, Math.max(0, (52 - t) / 5))) * (.88 + .12 * Math.sin(t * 31) * Math.sin(t * 17));
		g.fx.add.emit({
			pos: p.clone(),
			life: .09,
			size: (t < 2.6 ? .8 : 11) * (.9 + Math.random() * .2),
			color: [
				1,
				.14,
				.05
			],
			glow: (t < 2.6 ? 10 : 2.6) * q
		});
		if (t > 2.6) g.fx.add.emit({
			pos: p.clone(),
			life: .09,
			size: 3.4 * (.9 + Math.random() * .2),
			color: [
				1,
				.2,
				.08
			],
			glow: 12 * q
		});
		if (t > 2.6) g.fx.add.emit({
			pos: p.clone(),
			life: .09,
			size: 1.3,
			color: [
				1,
				.66,
				.5
			],
			glow: 20 * q
		});
		if ((smoke -= dt) <= 0) {
			smoke = t < 3.1 ? .025 : .11;
			g.fx.lit.emit({
				pos: p.clone(),
				vel: V$1(.5, t < 3.1 ? 1 : .9, .3),
				life: t < 3.1 ? 6 : 7,
				size: t < 3.1 ? .5 : 1.1,
				grow: 1.3,
				color: [
					.66,
					.32,
					.28
				],
				alpha: .5,
				drag: .4,
				fade: 2
			});
		}
		if (t > 2.6 && Math.random() < dt * 14) g.fx.add.emit({
			pos: p.clone(),
			vel: V$1(Math.random() - .5, -1, Math.random() - .5),
			life: 1.3,
			size: .09,
			color: [
				1,
				.3,
				.1
			],
			glow: 9,
			grav: 5
		});
		const w = g.world, k = t < 2.6 ? 0 : q;
		w.moon.color.copy(white).lerp(red, k * .92);
		w.moon.intensity = (w.storm?.moon0 ?? .34) * (1 + 3.4 * k);
		if (t > 52) stop();
	} });
	return f;
}
/** the Kittiwake: hidden, sailing in through the harbor mouth, alongside, or out at sea with you on board (Mission._sail) */
var Tug = class {
	constructor(kit, res) {
		this.res = res;
		this.group = res.group;
		this.group.name = "kittiwake";
		this.t = 0;
		this.state = "away";
		this.speed = 0;
		this.group.visible = false;
		this.foam = 0;
		this._p = V$1(0, 0, 0);
		this.way = new THREE.CatmullRomCurve3([
			[-34, 178],
			[6, 166],
			[44, 148],
			[70, 136],
			[86, 128],
			[91.3, 120],
			[91.3, 114.5]
		].map(([x, z]) => V$1(x, 0, z)), false, "centripetal");
		this.box = null;
		this.level = kit.level;
		kit.dynamic.push(this);
	}
	hide() {
		this.state = "away";
		this.group.visible = false;
		this.speed = 0;
		this._engine(false);
	}
	moor() {
		this.state = "moored";
		this.group.visible = true;
		this.speed = 0;
		this.place(91.3, 114.5, PI$1);
	}
	arrive(T, audio, g) {
		this.state = "coming";
		this.T = T;
		this.k = 0;
		this.g = g;
		this.audio = audio;
		this.group.visible = true;
		audio?.play("horn", {
			x: 60,
			y: 6,
			z: 140
		}, {
			vol: 1.5,
			ref: 30,
			occlude: false,
			rateVar: 0
		});
		this._horn = 0;
	}
	place(x, z, yaw) {
		const G = this.group;
		G.position.x = x;
		G.position.z = z;
		G.rotation.y = yaw;
	}
	/** height of her deck over the waterline at z (sheer() in tools/blender/tug.py) */
	deck(z) {
		const t = z > -3 ? (z + 3) / 15 : (-3 - z) / 9;
		return 1.15 + (z > -3 ? 1.55 : .25) * t * t;
	}
	/** a point of the boat in the world: x to port with the bow on +z, y over the waterline */
	at(x, y, z, out) {
		this.group.updateMatrix();
		return out.set(x, y, z).applyMatrix4(this.group.matrix);
	}
	_engine(on) {
		if (!on) {
			if (this._snd) {
				try {
					this._snd.src.stop();
				} catch {}
				this._snd = null;
			}
			return;
		}
		const a = this.audio, P = this.group.position;
		if (!a?.ready) return;
		if (!this._snd) {
			this._snd = a.play("tugEngine", {
				x: P.x,
				y: 2,
				z: P.z
			}, {
				loop: true,
				vol: .9,
				ref: 9,
				occlude: false,
				rateVar: 0
			});
			if (this._snd) this._snd.ambient = true;
		}
		const p = this._snd?.panner;
		if (p?.positionX) {
			p.positionX.value = P.x;
			p.positionY.value = P.y + 2;
			p.positionZ.value = P.z;
		}
	}
	update(dt, time) {
		if (this.state === "away") return;
		this.t += dt;
		this.res.update(this.t);
		if (this.state === "coming") {
			const k0 = this.k;
			this.k = Math.min(1, k0 + dt / this.T);
			const u = this.k * (2 - this.k), p = this.way.getPointAt(u), d = this.way.getTangentAt(Math.min(.999, u)), yaw = Math.atan2(d.x, d.z), e = ease(.9, 1, u);
			let a = PI$1 - yaw;
			while (a > PI$1) a -= 2 * PI$1;
			while (a < -PI$1) a += 2 * PI$1;
			this.place(p.x, p.z, yaw + a * e);
			this.speed = 2 * (1 - this.k) * this.way.getLength() / this.T;
			if (!this._horn && this.k > .72) {
				this._horn = 1;
				this.audio?.play("horn", {
					x: p.x,
					y: 6,
					z: p.z
				}, {
					vol: 1.3,
					ref: 24,
					occlude: false,
					rateVar: 0
				});
			}
			if (this.k >= 1) {
				this.state = "moored";
				this.speed = 0;
				this.audio?.play("clunk", {
					x: 95,
					y: 1,
					z: 114
				}, {
					vol: 1,
					ref: 8
				});
			}
		}
		if (this.g) this._engine(true);
		if (this.g && this.speed > .6 && (this.foam -= dt) <= 0) {
			this.foam = .13;
			const k = Math.min(2.6, this.speed * .42);
			for (const s of [-1, 1]) {
				const q = this.at(s * 2.6, 0, 8.6, this._p);
				this.g.fx.splash(q.x, SEA.y + .05, q.z, k * .7);
			}
			const q = this.at((Math.random() - .5) * 4, 0, -12.6, this._p);
			this.g.fx.splash(q.x, SEA.y + .05, q.z, k);
		}
	}
};
/** the way down: Halvard's door at the water's edge, in a concrete block between the stones of the outer breakwater */
function seaDoor(kit, P) {
	const M = kit.M, f = P.F(-30, 0, 219, PI$1);
	f.box(0, 1.2, -4.5, 15, 10.5, 9, M.slabDry, {
		cast: false,
		tile: 3
	});
	f.box(0, 6.6, -4.2, 15.6, .5, 9.4, M.slabDry, {
		cast: false,
		tile: 3
	});
	for (const s of [-1, 1]) {
		f.box(s * 5.4, 1.2, 1.3, 1.1, 8.6, 2.6, M.slabDry, {
			cast: false,
			tile: 3
		});
		f.box(s * 7, -.6, .6, 2.2, 3.4, 2.4, M.slabDry, {
			cast: false,
			tile: 3,
			rx: .1
		});
		for (let i = 0; i < 4; i++) f.box(s * 5.4, -1.3 + i * .55, 2.66, .5, .3, .14, M.plasticBlack, { cast: false });
	}
	f.box(0, 5, 1.3, 11.9, 1, 2.6, M.slabDry, {
		cast: false,
		tile: 3
	});
	f.box(0, -1.35, 1.6, 10, 1.1, 3.2, M.slabDry, {
		cast: false,
		tile: 3
	});
	f.box(0, 1.85, .06, 9.7, 5.3, .1, M.port.dark, { cast: false });
	for (const s of [-1, 1]) {
		f.box(s * 2.2, 1.55, .3, 4.3, 4.6, .4, M.port.grey, { cast: false });
		for (const y of [
			-.3,
			1.55,
			3.4
		]) f.box(s * 2.2, y, .55, 4.2, .28, .14, M.galvanized, { cast: false });
		for (const q of [
			.35,
			2.2,
			4.05
		]) f.box(s * q, 1.55, .53, .22, 4.5, .1, M.galvanized, { cast: false });
		for (const y of [.1, 2.9]) f.cyl(s * 4.5, y, .5, .2, .8, M.port.dark, {
			seg: 16,
			cast: false
		});
		f.box(s * 4.75, 4.15, 1.1, .34, .2, .3, M.port.dark, { cast: false });
		f.box(s * 4.75, 4, 1.1, .26, .14, .22, M.lampRed, { cast: false });
	}
	f.cyl(0, 1.5, .72, .62, .12, M.port.dark, {
		rx: PI$1 / 2,
		seg: 28,
		cast: false
	});
	for (let i = 0; i < 3; i++) f.box(0, 1.5, .82, 1.2, .07, .07, M.galvanized, {
		rz: i * PI$1 / 3,
		cast: false
	});
	kit.sign(-30, 5, 216.38, PI$1, "HALVARD BIOTECH\nMARINE ACCESS 2 — AUTHORISED VESSELS ONLY", {
		bg: "#d9d6cb",
		fg: "#20262a",
		pw: 5.2,
		ph: .72,
		w: 1024,
		h: 142,
		size: 46
	});
	f.box(0, 7.4, -1, .12, 1.4, .12, M.galvanized, { cast: false });
	f.cyl(0, 8.15, -1, .16, .24, M.lampRed, {
		seg: 14,
		cast: false
	});
}
// src/maps/pier9/dress.js
var V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
function dressPier9(kit, lights) {
	const M = kit.M, P = new PortKit(kit), K = new MetroKit(kit), T = new TownKit(kit), Z = kit.level.map.zones, zn = (k) => Z.find((q) => q.key === k);
	for (const [k, m] of Object.entries({
		laminate: M.plasticCream,
		scrubs: M.fabric,
		plasticBlue: M.painted.blue,
		steel: M.galvanized,
		linen: M.fabric,
		ivBag: M.plasticCream,
		ivLine: M.plasticCream,
		coping: M.galvanized,
		hvac: M.port.cream,
		hvacDark: M.port.dark,
		finCoil: M.darkSteel
	})) M[k] ||= m;
	/** a sign from portart.js on a wall: w wide, +z of yaw is out; o.back: a steel plate behind it */
	const sign = (key, x, y, z, yaw, w, o = {}) => {
		const f = K.F(x, y, z, yaw), h = w * PORT[key][2] / PORT[key][1];
		if (o.back !== false) f.box(0, 0, .015, w + .03, h + .03, .03, M.galvanized, { cast: false });
		K.art(f, PORT[key], 0, 0, .034, w, { id: "p_" + key });
	};
	/** a navigation light: one flash of `on` seconds every `per`, on a battery of its own */
	const blink = (base, per, on, k = 1, at = per * .37) => {
		const m = base.clone();
		m.name = "blink";
		kit.dynamic.push({ update(dt, t) {
			const q = (t + at) % per;
			m.emissiveIntensity = base.emissiveIntensity * k * (.015 + (q < on ? Math.min(1, q / .12) * Math.min(1, (on - q) / .25) : 0));
		} });
		return m;
	};
	const paper = (key, x, y, z, yaw, w, tilt = .02) => K.art(K.F(x, y, z, yaw), PORT[key], 0, 0, .012, w, {
		id: "p_" + key,
		rz: tilt
	});
	STACKS.forEach((s, i) => {
		if (!s.wreck) P.stack({
			...s,
			tanks: i % 4 === 1 ? .45 : 0
		});
	});
	for (const t of TOPS) if (!t.wreck) P.stack(t);
	P.container(56.6, 0, 46.5, .03, 6.06, "maroon");
	P.container(54.9, .05, 46.3, -.06, 6.06, "gray", { roll: .14 });
	P.plates(54, 44, 58, 49, C);
	P.container(72.9, 0, 46.3, -.04, 6.06, "orange");
	P.container(71, 0, 46.6, .05, 6.06, "navy", { roll: -.06 });
	P.plates(70, 44, 74, 49, C);
	P.container(87.3, 0, 46.6, .05, 6.06, "blue");
	P.container(89.1, .05, 46.3, -.07, 6.06, "green", { roll: .2 });
	P.container(88.1, 2.62, 46.5, .3, 6.06, "red", {
		roll: .07,
		pitch: .05
	});
	P.container(72.8, 0, 69.5, .04, 6.06, "cream");
	P.container(70.95, 0, 69.5, -.03, 6.06, "red");
	P.plates(70, 67, 74, 72, C);
	P.yardRamp(zn("ramp"));
	P.rail([74, 41], [77, 41], C);
	P.rail([74, 41], [74, 44], C);
	P.steelStair(zn("stairB"));
	P.steelStair(zn("stairD1"));
	P.steelStair(zn("stairD2"));
	P.rail([86, 69], [89, 69], C);
	P.rail([89, 69], [89, 70], C);
	P.rail([89, 72], [89, 74], C);
	P.rail([86, 74], [89, 74], C);
	P.rail([74, 72], [78, 72], 2 * C);
	P.rail([78, 72], [78, 74], 2 * C);
	P.rail([78, 74], [81, 74], 2 * C);
	kit.box(79.5, 0, 73, 2.9, 2 * C - .08, 1.9, M.port.grey, { tile: 3 });
	P.plates(78, 72, 81, 74, 2 * C);
	P.rail([86, 67], [86, 69], 2 * C);
	{
		const f = P.F(79.5, 0, 73.95, 0);
		for (const u of [
			-.95,
			0,
			.95
		]) {
			P.louvre(f, u, 1, .7, .9);
			f.box(u, 2.9, .01, .86, 2.2, .03, M.port.grey);
			f.box(u + .32, 2.9, .04, .03, .22, .03, M.stainless, { cast: false });
		}
		sign("volts", 79.5, 4.5, 73.96, 0, .5);
	}
	P.prop("desk", 78, 2 * C, 70.9, 0, .95, .38, 1.1);
	for (const [x, z] of [
		[76.2, 69.6],
		[79.8, 69.6],
		[76.2, 71.5],
		[79.8, 71.5]
	]) {
		kit.box(x, 2 * C, z, .08, 2.5, .08, M.galvanized, { col: false });
		kit.box(x, 2 * C, z, .24, .02, .24, M.galvanized, {
			col: false,
			cast: false
		});
	}
	kit.box(78, 2 * C + 2.5, 70.5, 4.2, .08, 2.6, M.corrugated.gray, {
		rot: {
			x: .08,
			y: 0,
			z: 0
		},
		col: false,
		tile: 2.4
	});
	for (const z of [69.6, 71.5]) kit.box(78, 2 * C + 2.38, z, 4, .1, .06, M.galvanized, { col: false });
	sign("crane", 78, 2 * C + 2.1, 69.57, PI, 1.5);
	kit.chair(77.2, 69.3, .4, true);
	const red = (x, y, z, top) => {
		lights.add("emergency", V(x, y, z), {});
		const f = K.F(x, top, z);
		f.cyl(0, -.03, 0, .11, .06, M.port.dark, { seg: 18 });
		f.cyl(0, -.12, 0, .075, .13, M.lampRed, {
			seg: 16,
			cast: false
		});
		for (let i = 0; i < 6; i++) {
			const a = i * PI / 3;
			f.tube(V(Math.cos(a) * .1, -.05, Math.sin(a) * .1), V(Math.cos(a) * .085, -.21, Math.sin(a) * .085), .005, M.galvanized, {
				seg: 5,
				cast: false
			});
		}
		f.ring(0, -.21, 0, .085, .005, M.galvanized, {
			rx: PI / 2,
			ry: 0
		});
	};
	red(12, 1.1, 10.4, 1.6);
	red(30.5, 1.1, 17, 1.6);
	K.tube(22, 1.6, 15, lights, { flicker: 1 });
	K.tube(35.5, 3.2, 12.5, lights, {});
	terminal(kit, K, P, sign, paper);
	T.chainlink([50, 4.2], [60, 4.2], { wire: true });
	for (const [x, z, y] of [
		[
			52,
			9.5,
			0
		],
		[
			58,
			9.5,
			0
		],
		[
			48,
			23,
			PI / 2
		],
		[
			64,
			22,
			PI / 2
		],
		[
			54.6,
			27.5,
			.3
		],
		[
			60.5,
			18.5,
			.1
		],
		[
			47.5,
			13.2,
			0
		]
	]) T.jersey(x, z, y);
	T.sandbags([57, 21], [61, 21]);
	T.sandbags([57, 21], [57, 24]);
	T.sandbags([45, 17], [48.5, 17]);
	P.armyTruck(64, 26.6, PI / 2);
	P.armyTruck(44.5, 24.5, 0);
	kit.dynamic.push(new Fire(kit.scene, lights, [[
		44.5,
		1.72,
		28.1,
		.55,
		1.7
	], [
		44.9,
		.05,
		29.3,
		.4,
		.8
	]], {
		smoke: 18,
		wind: [5, 3],
		dense: .75,
		puffs: 4,
		light: {
			pos: [
				44.6,
				2.6,
				29.6
			],
			intensity: 240,
			range: 15
		}
	}));
	kit.crate(50.4, 27.6, 1.1, .2);
	kit.crate(51.5, 28.3, .9, .5);
	kit.boxStack(42, 15.5, 0, 0, 3);
	{
		const a = T.lightTower(69.5, 23.5, 0, 2.6);
		lights.add("mast", a.pos, { dir: a.dir });
	}
	for (let i = 0; i < 5; i++) P.prop("hesco", 41 + i * 1.14, 0, 30.3, i * PI / 2, .56, .56, 1.4, { box: { kind: "concrete" } });
	P.prop("barrier", 61.4, 0, 14, PI, .22, .22, 1.05);
	P.part(P.F(61.4, .96, 14, PI), "boom", P._lm(0, 0, 0, 0, 0, 1.12));
	sign("army", 47.5, 1.9, 9.02, 0, 2);
	sign("army", 63, 1.9, 9.02, 0, 2);
	for (const x of [53.4, 60.6]) {
		kit.box(x, 0, 32, .5, 4.4, .5, M.port.yellow);
		const f = P.F(x, 0, 32);
		f.box(0, .5, 0, .56, 1, .56, M.hazard, { tile: .8 });
		f.box(0, .04, 0, .8, .08, .8, M.galvanized);
	}
	kit.box(57, 4.4, 32, 8, .9, .4, M.port.yellow, { col: false });
	for (const s of [-1, 1]) sign("yard", 57, 4.86, 32 + s * .21, s > 0 ? 0 : PI, 6.2, { back: false });
	for (const s of [-1, 1]) {
		const x = 57 + s * 6.4, f = P.F(x, 0, 30.86);
		for (const q of [
			-2,
			0,
			2
		]) f.box(q, 1.2, 0, .07, 2.3, .07, M.galvanized);
		for (const y of [
			.15,
			1.2,
			2.32
		]) f.box(0, y, 0, 4.1, .07, .07, M.galvanized);
		for (let q = -1.9; q < 2; q += .16) f.box(q, 1.2, 0, .02, 2.2, .02, M.galvanized, { cast: false });
	}
	sign("gate", 51.2, 1.9, 33.02, 0, 1.1);
	sign("boat", 62.3, 1.75, 33.03, 0, .62);
	{
		const f = P.front([66, 12], [66, 18], 3, { pipes: [5.6] });
		P.panes(f, 2.6, 1, 3, .9, 1.2, { broken: [1] });
		P.steelDoor(f, 4.9, 0, M.painted.blue, .9);
		sign("gate", 65.96, 2, 12.55, -PI / 2, .6);
	}
	{
		const f = P.front([66, 18], [71, 18], 3);
		P.panes(f, 2.5, 1, 2, 1, 1.2);
		P.front([71, 12], [66, 12], 3, { posts: false });
	}
	P.part(P.F(67, 3.08, 17, .4), "siren");
	for (const [a, b] of [
		[[40, 9], [50, 9]],
		[[60, 9], [72, 9]],
		[[53, 31], [40, 31]],
		[[72, 31], [61, 31]],
		[[40, 33], [53, 33]],
		[[61, 33], [72, 33]],
		[[40, 45], [42, 45]]
	]) {
		P.wallFace(a, b, 3.4);
		P.wire(a, b, 3.5);
	}
	for (const q of Z) if (q.key === "wagon") P.wagon(q.x0, q.z0, q.x1, q.z1);
	P.track([4, 27.5], [40, 27.5]);
	P.track([4, 36.5], [40, 36.5]);
	kit.crate(34, 31.4, 1.1, .3);
	kit.crate(8, 40, 1, .1);
	kit.drum(33, 40.6, M.painted.blue);
	kit.drum(33.8, 41, M.painted.green);
	for (const x of [
		20.1,
		22.4,
		24.6
	]) {
		kit.box(x, 1.1, 27.5, 1.7, .9, 1.7, M.woodDark);
		const f = P.F(x, 1.1, 27.5);
		for (const q of [-.6, .6]) {
			f.box(q, .46, 0, .12, .94, 1.74, M.wood);
			f.box(q, .455, 0, .035, .955, 1.755, M.port.dark, { cast: false });
		}
	}
	for (let i = 0; i < 9; i++) {
		const k = i < 5 ? i : i - 4.5;
		P.F(28.4, 1.1, 27.5).cyl(0, .16 + (i < 5 ? 0 : .26), -.62 + k * .31, .15, 3.6, M.rusty, {
			rz: PI / 2,
			seg: 14
		});
	}
	P.prop("buffer", 39.2, 0, 27.5, -PI / 2, 0, 0, 0);
	P.prop("buffer", 39.2, 0, 36.5, -PI / 2, 0, 0, 0);
	P.container(100, 0, 53, .35, 6.06, "orange", { open: [2.5, 1.9] });
	kit.level.addBox(V(98, 0, 50.2), V(102, 2.6, 55.8), { kind: "metal" });
	P.container(46.5, 0, 53.5, PI / 2, 6.06, "teal", { solid: true });
	P.container(113, 0, 56.2, PI / 2, 6.06, "white", {
		solid: true,
		bare: true
	});
	P.forklift(70, 54.5, .6);
	P.forklift(109, 52, -1.2);
	P.truck(82, 54.6, PI / 2, {
		load: "green",
		cab: 1,
		lamp: lights.lampMat(82, 54.6, "headlamp", "lampWhite")
	});
	lights.add("headlamp", V(87.7, 1.06, 54.6), {
		dir: V(1, -.045, 0),
		added: true
	});
	P.spray(P.F(46.5, 0, 53.5, PI / 2), 5.97, 1, 0, 1.3, 4.4, "NO MORE BOATS");
	for (const [t, y] of [["THEY WALK OUT", 1.72], ["OF THE WATER", 1.02]]) P.spray(P.F(113, 0, 56.2, PI / 2), 5.97, -1, t[0] === "O" ? .25 : -.1, y, 4.6, t, "#8f1a12");
	for (const [x, z, y] of [
		[
			57,
			51,
			.2
		],
		[
			92,
			51,
			1.3
		],
		[
			40,
			62,
			1.57
		],
		[
			104.5,
			74.5,
			0
		],
		[
			90,
			78,
			.2
		],
		[
			72,
			80,
			-.1
		],
		[
			58,
			90,
			.5
		],
		[
			80,
			92,
			0
		],
		[
			36,
			90,
			1.2
		]
	]) T.jersey(x, z, y);
	kit.crate(56.8, 36, 1, .3);
	kit.crate(72, 60.8, 1.1, .1);
	kit.pallet(88, 65, .3);
	kit.boxStack(104, 57, .2, 0, 3);
	kit.boxStack(56.2, 71, 0, 0, 3);
	for (const [x, z] of [
		[104, 51],
		[104.7, 51.3],
		[44, 76],
		[44.7, 75.6],
		[110, 80],
		[66, 92.5]
	]) kit.drum(x, z, M.painted.blue);
	T.chainlink([34, 46], [34, 58], { wire: true });
	T.chainlink([34, 62], [34, 73], { wire: true });
	T.chainlink([10, 73], [34, 73], { wire: true });
	for (const [x, z] of [
		[14, 62],
		[22, 62],
		[14, 68],
		[22, 68]
	]) P.prop("trafo", x, 0, z, 0, 1.3, 1.25, 2.45);
	for (const z of [62, 68]) {
		kit.box(18, 5.2, z, 14, .2, .2, M.galvanized, { col: false });
		for (const x of [11, 25]) {
			kit.box(x, 0, z, .25, 5.4, .25, M.galvanized);
			for (const s of [-1, 1]) kit.tube(V(x, 4.4, z), V(x, .1, z + s * 1.1), .04, M.galvanized, { seg: 6 });
		}
		P.prop("breaker", 18, 0, z, 0, 1.1, .12, 2.3);
		for (const u of [
			-.66,
			0,
			.66
		]) for (const x of [14, 22]) {
			P.part(P.F(x + u, 5.2, z + .32), "insul", P._lm(0, 0, 0, 0, PI));
			P.rope(V(x + u, 4.2, z + .32), V(x + u, 3.05, z + .32), 0, .012, M.port.copper, 2);
			P.rope(V(x + u, 4.2, z + .32), V(18 + u * 1.2, 3.18, z + (x < 18 ? -.5 : .5)), .25, .012, M.port.copper, 6);
		}
	}
	P.rope(V(25, 5.3, 62), V(25, 5.3, 68), .3, .014, M.darkSteel, 8);
	P.rope(V(11, 5.3, 62), V(11, 4.3, 56), .2, .014, M.darkSteel, 6);
	for (const [x, z, y] of [
		[
			33.96,
			50,
			-PI / 2
		],
		[
			34.04,
			66,
			PI / 2
		],
		[
			34.04,
			55.5,
			PI / 2
		],
		[
			18,
			73.04,
			0
		]
	]) sign("volts", x, 1.5, z, y, .55);
	for (let i = 0; i < 8; i++) K.prop("cabinet", 10.05 + i * .93, 0, 49.52, 0, .45, .45, 2.1);
	K.prop("battery", 9.55, 0, 52.9, PI / 2, .85, .45, 1.2);
	sign("volts", 17.9, 1.7, 49.04, 0, .5);
	K.cableTray(9.2, 18.8, 49.6, 2.75);
	{
		const f = P.front([20, 56], [20, 48], 4.2, {
			pipes: [7.6],
			gaps: [[3, 5]]
		});
		P.louvre(f, 1.6, 2.9, 1.5, .8);
		P.louvre(f, 6.4, 2.9, 1.5, .8);
		sign("sub", 20.04, 3.5, 52, PI / 2, 1.9);
		P.front([8, 56], [20, 56], 4.2, {
			gaps: [[4, 6]],
			pipes: [.5]
		});
		P.front([20, 48], [8, 48], 4.2);
		P.front([8, 48], [8, 56], 4.2);
	}
	K.tube(14, 3.4, 52.5, lights, { flicker: 1 });
	red(18, 3, 54, 3.4);
	for (const [x, z, f] of [
		[
			130,
			38,
			0
		],
		[
			140,
			38,
			0
		],
		[
			130,
			49,
			1
		],
		[
			140,
			49,
			0
		]
	]) K.pendant(lights, x, 7.4, z, {
		drop: .4,
		intensity: 170,
		range: 18,
		flicker: f
	});
	for (const z of [
		36,
		44,
		51
	]) K.steelColumn(134.5, 0, z, 7.4);
	for (const z of [32.3, 55.7]) {
		kit.box(135, 5.7, z, 20, .45, .3, M.port.dark, { col: false });
		for (let x = 127; x < 145; x += 4) kit.box(x, 5.2, z, .3, .5, .5, M.port.dark, { col: false });
	}
	kit.box(131, 6.15, 44, .45, .6, 23.2, M.port.yellow, { col: false });
	for (const q of [-.3, .3]) kit.box(131 + q, 6.15, 44, .16, .06, 23.2, M.port.yellow, { col: false });
	P.part(P.F(131, 6.13, 46.5), "hoist");
	P.prop("engine", 131, 0, 46.5, .2, .48, .7, 1.25);
	P.forklift(129, 43, .3);
	P.truck(140.5, 44, 0, { cab: 2 });
	P.prop("bench", 143, 0, 32.5, 0, 1.1, .4, .95, { box: { kind: "wood" } });
	P.prop("press", 140.9, 0, 32.5, 0, .26, .34, 1.85);
	P.prop("tyres", 126.1, 0, 48.6, .4, .5, .5, .95);
	P.prop("tyres", 144.2, 0, 50.2, 1.4, .5, .5, .95);
	K.prop("reel", 144, 0, 38.5, .3, .5, .55, 1.1);
	kit.locker(128, 32.5, 0, 6);
	kit.rack(127, 133, 35.5, { h: 3.6 });
	paper("roster", 138.6, 1.6, 32.02, 0, .7);
	sign("crane", 138.6, 3.3, 32.02, 0, 1.8);
	sign("load", 144.97, 2.2, 42, -PI / 2, .9);
	P.container(139, 0, 52.6, PI / 2, 6.06, "gray", { solid: true });
	{
		const f = P.front([124, 49], [124, 57], 8.5, {
			gaps: [[1, 6]],
			pipes: [7.5]
		});
		f.box(3.5, 2.95, .2, 5.5, .55, .42, M.port.grey);
		f.box(3.5, 2.66, .1, 5.1, .06, .1, M.hazard, { tile: .8 });
		for (const u of [.86, 6.14]) {
			f.box(u, 1.36, .08, .2, 2.72, .2, M.hazard, { tile: .8 });
			f.cyl(u + (u < 3 ? -.35 : .35), .5, .45, .09, 1, M.port.yellow, { seg: 16 });
		}
		P.panes(f, 4, 5.9, 5, 1.2, 1.1, { broken: [3] });
		sign("workshop", 123.96, 4.1, 52.5, -PI / 2, 3.8);
	}
	{
		const f = P.front([124, 57], [146, 57], 8.5, {
			gaps: [[10, 13]],
			pipes: [.6, 21.4]
		});
		P.panes(f, 5, 5.2, 6, 1.2, 1.3, { broken: [1, 4] });
		P.panes(f, 17, 5.2, 6, 1.2, 1.3, { broken: [2] });
		f.box(11.5, 2.7, .5, 3.6, .06, 1, M.galvanized, { rx: .1 });
	}
	P.steelStair(zn("officeStair"));
	P.rail([112, 75], [114, 75], 3);
	P.rail([112, 77], [114, 77], 3);
	for (const [x, z] of [
		[119, 74],
		[125, 74],
		[119, 79.5],
		[125, 79.5]
	]) {
		const k = {
			119: [1, 0],
			125: [0, 1]
		}[x][z < 77 ? 0 : 1];
		if (k) lights.add("fluoroWarm", V(x, 5.8, z), { intensity: 34 });
		kit.box(x, 5.84, z, 1.24, .06, .28, M.plasticCream, { col: false });
		kit.box(x, 5.825, z, 1.16, .03, .2, k ? lights.lampMat(x, z, "fluoroWarm", "lampWhite", false, 5) : M.plasticWhite, {
			col: false,
			cast: false
		});
	}
	office(kit, K, P, sign, paper, lights);
	P.track([6, 82], [130, 82], .9);
	P.track([6, 97], [130, 97], .9);
	const own = (fn) => T.detached(kit.scene, fn).group, crane = P.crane(93, 109, 82, 97, 136, {
		trolley: 88,
		hook: 15,
		load: "red",
		long: "blue",
		detach: own
	});
	P.quay([26, 100], [96, 100], -1);
	P.quay([106, 100], [130, 100], -1);
	P.quay([4, 100], [14, 100], -1);
	P.quay([22, 100], [26, 100], -1, { from: 99 });
	P.quay([96, 100], [96, 126], -1);
	P.quay([106, 100], [106, 126], 1);
	P.quay([90, 126], [90, 136], -1);
	P.quay([112, 126], [112, 136], 1);
	P.quay([90, 136], [112, 136], -1);
	P.quay([90, 126], [96, 126], 1, { from: 99 });
	P.quay([106, 126], [112, 126], 1, { from: 99 });
	P.quay([14, 100], [14, 124], -1, { from: 99 });
	P.quay([22, 100], [22, 124], 1, { from: 99 });
	P.quay([10, 124], [10, 134], -1);
	P.quay([26, 124], [26, 134], 1);
	P.quay([10, 134], [26, 134], -1);
	P.quay([10, 124], [14, 124], 1, { from: 99 });
	P.quay([22, 124], [26, 124], 1, { from: 99 });
	const WARM = 0xffb874, COLD = 0xd6e4ff, lens = (k) => lights.lampMat(0, 0, "padflood", k, false, 0, "harbor"), add = (p, dir, o = {}) => lights.add("padflood", p, {
		dir,
		color: WARM,
		intensity: 1100,
		circuit: "harbor",
		added: true,
		volMul: .5,
		...o
	});
	for (const [x, z, y] of [
		[
			32,
			84,
			0
		],
		[
			76,
			78.6,
			0
		],
		[
			112,
			84,
			0
		],
		[
			99,
			128.5,
			PI
		],
		[
			20,
			126,
			PI / 2
		]
	]) add(P.mast(x, z, 14, y, lens("lampSodium")), V(Math.sin(y) * .62, -1, Math.cos(y) * .62));
	for (const [x, y, z, yaw, ax, az, o] of [
		[
			96.5,
			8.6,
			97.55,
			0,
			99,
			108,
			{
				c: 1,
				intensity: 800
			}
		],
		[
			105.2,
			8.6,
			97.55,
			0,
			102.5,
			113,
			{
				c: 1,
				intensity: 800
			}
		],
		[
			101,
			8.6,
			81.45,
			PI,
			101,
			74,
			{
				c: 1,
				intensity: 700
			}
		],
		[
			52,
			4.9,
			49.05,
			0,
			55,
			54.5,
			{}
		],
		[
			92,
			7.3,
			49.05,
			0,
			90,
			54.5,
			{}
		],
		[
			52,
			7.4,
			66.95,
			PI,
			55,
			61,
			{}
		],
		[
			92,
			4.9,
			63.05,
			0,
			91,
			67,
			{}
		],
		[
			101.95,
			7.3,
			42,
			-PI / 2,
			96,
			42.5,
			{}
		],
		[
			123.9,
			4.9,
			50.6,
			-PI / 2,
			116,
			54,
			{ intensity: 480 }
		],
		[
			113.95,
			6.2,
			81.5,
			-PI / 2,
			108,
			84,
			{
				c: 1,
				intensity: 480
			}
		]
	]) {
		const { c, ...q } = o, l = P.flood(x, y, z, yaw, V(ax, 0, az), lens(c ? "lampCold" : "lampSodium"));
		add(l.pos, l.dir, {
			intensity: 520,
			range: 22,
			color: c ? COLD : WARM,
			...q
		});
	}
	for (const s of [-1, 1]) sign("crane", 101, 9.5, s > 0 ? 97.52 : 81.48, s > 0 ? 0 : PI, 3, { back: false });
	kit.boxStack(99, 108, .1, 0, 2);
	kit.boxStack(104, 117, 0, 0, 3);
	kit.crate(98, 120, 1.1, .2);
	kit.crate(103.8, 106, 1, .4);
	kit.drum(97.6, 112, M.painted.green);
	T.jersey(101, 113, .1);
	T.sandbags([97.5, 103.5], [100.5, 103.5]);
	P.prop("winch", 22.5, 0, 129, 0, 1, 1.5, 1.35);
	P.chain(V(22.5, 1.2, 129.2), V(22.5, .36, 133.7), .25);
	P.chain(V(22.5, .36, 133.7), V(24.2, -1.75, 134.9), .05);
	const chain = own(() => {
		P.rope(V(24.2, -1.5, 134.9), V(91.5, -1.5, 136.6), 0, .07, M.rusty, 20);
		for (let i = 0; i < 17; i++) {
			const t = (i + .5) / 17, f = P.F(24.2 + 67.3 * t, -1.46, 134.9 + 1.7 * t, Math.sin(i * 7) * .4, 0, Math.sin(i * 5) * .2);
			f.cyl(0, 0, 0, .34, 1.1, i % 4 === 2 ? M.port.red : M.port.yellow, {
				rz: PI / 2,
				seg: 16
			});
			for (const q of [-.56, .56]) f.cyl(q, 0, 0, .16, .08, M.port.dark, {
				rz: PI / 2,
				seg: 12
			});
		}
	});
	P.prop("beacon", 101, 0, 134.4, 0, .6, .6, 2.9);
	P.part(P.F(101, 0, 134.4), "beaconlamp", null, { mats: { lamp: blink(M.lampSodium, 3.2, .9) } });
	{
		const f = P.front([14, 122], [18, 122], 3.2, { gaps: [[2.3, 3.5]] });
		P.steelDoor(f, 2.9, 0, M.port.red, .95);
		P.panes(f, 1.1, 1.2, 2, .7, .9);
		P.front([14, 116], [14, 122], 3.2);
		P.front([18, 122], [18, 116], 3.2, { pipes: [.5] });
		P.panes(P.front([18, 116], [14, 116], 3.2), 2, 1.2, 3, .7, .9, { broken: [0] });
	}
	P.truck(50, 93, PI / 2, {
		load: "blue",
		cab: 0
	});
	P.truck(50, 86, PI / 2, { cab: 3 });
	P.truck(86, 90, PI / 2, {
		load: "tank",
		cab: 2
	});
	for (const [x, z, dx, dz] of [
		[
			39,
			99.25,
			1.6,
			1.3
		],
		[
			57,
			99.25,
			-2.2,
			1.5
		],
		[
			75,
			99.25,
			2.6,
			1.2
		],
		[
			96.75,
			113,
			-1.2,
			2
		],
		[
			105.25,
			104,
			1.3,
			2.4
		],
		[
			25.25,
			128,
			1.4,
			-1
		]
	]) {
		const e = V(x + dx, -1.9, z + dz), k = V(x + (Math.abs(dx) > Math.abs(dz) && x > 90 ? dx * .7 : dx * .5), .3, z + (z > 99 && z < 100 ? .78 : dz * .3));
		for (let i = 0; i < 2; i++) P.rope(V(x, .34 + i * .05, z), k, .04, .035, M.ropeFibre, 4);
		P.rope(k, e, .1, .035, M.ropeFibre, 6);
	}
	sign("water", 50.5, 1.9, 99, PI, .9);
	P.F(50.5, 0, 98.97).cyl(0, 1.1, 0, .03, 2.2, M.galvanized);
	fronts(kit, K, P, sign, paper);
	marks(kit, K);
	horizon(kit, T, P, blink);
	storm(kit, K, P, T, blink);
	setPieces(kit, {
		crane,
		chain,
		own,
		P,
		K,
		T,
		M
	});
}
/** the wrecked train in the sunken terminal */
function terminal(kit, K, P, sign, paper) {
	const M = kit.M;
	kit.level.addBox(V(6, TRACK, 6.2), V(27, TRACK + 3.3, 9.8), { kind: "metal" });
	K.track(5, 32, TRACK, 8, 0);
	const W = new THREE.Matrix4().compose(V(9.7, TRACK - .1, 7.85), new THREE.Quaternion().setFromEuler(new THREE.Euler(.085, -.018, -.012, "YXZ")), V(1, 1, 1));
	const put = (name, x = 0, y = 0, z = 0, yaw = 0, o = {}) => {
		const m = W.clone().multiply(P._lm(x, y, z, yaw, o.rx || 0, o.rz || 0));
		for (const p of K.sets[name] || []) {
			const mat = M.metro[p.mat] || M.painted.gray;
			kit.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: !/glass/.test(name) });
		}
	};
	for (const n of [
		"shell",
		"glass",
		"rear",
		"cab",
		"cabglass",
		"cabhead",
		"cabtail"
	]) put(n);
	const D = CAR.doorW / 2;
	CAR.doors.forEach((d, i) => {
		for (const s of [-1, 1]) for (const k of [-1, 1]) {
			const bent = s > 0 && i === 1 && k > 0;
			for (const p of ["leaf", "leafglass"]) put(p, d + k * D / 2 + (bent ? .25 : 0), CAR.floor, s * (1.35 - .055), s > 0 ? 0 : PI, bent ? {
				rz: .06,
				rx: .03
			} : {});
		}
	});
	K.rubble(TRACK, [
		[
			"pile",
			7.3,
			8.2,
			.6,
			1.5
		],
		[
			"r4",
			8.4,
			9,
			2,
			1.1
		],
		[
			"r1",
			6.6,
			9.3,
			.7,
			1.2
		],
		[
			"r2",
			9.2,
			9.7,
			1.2,
			1
		],
		[
			"r3",
			10.6,
			10.1,
			2.4,
			1
		],
		[
			"r3",
			27.6,
			9.2,
			.4,
			1.1
		],
		[
			"r1",
			6,
			10.4,
			2.9,
			.8
		]
	]);
	for (const [a, b] of [[V(6.2, -3, 9.6), V(8.9, 1.3, 6.9)], [V(7.9, -2.9, 9.9), V(6.3, 1.5, 7.6)]]) kit.ibeam?.(a, b, .3, .18, M.rusty);
	for (const x of [
		11,
		19,
		27
	]) K.steelColumn(x, TRACK, 14.5, 1.6);
	K.bench(8.4, TRACK, 17.6, PI);
	K.bench(23, TRACK, 18, PI);
	kit.level.addBox(V(5, 1.55, 6), V(5.01, 1.6, 6.01), { nav: false });
	for (const [p, x, z, y] of [
		[
			"case1",
			15.2,
			16.9,
			.4
		],
		[
			"case2",
			15.9,
			17.4,
			2
		],
		[
			"duffel",
			24.6,
			16.6,
			1
		],
		[
			"case1",
			30.2,
			17.9,
			2.6
		]
	]) K.put(p, x, TRACK, z, y);
	for (const x of [13, 21]) K.girder(x, 1.6, 6, 19);
	const s1 = (x, y, z, yaw, w) => sign("pier", x, y, z, yaw, w);
	s1(9, -.6, 18.97, PI, 2.6);
	s1(20, -.6, 18.97, PI, 2.6);
	for (const q of [-1, 1]) sign("pier", 15, .75, 14.5 + q * .05, q > 0 ? 0 : PI, 2.4);
	for (const q of [-.9, .9]) kit.tube(V(15 + q, .95, 14.5), V(15 + q, 1.6, 14.5), .014, M.darkSteel, { seg: 6 });
	sign("up", 31.96, .9, 16.6, -PI / 2, 1.5);
	paper("boat", 27.6, -1.5, 18.97, PI, .7);
	paper("boat", 28.5, -1.45, 18.97, PI, .7, -.05);
	paper("halvard", 13.2, -1.5, 18.97, PI, .62, .04);
	K.pipeBank(5.2, 31.8, 18.1, 1.55, [
		[.09, M.painted.green],
		[.06, M.galvanized],
		[.06, M.painted.red]
	], { dir: 1 });
	kit.debris(10, 10.5, 30, 18, 0, "industrial");
	kit.box(41.2, 2.75, 12.5, 2.6, .12, 4.4, M.port.dark, { col: false });
	for (const z of [
		10.5,
		12.5,
		14.5
	]) {
		kit.tube(V(40.05, 2.1, z), V(42.3, 2.75, z), .04, M.port.dark, { seg: 8 });
		kit.box(41.2, 2.66, z, 2.5, .1, .08, M.port.dark, { col: false });
	}
	sign("pier", 40.04, 3.45, 12.5, PI / 2, 4.2);
}
/** the harbor office: radio, charts, a desk by the window to the sea */
function office(kit, K, P, sign, paper, lights) {
	const M = kit.M, Y = 3;
	for (const [x, z, yaw] of [
		[
			119,
			80.6,
			0
		],
		[
			124,
			80.6,
			0
		],
		[
			122,
			75,
			0
		]
	]) K.table(x, Y, z, yaw, 2, .8);
	K.officeChair(119.11, Y, 79.34, -1.9);
	K.officeChair(124.6, Y, 79.4, -.6, true);
	K.officeChair(121.4, Y, 74, 2.8);
	for (const [x, z, r] of [[
		118.5,
		80.8,
		PI
	], [
		123.4,
		80.8,
		PI + .2
	]]) kit.monitor(x, 3.75, z, r, M.plasticBlack);
	{
		const x = 118.16, z = 80.36, f = K.F(x, 3.765, z, .5), glow = lights.lampMat(x, z, "flood", "lampWhite", false, 4);
		f.cyl(0, .03, 0, .066, .06, M.port.dark, { seg: 20 });
		f.cyl(0, .066, 0, .058, .014, M.stainless, { seg: 20 });
		f.cyl(0, .135, 0, .04, .125, glow, {
			seg: 18,
			cast: false
		});
		f.cyl(0, .206, 0, .06, .018, M.port.dark, { seg: 20 });
		f.cyl(0, .224, 0, .04, .022, M.port.dark, { seg: 18 });
		for (let i = 0; i < 4; i++) {
			const a = i * PI / 2 + .4;
			f.cyl(Math.cos(a) * .053, .135, Math.sin(a) * .053, .0032, .135, M.stainless, {
				seg: 6,
				cast: false
			});
		}
		f.box(-.058, .262, 0, .006, .08, .01, M.stainless, { cast: false });
		f.box(.058, .262, 0, .006, .08, .01, M.stainless, { cast: false });
		f.box(0, .302, 0, .122, .008, .014, M.port.dark, { cast: false });
		lights.add("flood", V(118.21, 3.935, 80.29), {
			dir: V(1, .16, -.8),
			color: 0xffd9a6,
			intensity: 17,
			angle: 1.25,
			range: 9,
			added: true,
			volMul: .5
		});
	}
	{
		const f = K.F(124.5, 3.75, 80.8, PI);
		f.rbox(0, .14, 0, .62, .28, .34, .02, M.port.dark);
		f.box(-.12, .17, .172, .24, .1, .004, M.port.sign, { cast: false });
		f.box(-.12, .17, .175, .16, .04, .003, M.lampRed, { cast: false });
		for (const q of [
			.1,
			.18,
			.26
		]) f.cyl(q, .18, .18, .022, .03, M.stainless, {
			rx: PI / 2,
			seg: 14
		});
		for (let i = 0; i < 6; i++) f.box(.18, .05 + i * .012, .172, .18, .004, .004, M.stainless, { cast: false });
		f.rbox(.48, .04, .1, .07, .07, .2, .02, M.plasticBlack);
		f.pipe([
			V(.48, .05, 0),
			V(.44, .02, -.08),
			V(.36, .03, -.05),
			V(.3, .06, 0)
		], .008, M.plasticBlack, { seg: 6 });
	}
	K.art(K.F(122, 3.757, 75, 0), PORT.chart, 0, 0, 0, .95, {
		id: "p_chart",
		rx: -PI / 2
	});
	paper("chart", 128.97, 4.65, 76.5, -PI / 2, 2.1, 0);
	paper("tides", 128.97, 4.6, 78.2, -PI / 2, .45);
	paper("boat", 128.97, 4.6, 79, -PI / 2, .5, -.03);
	paper("halvard", 126.5, 4.6, 71.02, 0, .5);
	paper("roster", 124.6, 4.6, 71.02, 0, .7);
	K.fileShelf(127.6, Y, 71.5, 0, 2.2);
	K.staffLockers(117, Y, 71.05, 0, 3);
	K.phone(125.6, Y, 71.02, 0);
	K.clock(122, 5.3, 71.02, 0);
	K.litter(116, 72, 128, 81, 0, Y, 16, 3);
	K.exitSign(115.06, 5.35, 75.5, PI / 2, { wall: true });
	K.copier(128.4, Y, 73.8, -PI / 2);
	K.waterCooler(115.4, Y, 78.5, PI / 2);
	K.wasteBin?.(115.5, Y, 81.5, .3, { mat: M.port.grey });
	K.firePoint?.(115.02, Y, 77.4, PI / 2);
	K.board(123, 4.65, 71.03, 0, "cork", 1.5);
	K.fileShelf(128.6, Y, 80.2, -PI / 2, 2);
	for (const [x, z, a] of [[
		128.55,
		75.3,
		.1
	]]) kit.crate(x, z, .55, a, Y);
	K.put("duffel", 117.2, Y, 80.6, .8);
	for (const [x0, z0, x1, z1] of [
		[
			118,
			82,
			121,
			83
		],
		[
			123,
			82,
			126,
			83
		],
		[
			114,
			79,
			115,
			81
		],
		[
			114,
			72,
			115,
			74
		],
		[
			118,
			70,
			121,
			71
		]
	]) {
		const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, f = K.F((x0 + x1) / 2, 4, (z0 + z1) / 2, X ? 0 : PI / 2), h = 1.2;
		for (let i = 0; i <= 3; i++) f.box((i / 3 - .5) * (L - .06), h / 2, 0, .05, h, .07, M.port.dark);
		for (const v of [.02, 1.18]) f.box(0, v, 0, L, .05, .07, M.port.dark);
		f.box(0, -.02, 0, L, .04, 1.06, M.galvanized);
	}
	for (const [x, d] of [
		[117.5, 0],
		[122, 1],
		[126.5, 0]
	]) K.shutter(x, 0, 83, 0, 3.4, 2.7, { dent: d });
	P.front([114, 83], [130, 83], 7, {
		gaps: [
			[1.7, 5.3],
			[6.2, 9.8],
			[10.7, 14.3]
		],
		pipes: [.4, 15.6]
	}).box(8, 3.25, .1, 16, .14, .2, M.port.dark);
	sign("office", 122, 6.35, 83.05, 0, 6.2);
	P.front([114, 70], [114, 83], 7, { pipes: [12.6] });
	P.front([130, 70], [114, 70], 7, { pipes: [.5, 9] }).box(8, 3.25, .06, 16, .14, .12, M.port.dark);
	K.ventilator(118, 7, 74, .8);
	K.gooseneck(126, 7, 73, .5);
	K.gooseneck(121, 7, 80, 2);
}
/** walls of the other buildings, and what hangs on them */
function fronts(kit, K, P, sign, paper) {
	const M = kit.M;
	{
		const f = P.front([72, 31], [102, 31], 9.5, {
			gaps: [[4, 9], [16, 21]],
			pipes: [
				.6,
				12.5,
				24.5
			]
		});
		K.shutter(78.5, 0, 31, 0, 5, 4.6, { dent: 1 });
		K.shutter(90.5, 0, 31, 0, 5, 4.6);
		P.panes(f, 12.5, 6.6, 5, 1.2, 1.2, { broken: [1] });
		P.panes(f, 26, 6.6, 5, 1.2, 1.2, { broken: [4] });
		P.steelDoor(f, 11.4, 0, M.painted.teal);
		sign("shed", 84.5, 5.9, 31.04, 0, 4.6);
		for (const u of [6.5, 18.5]) f.box(u, 5.3, .9, 6, .08, 1.8, M.corrugated.gray, {
			rx: .14,
			tile: 2.4
		});
	}
	{
		const f = P.front([72, 9], [72, 31], 9.5, {
			pipes: [.6, 21.4],
			gaps: [[13, 17]]
		});
		K.shutter(71.98, 0, 24, -PI / 2, 4, 4.2);
		P.panes(f, 15, 6.6, 6, 1.2, 1.2, { broken: [0, 3] });
	}
	P.front([72, 4], [146, 4], 9.5, {
		noFoot: true,
		posts: false
	});
	for (const x of [
		80,
		92,
		104,
		116,
		128,
		140
	]) K.ventilator(x, 9.5, 17, 1.6);
	{
		const f = P.front([4, 20], [40, 20], 6.2, {
			pipes: [9, 27],
			cap: M.slabDry,
			trim: M.slabDry
		});
		for (let u = .3; u < 36.2; u += 4.45) f.box(u, 3.1, .06, .6, 6, .2, M.facade.concrete);
		for (let i = 0; i < 8; i++) {
			const u = 2.5 + i * 4.45;
			P.panes(f, u, 2.9, 2, .9, 1.7, { broken: i % 3 === 1 ? [0] : [] });
			f.box(u, 4.75, .06, 2.3, .22, .18, M.slabDry);
		}
	}
	{
		const f = P.front([40, 20], [40, 9], 6.2, {
			gaps: [[6, 9]],
			cap: M.slabDry,
			trim: M.slabDry
		});
		for (const u of [5.84, 9.16]) f.box(u, 1.25, .04, .3, 2.5, .16, M.slabDry);
		P.panes(f, 2.6, 2.4, 3, .9, 1.7);
		paper("boat", 40.03, 1.6, 15.9, PI / 2, .62);
		paper("boat", 40.03, 1.62, 16.7, PI / 2, .62, -.04);
	}
	{
		const f = P.front([10, 98], [10, 73], 6.5, { pipes: [
			.5,
			12,
			24.5
		] });
		P.steelDoor(f, 4, 0, M.port.red, 1.8);
		for (const u of [
			8.5,
			15.5,
			21
		]) P.louvre(f, u, 1.5, 2.2, 1.4);
		P.panes(f, 8.5, 4, 4, 1.1, 1.1, { broken: [2] });
		P.panes(f, 18, 4, 5, 1.1, 1.1);
		sign("pump", 10.04, 3, 94, PI / 2, 2);
		for (const [z, r] of [[88.6, .22], [85.4, .16]]) {
			const g = K.F(10, 0, z, PI / 2);
			g.pipe([
				V(0, 1.4, 0),
				V(0, 1.4, .5),
				V(0, 0, .5)
			], r, M.port.red, { seg: 18 });
			g.cyl(0, 1.4, .06, r + .08, .06, M.port.red, {
				rx: PI / 2,
				seg: 18
			});
			g.cyl(0, .06, .5, r + .08, .06, M.port.red, { seg: 18 });
		}
	}
	P.front([10, 73], [4, 73], 6.5);
	P.front([4, 98], [10, 98], 6.5);
	{
		const f = P.front([130, 83], [130, 100], 9, {
			gaps: [[3.3, 6.7], [9.3, 12.7]],
			pipes: [.5, 16.5]
		});
		for (const u of [5, 11]) {
			K.shutter(129.98, 0, 83 + u, -PI / 2, 3, 3.3);
			for (const s of [-1, 1]) f.box(u + s * 1.75, 1.7, .2, .4, 3.4, .4, M.rubber);
			f.box(u, 3.75, .25, 3.9, .45, .5, M.rubber);
		}
		sign("cold", 129.95, 7, 91, -PI / 2, 5.4);
	}
	{
		const f = P.front([146, 62], [130, 62], 9, { pipes: [.6, 15.4] });
		P.steelDoor(f, 12, 0, M.painted.gray);
		sign("cold", 138, 6.6, 61.95, PI, 5);
		for (const u of [3, 6.5]) {
			f.box(u, 1.1, .7, 2.4, 2, 1.1, M.port.grey);
			P.louvre({ box: (x, y, z, w, h, d, m, o) => f.box(x, y, z + 1.25, w, h, d, m, o) }, u, 1.15, 2.1, 1.6);
		}
		kit.level.addBox(V(138.3, 0, 60.7), V(144.3, 2.1, 62), {
			kind: "metal",
			nav: false
		});
	}
	P.front([130, 62], [130, 70], 9, { pipes: [7.4] });
	K.coolingTower?.(138, 9, 80, 0);
	for (const z of [68, 91]) K.ventilator(138, 9, z, 1.6);
	P.wallFace([4, 45], [42, 45], 3.4);
	P.wallFace([42, 44], [4, 44], 3.4);
}
/** what is painted on the ground */
function marks(kit, K) {
	const M = kit.M, Yl = M.roadPaintYellow || M.roadPaintWhite, L = (a, b, o = {}) => kit.roadLine(a, b, {
		mat: Yl,
		w: .14,
		...o
	});
	for (const [x0, x1] of [
		[42, 54],
		[58, 70],
		[74, 86],
		[90, 102]
	]) for (const z of [
		34.7,
		40.3,
		49.3,
		57.7,
		63.3,
		66.7,
		72.3
	]) if (!(z === 49.3 && x0 === 58)) L([x0, z], [x1, z]);
	kit.roadLine([44, 52.2], [100, 52.2], {
		dash: 3,
		gap: 4,
		w: .16
	});
	for (const x of [
		55.9,
		72,
		88
	]) for (const [a, b] of [[34, 40], [58, 66]]) kit.roadLine([x, a], [x, b], {
		dash: 1.5,
		gap: 1.5
	});
	for (const z of [80.9, 98.2]) L([12, z], [128, z], { w: .2 });
	for (let x = 30; x < 84; x += 7) if (x < 60 || x > 69) L([x, 84.2], [x, 90.5]);
	kit.roadLine([54, 11], [54, 30], { w: .14 });
	kit.roadLine([57, 10], [57, 20], {
		dash: 1.5,
		gap: 1.5
	});
	kit.roadLine([50.5, 12.6], [60.5, 12.6], { w: .45 });
	const word = (key, text, x, z, w, d, yaw, col = "#d8d4c4", wear = .55) => K.paint("p9_" + key, x, .004, z, w, d, yaw, 512, (g, W, H) => {
		g.fillStyle = col;
		let s = H * .95;
		g.textAlign = "center";
		g.textBaseline = "middle";
		g.font = `700 ${s}px Rajdhani, Arial Narrow, sans-serif`;
		s *= Math.min(1, W * .96 / g.measureText(text).width);
		g.font = `700 ${s}px Rajdhani, Arial Narrow, sans-serif`;
		g.fillText(text, W / 2, H * .54);
	}, wear);
	const arrow = (x, z, yaw) => K.paint("p9_arrow", x, .004, z, 1.1, 3.3, yaw, 128, (g, w, h) => {
		g.fillStyle = "#d8d4c4";
		g.beginPath();
		g.moveTo(w / 2, 0);
		g.lineTo(w, h * .36);
		g.lineTo(w * .64, h * .36);
		g.lineTo(w * .64, h);
		g.lineTo(w * .36, h);
		g.lineTo(w * .36, h * .36);
		g.lineTo(0, h * .36);
		g.fill();
	}, .55);
	word("stop", "STOP", 57, 14.6, 4.6, 2, PI);
	word("slow", "SLOW", 57, 35.6, 3.2, 1.6, PI);
	for (const [x, z, y] of [
		[
			66,
			51.4,
			-PI / 2
		],
		[
			95,
			53.4,
			PI / 2
		],
		[
			60,
			82.6,
			PI / 2
		],
		[
			80,
			95.6,
			-PI / 2
		],
		[
			57,
			24.5,
			PI
		],
		[
			88,
			66,
			0
		]
	]) arrow(x, z, y);
	word("keep", "KEEP CLEAR", 101, 89.6, 7.5, 2, 0, "#c99a16", .5);
	word("keep2", "KEEP CLEAR", 78.5, 33.2, 4.2, 1, 0, "#c99a16", .5);
	word("pier", "PIER 9", 101, 101.8, 6.5, 2.2, PI, "#d8d4c4", .5);
	K.paint("p9_hatch", 101, .002, 89.6, 13, 11, 0, 1024, (g, w, h) => {
		g.strokeStyle = "#c99a16";
		g.lineWidth = 14;
		g.strokeRect(12, 12, w - 24, h - 24);
		g.save();
		g.beginPath();
		g.rect(12, 12, w - 24, h - 24);
		g.rect(200, 330, w - 400, h - 660);
		g.clip("evenodd");
		g.lineWidth = 9;
		for (let i = -h; i < w; i += 78) {
			g.beginPath();
			g.moveTo(i, h);
			g.lineTo(i + h, 0);
			g.stroke();
		}
		g.restore();
	}, .58);
	for (const [c, x, z, s] of [
		[
			"A",
			54,
			35.3,
			1
		],
		[
			"A",
			90,
			35.3,
			-1
		],
		[
			"B",
			54,
			48.7,
			1
		],
		[
			"B",
			90,
			48.7,
			-1
		],
		[
			"C",
			58,
			58.3,
			-1
		],
		[
			"C",
			90,
			58.3,
			-1
		],
		[
			"C",
			54,
			62.7,
			1
		],
		[
			"D",
			54,
			67.3,
			1
		],
		[
			"D",
			96,
			67.3,
			-1
		]
	]) {
		const f = K.F(x + s * .5, 2.15, z);
		f.box(0, 0, 0, .72, .72, .03, M.port.yellow);
		f.box(-s * .42, 0, 0, .14, .5, .04, M.galvanized);
		K.art(f, PORT[c], 0, 0, .018, .7, { id: "p_" + c });
		K.art(f, PORT[c], 0, 0, -.018, .7, {
			id: "p_" + c,
			ry: PI
		});
	}
	for (const [x, z, w, d] of [
		[
			56,
			57.2,
			.4,
			.4
		],
		[
			73,
			50.2,
			.4,
			.4
		],
		[
			90.5,
			57.2,
			.4,
			.4
		],
		[
			44,
			41.5,
			.4,
			.4
		],
		[
			88,
			41.6,
			.4,
			.4
		],
		[
			60,
			64.9,
			.4,
			.4
		]
	]) {
		const f = K.F(x, 0, z);
		f.box(0, .006, 0, w + .14, .012, d + .14, M.darkSteel, { cast: false });
		for (let i = 0; i < 6; i++) f.box(-w / 2 + (i + .5) * w / 6, .014, 0, .03, .01, d, M.plasticBlack, { cast: false });
	}
	{
		const f = K.F(60, 0, 93.9);
		f.box(0, .004, 0, 92, .008, .34, M.darkSteel, { cast: false });
		for (let i = 0; i < 230; i++) f.box(-46 + i * .4, .011, 0, .2, .008, .26, M.galvanized, { cast: false });
	}
}
/** what the weather does to the place: water off every edge, things adrift in the basin, loose canvas */
function storm(kit, K, P, T, blink) {
	const M = kit.M, L = kit.level, D = L.drips = [], ring = (x0, z0, x1, z1, y) => D.push([
		x0,
		y,
		z0,
		x1,
		z0,
		0,
		-1
	], [
		x0,
		y,
		z1,
		x1,
		z1,
		0,
		1
	], [
		x0,
		y,
		z0,
		x0,
		z1,
		-1,
		0
	], [
		x1,
		y,
		z0,
		x1,
		z1,
		1,
		0
	]);
	for (const s of STACKS) ring(s.x0, s.z0, s.x1, s.z1, (s.on || 0) + s.n * C);
	for (const t of TOPS) if (!t.wreck) ring(t.x0, t.z0, t.x1, t.z1, t.n * C);
	for (const b of L.map.blocks) if (b.roof) ring(b.x0, b.z0, b.x1, b.z1, b.h);
	for (const z of [82, 97]) D.push([
		93,
		8.75,
		z,
		109,
		z,
		0,
		0
	]);
	for (const x of [93, 109]) D.push([
		x,
		8.95,
		82,
		x,
		97,
		0,
		0
	]);
	ring(75.9, 69.2, 80.1, 71.8, 2 * C + 2.45);
	const float = (x, z, fn, o) => {
		const r = T.detached(kit.scene, () => {
			fn(K.F(0, 0, 0, 0));
		}), a = new Afloat(r.group, x, z, {
			sea: SEA.y,
			...o
		});
		r.group.name = "afloat";
		kit.dynamic.push(a);
		return a;
	};
	const pallet = (f) => {
		for (const u of [
			-.5,
			0,
			.5
		]) f.box(u, -.02, 0, .1, .09, 1.2, M.woodDark);
		for (let i = 0; i < 6; i++) if (i !== 4) f.box(0, .04, -.52 + i * .208, 1.2, .022, .13, M.wood, { cast: false });
	};
	const drum = (mat) => (f) => {
		f.cyl(0, 0, 0, .29, .88, mat, {
			rz: PI / 2,
			seg: 20
		});
		for (const u of [
			-.15,
			.15,
			-.43,
			.43
		]) f.cyl(u, 0, 0, .302, .022, mat, {
			rz: PI / 2,
			seg: 20,
			cast: false
		});
	};
	const hi = M.port.orange.clone();
	hi.onBeforeCompile = M.port.orange.onBeforeCompile;
	hi.customProgramCacheKey = M.port.orange.customProgramCacheKey;
	hi.color.set(0xe8661c);
	const vest = (f) => {
		for (const s of [-1, 1]) {
			f.rbox(s * .13, .02, .05, .22, .11, .46, .04, hi);
			f.rbox(s * .12, .05, -.27, .11, .1, .2, .035, hi);
			f.box(s * .13, .079, .02, .2, .004, .05, M.plasticWhite, { cast: false });
		}
		f.box(0, .06, .12, .5, .05, .04, M.port.dark, { cast: false });
	};
	const crate = (f) => {
		f.box(0, .05, 0, .9, .62, .7, M.woodDark);
		for (const s of [-1, 1]) for (const y of [-.2, .3]) f.box(0, y, s * .36, .94, .09, .03, M.wood, { cast: false });
	};
	const ball = (f) => {
		f.cyl(0, .02, 0, .26, .34, M.port.red, { seg: 18 });
		f.cyl(0, .02, 0, .3, .16, M.port.red, { seg: 18 });
		f.ring(0, .24, 0, .06, .012, M.galvanized);
	};
	for (const [x, z, fn, y, o] of [
		[
			78.4,
			102.6,
			pallet,
			.02
		],
		[
			80.6,
			106.5,
			vest,
			.02
		],
		[
			79.4,
			119,
			drum(M.painted.blue),
			.04
		],
		[
			84,
			112,
			crate,
			-.18,
			{ roll: .6 }
		],
		[
			108.6,
			105,
			vest,
			.02,
			{ yaw: 2 }
		],
		[
			110.8,
			119.5,
			pallet,
			.02,
			{ yaw: 1 }
		],
		[
			114,
			109,
			drum(M.port.yellow),
			0,
			{ yaw: 1.1 }
		],
		[
			70,
			104.5,
			vest,
			.02,
			{ yaw: .6 }
		],
		[
			58,
			102.3,
			pallet,
			.02,
			{ yaw: 2.2 }
		],
		[
			46,
			106,
			drum(M.painted.green),
			.04,
			{ yaw: .4 }
		],
		[
			33,
			103.8,
			crate,
			-.2,
			{
				yaw: .9,
				roll: .6
			}
		],
		[
			25.2,
			112,
			ball,
			0
		],
		[
			116.5,
			122.5,
			ball,
			0
		],
		[
			102,
			139,
			vest,
			.02,
			{ yaw: 1.4 }
		]
	]) float(x, z, fn, {
		y,
		yaw: .3,
		...o
	});
	const buoy = (x, z, mat, lamp, per, bell) => {
		return float(x, z, (f) => {
			f.cyl(0, 0, 0, 1, .75, mat, { seg: 28 });
			f.cyl(0, .4, 0, 1.04, .07, M.port.dark, { seg: 28 });
			f.cyl(0, -.36, 0, 1.03, .1, M.port.dark, { seg: 28 });
			for (let i = 0; i < 4; i++) {
				const q = i * PI / 2 + .785, c = Math.cos(q), s = Math.sin(q);
				f.tube(V(c * .72, .4, s * .72), V(c * .24, 2.7, s * .24), .035, mat, { seg: 8 });
				f.tube(V(c * .53, 1.3, s * .53), V(-s * .53, 1.3, c * .53), .025, mat, { seg: 6 });
				f.tube(V(c * .36, 2.12, s * .36), V(-s * .36, 2.12, c * .36), .025, mat, { seg: 6 });
			}
			f.cyl(0, 2.72, 0, .3, .05, mat, { seg: 18 });
			f.cyl(0, 2.9, 0, .11, .26, lamp, {
				seg: 18,
				cast: false
			});
			f.cyl(0, 3.05, 0, .14, .05, M.port.dark, { seg: 18 });
			if (bell) {
				f.cyl(0, 1.62, 0, .17, .3, M.brass, { seg: 20 });
				f.cyl(0, 1.45, 0, .23, .07, M.brass, { seg: 20 });
				f.tube(V(0, 1.77, 0), V(0, 2.12, 0), .02, M.port.dark, { seg: 6 });
			}
		}, {
			y: .05,
			roll: 1.5,
			drift: .5
		});
	};
	const red = buoy(66, 128.5, M.port.red, blink(M.lampRed, 4, .6, 1.6), 4, true);
	buoy(47, 121, M.painted.green, blink(M.lampGreen, 4, .6, 3, 2.9), 4);
	let t = 5;
	red.extra = (dt) => {
		const st = kit.level.sea;
		if ((t -= dt) <= 0) {
			t = 5 + Math.random() * 7;
			st?.audio?.play("bell", {
				x: red.g.position.x,
				y: .4,
				z: red.g.position.z
			}, {
				vol: .5,
				ref: 9,
				occlude: false,
				verb: 1.2
			});
		}
	};
	const cloth = M.tarp ||= (() => {
		const c = document.createElement("canvas");
		c.width = c.height = 512;
		const g = c.getContext("2d"), r = rng(31);
		g.fillStyle = "#56603f";
		g.fillRect(0, 0, 512, 512);
		for (let i = 0; i < 260; i++) {
			const a = r() * 6.28, x = r() * 512, y = r() * 512, l = 20 + r() * 90;
			g.strokeStyle = r() < .5 ? `rgba(20,24,14,${.05 + r() * .1})` : `rgba(190,196,160,${.03 + r() * .07})`;
			g.lineWidth = 1 + r() * 3;
			g.beginPath();
			g.moveTo(x, y);
			g.quadraticCurveTo(x + Math.cos(a) * l * .5 + r() * 20, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l);
			g.stroke();
		}
		for (let i = 0; i < 40; i++) {
			const x = r() * 512, y = r() * 512, R = 16 + r() * 60, q = g.createRadialGradient(x, y, 0, x, y, R);
			q.addColorStop(0, `rgba(28,24,14,${.1 + r() * .2})`);
			q.addColorStop(1, "rgba(28,24,14,0)");
			g.fillStyle = q;
			g.fillRect(x - R, y - R, R * 2, R * 2);
		}
		for (let i = 0; i < 512; i += 2) {
			g.fillStyle = i % 4 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.03)";
			g.fillRect(i, 0, 1, 512);
			g.fillRect(0, i, 512, 1);
		}
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.anisotropy = 4;
		const m = M.fabric.clone();
		m.onBeforeCompile = M.fabric.onBeforeCompile;
		m.customProgramCacheKey = M.fabric.customProgramCacheKey;
		m.color.set(0xffffff);
		m.map = t;
		m.roughness = .82;
		m.side = THREE.DoubleSide;
		m.vertexColors = true;
		m.name = "tarp";
		return m;
	})();
	for (const [x, y, z, yaw, w, h, lift] of [
		[
			77.4,
			2 * C + .02,
			40.05,
			0,
			3.4,
			2.5,
			.35
		],
		[
			79.86,
			2 * C + 2.3,
			70.55,
			PI / 2,
			1.9,
			1.7,
			.45
		],
		[
			47.8,
			3 * C + .02,
			66.95,
			PI,
			2.8,
			2.9,
			.3
		],
		[
			98.6,
			2 * C,
			72.05,
			0,
			3,
			2.2,
			.35
		]
	]) kit.dynamic.push(new Tarp(kit.scene, P.F(x, y, z, yaw), w, h, cloth, { lift }));
}
// src/maps/pier9/index.js
var C = 2.6;
var OFFICE = 3, TRACK = -3.1;
var SEA = {
	z: 100,
	y: -1.5
};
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
	floor: "asphalt",
	wall: "corridor",
	...o
});
var R = (key, name, x0, z0, x1, z1, h, o = {}) => zones.push({
	key,
	name,
	x0,
	z0,
	x1,
	z1,
	h,
	floor: "shopFloor",
	wall: "metroPlant",
	...o
});
var G = (x0, z0, x1, z1, mat) => ground.push([
	x0,
	z0,
	x1,
	z1,
	mat
]);
/** containers stacked `n` high, seen and shot but not walked on. Listed for dress.js, which draws them */
var STACKS = [], TOPS = [];
var stack = (x0, z0, x1, z1, n, o = {}) => {
	blocks.push({
		x0,
		z0,
		x1,
		z1,
		h: n * C,
		bare: true,
		kind: "metal"
	});
	STACKS.push({
		x0,
		z0,
		x1,
		z1,
		n,
		...o
	});
};
/** containers you can stand on, `n` high: ground at n * C */
var top = (key, x0, z0, x1, z1, n = 1, o = {}) => {
	Z(key, "CONTAINER YARD", x0, z0, x1, z1, {
		lift: n * C,
		bare: true,
		kind: "metal",
		floor: "floorDiamond",
		...o
	});
	if (!o.plain) TOPS.push({
		x0,
		z0,
		x1,
		z1,
		n,
		...o
	});
};
var house = (x0, z0, x1, z1, h, wall, o = {}) => blocks.push({
	x0,
	z0,
	x1,
	z1,
	h,
	wall,
	roof: "roofTar",
	...o
});
Z("yard", "CONTAINER YARD", 4, 4, 146, 100);
Z("checkpoint", "HARBOR GATE", 40, 4, 72, 31);
Z("siding", "RAIL SIDING", 4, 20, 40, 44);
Z("avenue", "CENTRAL AVENUE", 34, 48, 124, 57);
Z("west", "WEST YARD", 4, 45, 42, 78);
Z("court", "EAST COURT", 102, 48, 130, 70);
Z("apron", "PIER 9 APRON", 4, 78, 130, 100, { floor: "slab" });
Z("pier", "PIER 9", 96, 100, 106, 132, { floor: "slab" });
Z("pierhead", "PIER HEAD", 90, 126, 112, 136, { floor: "slab" });
Z("mole", "WEST MOLE", 14, 100, 22, 128, { floor: "slab" });
Z("molehead", "STORM CHAIN WINCH", 10, 124, 26, 134, { floor: "slab" });
for (const [x0, z0, x1, z1] of [[
	0,
	100,
	150,
	140
]]) blocks.push({
	x0,
	z0,
	x1,
	z1,
	h: -6,
	sea: true
});
house(4, 4, 40, 20, 6.2, "brickDark", { key: "terminal" });
R("platform", "PIER 9 TERMINAL", 5, 6, 32, 19, 1.6, {
	lift: TRACK,
	wall: "metroTile",
	floor: "floorConcrete"
});
R("tstair", "PIER 9 TERMINAL", 32, 10, 39, 15, 3.2, {
	wall: "metroTile",
	ramp: {
		axis: "x",
		a: 32,
		b: 38,
		y0: TRACK,
		y1: 0
	}
});
doors.push([
	39,
	11,
	39,
	13
]);
house(72, 4, 146, 31, 9.5, "sidingSlate");
house(40, 4, 50, 9, 3.4, "concrete");
house(60, 4, 72, 9, 3.4, "concrete");
house(66, 12, 71, 18, 3, "sidingTan");
house(40, 31, 53, 33, 3.4, "concrete");
house(61, 31, 72, 33, 3.4, "concrete");
for (const [x0, x1] of [[5, 17], [19, 31]]) Z("wagon", "RAIL SIDING", x0, 26, x1, 29, {
	lift: 1.1,
	bare: true,
	kind: "metal",
	floor: "floorDiamond"
});
Z("wagon", "RAIL SIDING", 12, 35, 24, 38, {
	lift: 1.1,
	bare: true,
	kind: "metal",
	floor: "floorDiamond"
});
stack(5, 26, 11, 29, 1.423, { on: 1.1 });
house(4, 44, 42, 45, 3.4, "concrete");
stack(42, 35, 54, 40, 2);
top("rowA", 58, 35, 70, 40);
stack(74, 35, 86, 40, 2);
stack(90, 35, 102, 40, 3);
top("rampTop", 74, 41, 77, 44, 1);
Z("ramp", "CONTAINER YARD", 77, 41, 84, 44, {
	bare: true,
	kind: "metal",
	floor: "floorDiamond",
	ramp: {
		axis: "x",
		a: 84,
		b: 77,
		y0: 0,
		y1: C,
		smooth: true
	}
});
house(40, 45, 42, 49, 3.4, "concrete");
stack(42, 44, 54, 49, 2);
top("fallenB1", 54, 44, 58, 49, 1, { wreck: 1 });
top("rowB", 58, 44, 70, 49);
top("bridge", 70, 44, 74, 49, 1, { wreck: 2 });
top("rowB", 74, 44, 86, 49);
stack(86, 44, 90, 49, 1.62, { wreck: 3 });
stack(90, 44, 102, 49, 3);
stack(102, 31, 124, 49, 3, { along: "z" });
Z("stairB", "CONTAINER YARD", 62, 49, 64, 54, {
	bare: true,
	kind: "metal",
	floor: "floorDiamond",
	ramp: {
		axis: "z",
		a: 54,
		b: 49,
		y0: 0,
		y1: C
	}
});
top("rowC", 42, 58, 54, 63);
stack(58, 58, 70, 63, 2);
top("rowC", 74, 58, 86, 63);
stack(90, 58, 102, 63, 2);
stack(42, 67, 54, 72, 3);
top("rowD", 58, 67, 70, 72);
top("fallenD", 70, 67, 74, 72, 1, { wreck: 1 });
top("control", 74, 67, 86, 72, 2, { name2: "CRANE CONTROL" });
top("landing", 86, 69, 89, 72);
Z("stairD1", "CRANE CONTROL", 89, 70, 94, 72, {
	bare: true,
	kind: "metal",
	floor: "floorDiamond",
	ramp: {
		axis: "x",
		a: 94,
		b: 89,
		y0: 0,
		y1: C
	}
});
Z("stairD2", "CRANE CONTROL", 81, 72, 86, 74, {
	bare: true,
	kind: "metal",
	floor: "floorDiamond",
	ramp: {
		axis: "x",
		a: 86,
		b: 81,
		y0: C,
		y1: 2 * C
	}
});
top("landing2", 86, 72, 89, 74);
top("control", 78, 72, 81, 74, 2, {
	plain: 1,
	name2: "CRANE CONTROL"
});
stack(96, 67, 106, 72, 2);
house(8, 48, 20, 56, 4.2, "block", { key: "switch" });
R("switchroom", "SUBSTATION", 9, 49, 19, 55, 3.4, { wall: "metroPlant" });
doors.push([
	19,
	51,
	19,
	52
], [
	12,
	55,
	13,
	55
]);
house(4, 73, 10, 98, 6.5, "sidingSlate");
stack(26, 76, 38, 81, 2);
house(124, 31, 146, 57, 8.5, "sidingGray", { key: "workshop" });
R("workshop", "CRANE WORKSHOP", 125, 32, 145, 56, 7.4, {});
doors.push([
	124,
	50,
	124,
	54
], [
	134,
	56,
	136,
	56
]);
house(130, 62, 146, 100, 9, "sidingSlate");
house(114, 70, 130, 83, 7, "sidingCream", { key: "office" });
R("office", "HARBOR OFFICE", 115, 71, 129, 82, 5.9, {
	lift: 3,
	floor: "floorTile",
	wall: "harborOffice"
});
Z("officeStair", "HARBOR OFFICE", 106, 75, 112, 77, {
	bare: true,
	kind: "metal",
	floor: "floorDiamond",
	ramp: {
		axis: "x",
		a: 106,
		b: 112,
		y0: 0,
		y1: 3
	}
});
Z("officeLanding", "HARBOR OFFICE", 112, 75, 114, 77, {
	lift: 3,
	bare: true,
	kind: "metal",
	floor: "floorDiamond"
});
doors.push([
	114,
	75,
	114,
	76
]);
windows.push([
	118,
	82,
	120,
	82
], [
	123,
	82,
	125,
	82
], [
	114,
	79,
	114,
	80
], [
	114,
	72,
	114,
	73
], [
	118,
	70,
	120,
	70
]);
stack(46, 78, 52, 81, 1);
stack(112, 88, 118, 91, 1);
stack(118, 86, 124, 91, 2);
top("single", 62, 86, 68, 89);
top("single", 88, 84, 94, 87);
house(14, 116, 18, 122, 3.2, "concrete");
G(4, 20, 40, 44, "ballast");
G(5, 97, 130, 100, "slab");
var pier9_default = {
	id: "pier9",
	name: "PIER 9",
	subtitle: "CONTAINER YARD — 11:20",
	W: 150,
	D: 140,
	chunk: 24,
	outdoor: true,
	relief: true,
	port: true,
	models: [
		"portbox",
		"portset",
		"metrocar",
		"metroset",
		"tug"
	],
	climb: 2.7,
	drop: 5.3,
	zones,
	doors,
	windows,
	innerWalls,
	blocks,
	ground,
	borderH: 3.4,
	borderWall: "concrete",
	borderTop: "foundation",
	quayWall: "quay",
	rain: 1,
	sea: SEA,
	storm: { every: [16, 42] },
	circuits: ["harbor"],
	viewFar: 420,
	ambience: [
		[
			"fire",
			44.5,
			1.6,
			28.4,
			.65,
			3.5
		],
		[
			"hum",
			14,
			3,
			52,
			.08,
			2
		],
		[
			"hum",
			18,
			2,
			65,
			.07,
			3
		],
		[
			"machine",
			142,
			1.2,
			33,
			.3,
			3
		],
		[
			"hum",
			135,
			6,
			44,
			.08,
			3
		],
		[
			"drips",
			20,
			-2.1,
			12,
			.5,
			3
		],
		[
			"drips",
			126,
			1,
			40,
			.35,
			3
		]
	],
	atmosphere: {
		sky: {
			cover: .16,
			stars: 0,
			moonR: 1e-4,
			moonColor: [
				0,
				0,
				0
			],
			zenith: [
				.3,
				.335,
				.365
			],
			horizon: [
				.46,
				.5,
				.53
			],
			glow: [
				0,
				0,
				0
			],
			cloudLit: [
				.36,
				.395,
				.425
			]
		},
		moonColor: 0xc8d4e0,
		moonIntensity: .34,
		moonVol: .1,
		fog: {
			density: .02,
			color: [
				.05,
				.056,
				.062
			],
			far: .0085
		},
		exposure: {
			key: .21,
			maxE: 4.2
		}
	},
	spawns: [
		[53, 6],
		[57, 6],
		[55, 11],
		[6, 23],
		[6, 32],
		[6, 41],
		[34, 42],
		[28, 40],
		[41.5, 34],
		[56, 42],
		[72, 34],
		[88, 42],
		[88, 33.5],
		[100.5, 42],
		[64, 37],
		[56, 37],
		[72, 42],
		[36, 46.5],
		[40, 55],
		[6, 47],
		[22, 46.5],
		[6, 70],
		[24, 71],
		[36, 73],
		[12, 71],
		[56, 60],
		[72, 59],
		[88, 61],
		[104, 64],
		[112, 50],
		[122, 50],
		[108, 60],
		[122, 65],
		[127, 59],
		[56, 69],
		[48, 65],
		[64, 65],
		[78, 65],
		[94, 65],
		[64, 69],
		[48, 60],
		[80, 60],
		[14, 80],
		[13, 96],
		[30, 86],
		[40, 75],
		[58, 76],
		[70, 76],
		[110, 73],
		[128, 86],
		[126, 97],
		[115, 94],
		[44, 97],
		[18, 104],
		[18, 124],
		[133, 40],
		[136, 34],
		[128, 54],
		[6.5, 13],
		[30, 7]
	],
	playerStart: [
		30.5,
		TRACK,
		12.5
	],
	waveTypes: [[
		"drowned",
		1,
		.45,
		.04,
		.35,
		"SOMETHING IN THE WATER"
	]],
	survivalStart: {
		pos: [
			57,
			0,
			27
		],
		yaw: Math.PI
	},
	menuStage: {
		at: [103, 126],
		yaw: .1,
		type: "drowned",
		maxE: 4,
		key: .1,
		cam: [
			2.7,
			.5,
			1
		],
		tilt: 1.6,
		rimH: 4.9
	},
	corpses: [
		[
			50,
			20,
			"walker"
		],
		[
			59,
			28,
			"runner"
		],
		[
			56,
			41.5,
			"walker"
		],
		[
			80,
			53,
			"walker"
		],
		[
			46,
			52,
			"walker"
		],
		[
			66,
			76,
			"runner"
		],
		[
			100,
			92,
			"walker"
		],
		[
			14,
			64,
			"walker"
		],
		[
			118,
			60,
			"walker"
		],
		[
			101,
			118,
			"walker"
		]
	],
	dress: dressPier9
};
export { C, OFFICE, SEA, STACKS, TOPS, TRACK, pier9_default as default };
