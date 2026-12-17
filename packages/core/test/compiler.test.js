"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { compilePrompt, compileStoryboard } = require("../src/compiler.js");

const presets = (name) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "../../../data/presets", name), "utf8"));

const cameras = presets("camera-moves.json");
const vfx = presets("vfx.json");
assert.ok(cameras.length >= 60, "need >=60 camera moves, got " + cameras.length);
assert.ok(vfx.length >= 25, "need >=25 vfx presets, got " + vfx.length);
for (const p of cameras.concat(vfx)) {
  assert.ok(p.id && p.name_en && p.name_ar && p.prompt, "preset missing fields: " + JSON.stringify(p));
}

const out = compilePrompt({
  subject: "a young Egyptian actor",
  action: "walks through a rainy Cairo alley",
  setting: "old Cairo at night",
  cameraMove: cameras.find((c) => c.id === "orbit-180"),
  vfx: vfx.find((v) => v.id === "dissolve-particles"),
  character: { name: "Mazag", age: 27, hair: "black curly", outfit: "dark coat" },
  duration: 5,
  aspect: "9:16"
});
assert.ok(out.prompt.includes("young Egyptian actor"));
assert.ok(out.prompt.includes("orbits 180"));
assert.ok(out.prompt.includes("same face and identity"));
assert.ok(out.prompt.includes("vertical 9:16"));
assert.ok(out.negativePrompt.includes("changing face"));
assert.strictEqual(out.meta.cameraMoveId, "orbit-180");

assert.throws(() => compilePrompt({}), /subject is required/);

const board = compileStoryboard(
  [{ subject: "Mazag", action: "opens a door" }, { subject: "Mazag", action: "steps into light" }],
  { name: "Mazag", outfit: "dark coat" }
);
assert.strictEqual(board.length, 2);
assert.ok(board.every((s) => s.prompt.includes("consistent character")));

console.log("OK — compiler tests passed (" + cameras.length + " camera moves, " + vfx.length + " vfx)");
console.log("Sample prompt:", out.prompt);
