"use strict";
/**
 * Sabri Studios — Elements / @tag asset system.
 * Practical implementation of the Higgsfield workshop lesson:
 * assets before video. Anything appearing in more than two shots becomes a
 * named, versioned Element (character / location / prop) referenced as
 * @Name_state_vN in prompts, so identity is carried by the asset, not by
 * re-describing it every generation.
 * Works in Node (CommonJS) and in the browser (window.KanoElements).
 */

var KINDS = ["character", "location", "prop"];

function slug(name) {
  return String(name || "").trim().replace(/\s+/g, "_").replace(/[^\w\u0600-\u06FF-]/g, "");
}

/**
 * Create one Element.
 * @param {Object} def
 * @param {string} def.name        e.g. "Youssef"
 * @param {string} def.kind        character | location | prop
 * @param {string} [def.state]     story state, e.g. "before", "injured" (separate sheet per state)
 * @param {number} [def.version]   defaults to 1
 * @param {string} def.description identity anchor text injected when the tag is used
 * @param {string} [def.sheet]     path/URL of the approved sheet image
 * @param {string} [def.anchor]    location anchor element (blocking reference)
 * @returns {{tag:string,name:string,kind:string,state:string|null,version:number,description:string,sheet:string|null,anchor:string|null}}
 */
function createElement(def) {
  if (!def || !def.name || !String(def.name).trim()) throw new Error("createElement: name is required");
  if (KINDS.indexOf(def.kind) === -1) throw new Error("createElement: kind must be one of " + KINDS.join(", "));
  if (!def.description || !String(def.description).trim()) throw new Error("createElement: description is required");
  var version = def.version == null ? 1 : def.version;
  if (!(version >= 1) || Math.floor(version) !== version) throw new Error("createElement: version must be a positive integer");
  var tag = "@" + slug(def.name) + (def.state ? "_" + slug(def.state) : "") + "_v" + version;
  return {
    tag: tag, name: String(def.name).trim(), kind: def.kind,
    state: def.state ? String(def.state).trim() : null, version: version,
    description: String(def.description).trim(),
    sheet: def.sheet || null, anchor: def.anchor || null
  };
}

/** Anchor text injected into a prompt for one element. */
function elementAnchor(el) {
  var bits = [el.description];
  if (el.kind === "character") bits.push("same face and identity in every shot, consistent character");
  if (el.kind === "location") {
    bits.push("same location layout in every shot");
    if (el.anchor) bits.push("blocking described relative to the anchor: " + el.anchor);
  }
  if (el.sheet) bits.push("match the approved reference sheet exactly");
  return bits.join(", ");
}

/** Registry of elements for one project. */
function createRegistry(elements) {
  var byTag = {};
  var registry = {
    register: function (def) {
      var el = def && def.tag ? def : createElement(def);
      if (byTag[el.tag]) throw new Error("registry: duplicate element tag " + el.tag);
      byTag[el.tag] = el;
      return el;
    },
    get: function (tag) { return byTag[tag] || null; },
    list: function () { return Object.keys(byTag).sort().map(function (t) { return byTag[t]; }); },
    /** Replace every @tag in text with its anchor. Unknown tags throw — a typo must never silently ship. */
    resolve: function (text) {
      var used = [];
      var out = String(text == null ? "" : text).replace(/@[\w\u0600-\u06FF-]+/g, function (tag) {
        var el = byTag[tag];
        if (!el) throw new Error("registry: unknown element tag " + tag);
        if (used.indexOf(tag) === -1) used.push(tag);
        return elementAnchor(el);
      });
      return { text: out, used: used };
    }
  };
  (elements || []).forEach(function (e) { registry.register(e); });
  return registry;
}

/**
 * Character-sheet template (workshop format): neutral grey background,
 * one large face close-up + full body front and back WITHOUT a face in the
 * wide panels, so the video model never copies the small weak face.
 */
function characterSheetTemplate(character) {
  if (!character || !character.name) throw new Error("characterSheetTemplate: character.name is required");
  var who = [character.name,
    character.age ? character.age + " years old" : null,
    character.appearance || null,
    character.hair ? character.hair + " hair" : null,
    character.outfit ? "wearing " + character.outfit : null,
    character.signature || null].filter(Boolean).join(", ");
  var state = character.state ? " (" + character.state + " state)" : "";
  return {
    name: character.name + state,
    panels: [
      { id: "face", shot: "large face close-up, neutral expression, looking at camera" },
      { id: "body-front", shot: "full body front view, face turned away / not visible" },
      { id: "body-back", shot: "full body back view, face not visible" }
    ],
    prompt: "Character reference sheet of " + who + state +
      ", three panels side by side on a plain neutral grey studio background: " +
      "left panel a large face close-up with natural asymmetry and small real imperfections, " +
      "middle panel full body front view with the face not visible, " +
      "right panel full body back view with the face not visible, " +
      "same outfit and body proportions in every panel, soft even studio light, photorealistic, no text, no watermark",
    negativePrompt: "face in the wide panels, different person between panels, perfect symmetrical beauty face, " +
      "plastic skin, cartoon, text, watermark, busy background",
    rules: [
      "One sheet per story state (injury, outfit change) — the model has no memory, the sheet carries the context.",
      "Edit the sheet image once only, always from the original; edits on edits destroy texture.",
      "Generate at the highest quality available; the video model works from these details."
    ]
  };
}

/**
 * Video ID template: two panels only — speaking face close-up + silent
 * full-body turn. Voice is designed before the Video ID, from a description
 * of intention/personality, never pitch/speed numbers.
 */
function videoIdTemplate(character, sampleLine, voiceDescription) {
  if (!character || !character.name) throw new Error("videoIdTemplate: character.name is required");
  if (!sampleLine) throw new Error("videoIdTemplate: sampleLine is required (a line from the film's world)");
  return {
    name: character.name + " — Video ID",
    panels: [
      { id: "speaking-face", shot: "face close-up speaking the sample line to camera, natural expressions" },
      { id: "body-turn", shot: "full body slowly turning 360 degrees, silent" }
    ],
    voice: {
      description: voiceDescription || "design the voice from intention and personality, not pitch/speed numbers",
      sampleLine: sampleLine,
      rule: "Design 4 voice options from scratch before the Video ID; A/B test with and without designed voice."
    },
    prompt: "Two-panel character Video ID of " + character.name +
      (character.appearance ? ", " + character.appearance : "") +
      (character.outfit ? ", wearing " + character.outfit : "") +
      ": left panel face close-up speaking the line \"" + sampleLine + "\" with natural facial expressions, " +
      "right panel full body slowly turning in place, silent, plain neutral grey background, " +
      "same identity in both panels, photorealistic, no text, no watermark",
    negativePrompt: "more than two panels, changing face, different person between panels, text, watermark"
  };
}

/**
 * Shot list with a 2-second contact shot first (wide blocking reference,
 * not usable footage — it locks blocking/location/light for the rest),
 * then shots packed into generations of at most clipLimit seconds.
 * Each shot: {size, angle, action, dialogue?, seconds}
 */
function buildShotList(shots, options) {
  options = options || {};
  var clipLimit = options.clipLimit || 30;
  if (!Array.isArray(shots) || shots.length === 0) throw new Error("buildShotList: shots must be a non-empty array");
  shots.forEach(function (s, i) {
    if (!s.size || !s.angle || !s.action || !s.seconds) {
      throw new Error("buildShotList: shot " + (i + 1) + " needs size, angle, action and seconds — if a field is empty the shot is not ready to shoot");
    }
  });
  var list = [{
    n: 0, size: "wide", angle: "contact shot",
    action: "everyone in their starting positions, nobody speaks — blocking, location and light lock for the whole generation",
    dialogue: null, seconds: 2, usable: false
  }].concat(shots.map(function (s, i) {
    return { n: i + 1, size: s.size, angle: s.angle, action: s.action,
             dialogue: s.dialogue || null, seconds: s.seconds, usable: true };
  }));
  var generations = [], current = [], total = 0;
  list.forEach(function (s) {
    if (current.length && total + s.seconds > clipLimit) { generations.push(current); current = []; total = 0; }
    current.push(s); total += s.seconds;
  });
  if (current.length) generations.push(current);
  return {
    shots: list,
    generations: generations.map(function (g, i) {
      return { generation: i + 1, shots: g.map(function (s) { return s.n; }),
               seconds: g.reduce(function (a, s) { return a + s.seconds; }, 0) };
    }),
    totalSeconds: list.reduce(function (a, s) { return a + s.seconds; }, 0),
    usableSeconds: list.filter(function (s) { return s.usable; }).reduce(function (a, s) { return a + s.seconds; }, 0)
  };
}

/** Slop QC checklist — fix bottom-up: integrity, then logic, then cinema. */
function qcChecklist() {
  return [
    { level: "integrity", label: "سلامة", items: [
      { id: "no-morphing", check: "No morphing faces/bodies mid-shot" },
      { id: "physics", check: "Physics holds: nothing passes through anything else" },
      { id: "hands", check: "Hands and fingers are correct" },
      { id: "identity", check: "Identity matches the approved sheet in every shot" } ] },
    { level: "logic", label: "منطق", items: [
      { id: "continuity", check: "Continuity: wounds, props and outfit state never appear/vanish" },
      { id: "cause-effect", check: "Every action has a visible effect (a hit lands, a door opens)" },
      { id: "blocking", check: "Blocking matches the contact shot" } ] },
    { level: "cinema", label: "سينما", items: [
      { id: "motivated-light", check: "Light has a visible source in frame" },
      { id: "depth", check: "Foreground/background depth, not everything in focus" },
      { id: "skin", check: "Skin is real, not plastic; no over-sharpening" },
      { id: "not-ai-look", check: "No neon/cyberpunk AI look, no game/CG feel" },
      { id: "performance", check: "Performance and composition read as a film frame" } ] }
  ];
}

/** answers: {itemId: true/false}. A level passes only if every item passes; report the first failing level to fix. */
function evaluateQC(answers) {
  answers = answers || {};
  var levels = qcChecklist().map(function (l) {
    var failed = l.items.filter(function (it) { return answers[it.id] !== true; })
                        .map(function (it) { return it.id; });
    return { level: l.level, label: l.label, pass: failed.length === 0, failed: failed };
  });
  var firstFail = levels.filter(function (l) { return !l.pass; })[0] || null;
  return { pass: !firstFail, levels: levels,
           fixFirst: firstFail ? firstFail.level : null,
           rule: "Name the problem and change one thing at a time." };
}

var api = { KINDS: KINDS, createElement: createElement, elementAnchor: elementAnchor,
  createRegistry: createRegistry, characterSheetTemplate: characterSheetTemplate,
  videoIdTemplate: videoIdTemplate, buildShotList: buildShotList,
  qcChecklist: qcChecklist, evaluateQC: evaluateQC };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.KanoElements = api;
