"use strict";
const assert = require("assert");
const E = require("../src/elements.js");
const { compilePrompt } = require("../src/compiler.js");

// Elements: named, versioned, per-state tags
const youssef = E.createElement({ name: "Youssef", kind: "character", version: 1,
  description: "Youssef, Egyptian man in his late 20s, short black hair, small mole on left cheek, dark hoodie",
  sheet: "characters/youssef/sheets/youssef_v1.png" });
assert.strictEqual(youssef.tag, "@Youssef_v1");
const injured = E.createElement({ name: "Youssef", kind: "character", state: "injured", version: 1,
  description: "Youssef with a bandaged left hand" });
assert.strictEqual(injured.tag, "@Youssef_injured_v1");
assert.throws(() => E.createElement({ name: "X", kind: "vehicle", description: "x" }), /kind must be/);
assert.throws(() => E.createElement({ name: "X", kind: "prop" }), /description is required/);

const flat = E.createElement({ name: "YoussefFlat", kind: "location", version: 2,
  description: "small Cairo apartment hallway, worn wooden door, bare hanging bulb",
  anchor: "the wooden door" });
const reg = E.createRegistry([youssef, injured, flat]);
assert.throws(() => reg.register(youssef), /duplicate/);
const r = reg.resolve("@Youssef_v1 stands frozen in @YoussefFlat_v2");
assert.ok(r.text.includes("mole on left cheek"));
assert.ok(r.text.includes("same face and identity"));
assert.ok(r.text.includes("anchor: the wooden door"));
assert.deepStrictEqual(r.used, ["@Youssef_v1", "@YoussefFlat_v2"]);
assert.throws(() => reg.resolve("@Nobody_v1 enters"), /unknown element tag/);

// Compiler integration: @tags expand, dialogue quoted, meta lists elements
const out = compilePrompt({
  subject: "@Youssef_v1", action: "stares at the door in @YoussefFlat_v2",
  dialogue: "ألو؟ مين؟", duration: 6, aspect: "9:16", registry: reg
});
assert.ok(out.prompt.includes("mole on left cheek"));
assert.ok(out.prompt.includes('"ألو؟ مين؟"'));
assert.deepStrictEqual(out.meta.elements, ["@Youssef_v1", "@YoussefFlat_v2"]);
assert.throws(() => compilePrompt({ subject: "@Ghost_v1", registry: reg }), /unknown element tag/);
// elements array form also works
const out2 = compilePrompt({ subject: "@Youssef_v1 waits", elements: [youssef] });
assert.ok(out2.prompt.includes("dark hoodie"));

// Character sheet template: grey, face close-up + faceless wide panels
const sheet = E.characterSheetTemplate({ name: "Youssef", age: 28, appearance: "Egyptian man, mole on left cheek",
  hair: "short black", outfit: "dark hoodie", state: "before" });
assert.strictEqual(sheet.panels.length, 3);
assert.ok(sheet.prompt.includes("neutral grey"));
assert.ok(sheet.prompt.includes("face close-up"));
assert.ok(sheet.prompt.includes("face not visible"));
assert.ok(sheet.negativePrompt.includes("face in the wide panels"));

// Video ID: two panels, quoted sample line, voice designed first
const vid = E.videoIdTemplate({ name: "Youssef", outfit: "dark hoodie" }, "ألو؟ يوسف، متفتحش الباب", "tense young Egyptian man, whispering");
assert.strictEqual(vid.panels.length, 2);
assert.ok(vid.prompt.includes('"ألو؟ يوسف، متفتحش الباب"'));
assert.strictEqual(vid.voice.sampleLine, "ألو؟ يوسف، متفتحش الباب");
assert.throws(() => E.videoIdTemplate({ name: "Youssef" }), /sampleLine is required/);

// Shot list: contact shot first (2s, unusable), packing into generations
const list = E.buildShotList([
  { size: "close-up", angle: "eye level", action: "Youssef hears the ring", seconds: 8 },
  { size: "medium", angle: "over shoulder", action: "he approaches the door", dialogue: "مين؟", seconds: 12 },
  { size: "close-up", angle: "low", action: "hand stops on the handle", seconds: 10 }
], { clipLimit: 30 });
assert.strictEqual(list.shots[0].angle, "contact shot");
assert.strictEqual(list.shots[0].seconds, 2);
assert.strictEqual(list.shots[0].usable, false);
assert.strictEqual(list.usableSeconds, 30);
assert.strictEqual(list.generations.length, 2); // 2+8+12=22, then 10 alone
assert.ok(list.generations.every((g) => g.seconds <= 30));
assert.throws(() => E.buildShotList([{ size: "wide", action: "x", seconds: 3 }]), /not ready to shoot/);

// QC: three levels, fix bottom-up
const qc = E.qcChecklist();
assert.deepStrictEqual(qc.map((l) => l.level), ["integrity", "logic", "cinema"]);
const allPass = {}; qc.forEach((l) => l.items.forEach((it) => { allPass[it.id] = true; }));
assert.strictEqual(E.evaluateQC(allPass).pass, true);
const bad = Object.assign({}, allPass, { "no-morphing": false, "motivated-light": false });
const verdict = E.evaluateQC(bad);
assert.strictEqual(verdict.pass, false);
assert.strictEqual(verdict.fixFirst, "integrity"); // bottom-up, not cinema first
assert.strictEqual(E.evaluateQC({}).pass, false);

console.log("OK — elements tests passed (tags, registry, compiler @tag, sheet, video-id, shot-list, QC)");
