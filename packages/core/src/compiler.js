"use strict";
/**
 * Sabri Studios — prompt compiler (clean-room, original code).
 * Compiles structured shot choices into a model-ready prompt.
 * Works in Node (CommonJS) and in the browser (window.KanoCompiler).
 */

var ASPECTS = {
  "9:16": "vertical 9:16 composition",
  "16:9": "widescreen 16:9 composition",
  "1:1": "square 1:1 composition",
  "4:5": "portrait 4:5 composition",
  "2.39:1": "cinematic 2.39:1 anamorphic composition"
};

var DEFAULT_NEGATIVE =
  "blurry, distorted face, extra fingers, deformed hands, watermark, " +
  "low quality, jittery motion, morphing identity, text artifacts";

var Elements = null;
if (typeof module !== "undefined" && module.exports) { try { Elements = require("./elements.js"); } catch (e) { Elements = null; } }
if (!Elements && typeof window !== "undefined" && window.KanoElements) Elements = window.KanoElements;

function frag(preset) {
  if (!preset) return null;
  if (typeof preset === "string") return preset;
  return preset.prompt || null;
}

/**
 * @param {Object} shot
 * @param {string} shot.subject       Who/what is in frame (required).
 * @param {string} [shot.action]      What the subject does.
 * @param {string} [shot.setting]     Where it happens.
 * @param {Object|string} [shot.cameraMove] Preset object or raw fragment.
 * @param {Object|string} [shot.lens]
 * @param {Object|string} [shot.lighting]
 * @param {Object|string} [shot.emotion]
 * @param {Object|string} [shot.vfx]
 * @param {Object} [shot.character]   Character sheet (consistency anchor).
 * @param {number} [shot.duration]    Seconds.
 * @param {string} [shot.aspect]      e.g. "9:16".
 * @param {string} [shot.style]       Extra style fragment.
 * @param {string} [shot.negative]    Extra negative terms.
 * @returns {{prompt:string, negativePrompt:string, meta:Object}}
 */
function compilePrompt(shot) {
  if (!shot || !shot.subject || !String(shot.subject).trim()) {
    throw new Error("compilePrompt: shot.subject is required");
  }
  // Elements/@tag: shot.registry (createRegistry result) or shot.elements (array of defs).
  // @tags in subject/action/setting expand to the element's identity anchor.
  var registry = shot.registry || null;
  if (!registry && shot.elements && Elements) registry = Elements.createRegistry(shot.elements);
  var usedElements = [];
  function resolveTags(text) {
    if (!registry || text == null) return text;
    var r = registry.resolve(String(text));
    r.used.forEach(function (t) { if (usedElements.indexOf(t) === -1) usedElements.push(t); });
    return r.text;
  }

  var parts = [];
  parts.push(resolveTags(String(shot.subject).trim()));
  if (shot.character) parts.push(characterAnchor(shot.character));
  if (shot.action) parts.push(resolveTags(String(shot.action).trim()));
  if (shot.setting) parts.push("in " + resolveTags(String(shot.setting).trim()));
  if (shot.dialogue) parts.push("speaks the line \"" + String(shot.dialogue).trim() + "\"");
  var emo = frag(shot.emotion); if (emo) parts.push(emo);
  var vfx = frag(shot.vfx); if (vfx) parts.push(vfx);
  var cam = frag(shot.cameraMove); if (cam) parts.push(cam);
  var lens = frag(shot.lens); if (lens) parts.push(lens);
  var light = frag(shot.lighting); if (light) parts.push(light);
  if (shot.style) parts.push(String(shot.style).trim());
  var aspect = ASPECTS[shot.aspect] || null;
  if (aspect) parts.push(aspect);
  if (shot.duration) parts.push(shot.duration + " second shot, smooth continuous motion");
  parts.push("photorealistic, cinematic color grade, high detail");

  var negative = DEFAULT_NEGATIVE;
  if (shot.negative) negative += ", " + String(shot.negative).trim();
  if (shot.character) negative += ", changing face, different person, inconsistent outfit";

  return {
    prompt: parts.join(", "),
    negativePrompt: negative,
    meta: {
      duration: shot.duration || null,
      aspect: shot.aspect || null,
      cameraMoveId: (shot.cameraMove && shot.cameraMove.id) || null,
      vfxId: (shot.vfx && shot.vfx.id) || null,
      hasCharacter: !!shot.character,
      elements: usedElements
    }
  };
}

/** Build a consistency anchor string from a character sheet. */
function characterAnchor(c) {
  var bits = [];
  if (c.name) bits.push("character " + c.name);
  if (c.age) bits.push(c.age + " years old");
  if (c.appearance) bits.push(c.appearance);
  if (c.hair) bits.push(c.hair + " hair");
  if (c.outfit) bits.push("wearing " + c.outfit);
  if (c.signature) bits.push(c.signature);
  bits.push("same face and identity in every shot, consistent character");
  return bits.join(", ");
}

/** Compile a storyboard: array of shots sharing one character. */
function compileStoryboard(shots, character) {
  if (!Array.isArray(shots) || shots.length === 0) {
    throw new Error("compileStoryboard: shots must be a non-empty array");
  }
  return shots.map(function (s, i) {
    var out = compilePrompt(Object.assign({}, s, { character: character || s.character }));
    out.meta.shotIndex = i;
    return out;
  });
}

var api = { compilePrompt: compilePrompt, compileStoryboard: compileStoryboard, characterAnchor: characterAnchor, ASPECTS: ASPECTS };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.KanoCompiler = api;
