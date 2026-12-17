"use strict";
/**
 * Sabri Studios — production workflow helpers (Higgsfield workshop, part 2:
 * the live scene build). Free-route principles only; no paid model is assumed.
 * Works in Node (CommonJS) and in the browser (window.KanoProduction).
 */

function req(cond, msg) { if (!cond) throw new Error(msg); }
function cleanList(list) {
  return (list || []).map(function (x) { return String(x).trim(); }).filter(Boolean);
}

/**
 * Explicit audio direction for a generation. Lesson: if you say nothing about
 * sound, the model invents background voices. State dialogue (quoted) or its
 * absence, list the only SFX allowed, and keep music out of the generation —
 * music is added in the edit on its own track so takes can be intercut.
 */
function audioDirection(audio) {
  audio = audio || {};
  var sfx = cleanList(audio.sfx);
  var parts = [];
  if (audio.dialogue) parts.push("the only speech is the line \"" + String(audio.dialogue).trim() + "\"");
  else parts.push("no dialogue, no background voices, nobody speaks");
  parts.push(sfx.length ? "only these sound effects: " + sfx.join(", ") : "minimal natural sound only");
  parts.push("no music in the generation (music is added in the edit on a separate track)");
  return parts.join("; ");
}

/**
 * Location finishing: grey layout first, then one texture swatch image per
 * material/object in the layout, then combine layout + swatches so texture
 * comes from the swatches and geometry/light from the layout.
 */
function locationTexturePlan(location, materials) {
  req(location && location.name, "locationTexturePlan: location.name is required");
  var mats = cleanList(materials);
  req(mats.length, "locationTexturePlan: at least one material is required — swatches are per material");
  return {
    name: location.name,
    steps: [
      "Pick the grey clay layout (geometry, anchor, three-quarter angle) before any texture.",
      "Generate one texture swatch image per material: " + mats.join(", ") + ".",
      "Combine the grey layout with all swatches in one image edit; layout and light direction must not move.",
      "Check the finished still: light has a visible source, shadows fall on the correct side, anchor reads clearly."
    ],
    swatches: mats.map(function (m) { return { material: m, prompt: "texture swatch of " + m + ", flat even light, full frame, no objects, no text" }; }),
    combinePrompt: "Apply the supplied texture swatches to this exact grey location layout of " + location.name +
      ": keep the geometry, camera angle, anchor positions and light direction identical, " +
      "take only surface texture and colour from the swatches, photorealistic, no text, no watermark",
    negativePrompt: "moved geometry, new objects, changed light direction, plastic texture, over-sharpening, text, watermark"
  };
}

/**
 * Costume variation: outfits are generated separately, then combined with the
 * BASE face image — never by editing the already-edited sheet (a second edit
 * layer introduces new texture slop). Each look is saved as its own Element
 * version/state with its own Video ID.
 */
function costumeVariationPlan(character, outfit, options) {
  req(character && character.name, "costumeVariationPlan: character.name is required");
  req(outfit && String(outfit).trim(), "costumeVariationPlan: outfit description is required");
  options = options || {};
  var state = options.state || "outfit2";
  return {
    character: character.name,
    state: state,
    steps: [
      "Generate outfit options separately on a plain grey background (batch, then pick one).",
      "Combine the picked outfit with the BASE face image of " + character.name + " — not with an already-edited sheet.",
      "Build the three-panel character sheet for this look the same way as the base sheet.",
      "Save it as a separate Element (@" + character.name + "_" + state + "_v1) and make a matching Video ID for this look."
    ],
    rules: [
      "Always return to the base layer; edits on edits destroy texture.",
      "One Element per look/state — the model has no memory, the asset carries the context."
    ]
  };
}

/**
 * Asset-lock test: before building a scene, one short video (close-up, then a
 * medium walking shot) judged ONLY on consistency — face, location, light,
 * textures, morphing. Directing, shot size and sound are explicitly ignored.
 * If it passes, the character + location Elements are locked for the scene.
 */
function assetLockTest(characterTag, locationTag, options) {
  req(characterTag && /^@/.test(characterTag), "assetLockTest: characterTag must be an @tag");
  req(locationTag && /^@/.test(locationTag), "assetLockTest: locationTag must be an @tag");
  options = options || {};
  var seconds = options.seconds || 8;
  return {
    seconds: seconds,
    shots: [
      { n: 1, size: "close-up", action: characterTag + " face close-up in " + locationTag + ", looks toward camera, natural blink" },
      { n: 2, size: "medium", action: characterTag + " walks through " + locationTag + ", camera holds" }
    ],
    audio: audioDirection({ sfx: ["natural footsteps"] }),
    judgeOnly: ["same face as the approved sheet", "same location layout and anchor",
      "light direction consistent", "textures hold (no plastic/over-sharpened surfaces)", "no morphing"],
    ignore: ["directing", "shot size and angle choices", "sound design", "performance"],
    passRule: "Lock both Elements only if every judgeOnly item passes; otherwise fix the asset, not the scene prompt."
  };
}

/**
 * Grey-block previs for a complex camera move: build and approve the previs
 * first (direction, duration, distance), render it, then feed the render plus
 * the approved Elements to the video model. The previs must stay grey and
 * detail-free — coloured lines or texture in the previs contaminate the
 * result because the model tries to keep them.
 */
function previsPlan(move) {
  req(move && move.description, "previsPlan: move.description is required");
  return {
    description: String(move.description).trim(),
    steps: [
      "Build the move as grey blocks only (Three.js/Blender): no colour, no texture, no text, no detail lines.",
      "Approve the previs itself first: direction of travel, transition duration, camera distance, who it passes.",
      "Render the approved previs and use it as the camera/blocking input together with the approved Elements.",
      "Judge the result on camera move and blocking first; cut the take early if the tail drifts."
    ],
    rules: [
      "Anything drawn in the previs, the model tries to keep — leave detail out so it invents from the Elements.",
      "A storyboard sketch goes to the prompt writer, not into the video model; a grey previs render is the opposite."
    ]
  };
}

/**
 * Intercut edit plan: generations are production takes. Pick the best take
 * per shot (shots from different generations intercut fine when Elements are
 * locked), keep the rest as backups, then edit: cut dead space, cut on
 * action, check for extra frames, and fix sound only after picture lock.
 * selections: [{shot, take, reason?}] — exactly one selection per shot.
 */
function intercutEditPlan(selections, options) {
  req(Array.isArray(selections) && selections.length, "intercutEditPlan: selections must be a non-empty array");
  var seen = {};
  selections.forEach(function (s) {
    req(s && s.shot != null && s.take, "intercutEditPlan: each selection needs shot and take");
    req(!seen[s.shot], "intercutEditPlan: shot " + s.shot + " selected twice — pick one take per shot");
    seen[s.shot] = true;
  });
  options = options || {};
  return {
    timeline: selections.slice().sort(function (a, b) { return a.shot - b.shot; })
      .map(function (s) { return { shot: s.shot, take: s.take, reason: s.reason || null }; }),
    backups: "Keep every unselected take as a labelled backup; do not delete generations.",
    editRules: [
      "Build the scene on the timeline as you go; do not generate a pile of shots blind.",
      "Cut dead space; cut on action so cause and effect land together.",
      "Check every cut for an extra stray frame.",
      "A continuity break that spoils a reveal (something visible before its introduction) means regenerate or cut that shot; a minor side/hand swap that resolves itself can pass — judge severity, do not re-roll everything.",
      "Prefer keeping consecutive shots from one take when music continuity matters."
    ],
    soundRules: [
      "Sound will not cut cleanly across generations: lock picture first, then fix sound.",
      "Music lives on its own track" + (options.musicTrack ? " (" + options.musicTrack + ")" : "") + "; sound design is built after the edit, not inside generations.",
      "An agent may assemble a first cut, but a human reviews it — agents miss frames and add stray ones."
    ]
  };
}

var api = { audioDirection: audioDirection, locationTexturePlan: locationTexturePlan,
  costumeVariationPlan: costumeVariationPlan, assetLockTest: assetLockTest,
  previsPlan: previsPlan, intercutEditPlan: intercutEditPlan };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.KanoProduction = api;
