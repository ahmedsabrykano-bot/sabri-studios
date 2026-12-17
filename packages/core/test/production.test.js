"use strict";
const assert = require("assert");
const P = require("../src/production.js");

// Audio direction: silence about sound = invented background voices
const silent = P.audioDirection({ sfx: ["a doorbell rings once"] });
assert.ok(silent.includes("no dialogue, no background voices"));
assert.ok(silent.includes("only these sound effects: a doorbell rings once"));
assert.ok(silent.includes("no music in the generation"));
const spoken = P.audioDirection({ dialogue: "ألو؟ مين؟" });
assert.ok(spoken.includes('"ألو؟ مين؟"'));
assert.ok(!spoken.includes("no dialogue"));

// Location texture swatches: one per material, layout must not move
const loc = P.locationTexturePlan({ name: "Youssef hallway" }, ["worn wood door", "cracked plaster", "bare bulb glass"]);
assert.strictEqual(loc.swatches.length, 3);
assert.ok(loc.combinePrompt.includes("keep the geometry"));
assert.ok(loc.negativePrompt.includes("moved geometry"));
assert.throws(() => P.locationTexturePlan({ name: "X" }, []), /at least one material/);

// Costume variation: back to the base layer, separate Element per look
const costume = P.costumeVariationPlan({ name: "Youssef" }, "smart casual jacket", { state: "office" });
assert.ok(costume.steps.join(" ").includes("BASE face image"));
assert.ok(costume.steps.join(" ").includes("@Youssef_office_v1"));
assert.ok(costume.rules.join(" ").includes("edits on edits"));
assert.throws(() => P.costumeVariationPlan({ name: "Youssef" }, ""), /outfit/);

// Asset-lock test: 8s, close-up + medium, judged only on consistency
const lock = P.assetLockTest("@Youssef_v1", "@YoussefFlat_v1");
assert.strictEqual(lock.seconds, 8);
assert.strictEqual(lock.shots.length, 2);
assert.ok(lock.judgeOnly.includes("no morphing"));
assert.ok(lock.ignore.includes("sound design"));
assert.ok(lock.audio.includes("no background voices"));
assert.throws(() => P.assetLockTest("Youssef", "@Flat_v1"), /@tag/);

// Previs: grey blocks only, approve before render, no contamination
const previs = P.previsPlan({ description: "fly from the speakers toward the mountain" });
assert.ok(previs.steps.join(" ").includes("grey blocks only"));
assert.ok(previs.rules.join(" ").includes("model tries to keep"));
assert.throws(() => P.previsPlan({}), /description/);

// Intercut: one take per shot, timeline order, sound after picture lock
const edit = P.intercutEditPlan([
  { shot: 2, take: "gen2", reason: "sharper zoom" },
  { shot: 1, take: "gen1" },
  { shot: 3, take: "gen1", reason: "keeps music continuity" }
], { musicTrack: "A3" });
assert.deepStrictEqual(edit.timeline.map((t) => t.shot), [1, 2, 3]);
assert.ok(edit.editRules.join(" ").includes("extra stray frame"));
assert.ok(edit.soundRules.join(" ").includes("lock picture first"));
assert.ok(edit.soundRules.join(" ").includes("A3"));
assert.throws(() => P.intercutEditPlan([{ shot: 1, take: "a" }, { shot: 1, take: "b" }]), /selected twice/);
assert.throws(() => P.intercutEditPlan([]), /non-empty/);

console.log("OK — production tests passed (audio, swatches, costume base-layer, asset-lock, previs, intercut)");
