"use strict";
/**
 * Provider adapters — STUBS ONLY in v0.1.
 * No network calls, no API keys, no spending.
 * Each adapter declares capabilities + cost class; real calls land in Phase 2.
 * Cost classes: "free" (no key), "free-tier" (free quota, may need signup),
 * "byok" (bring your own key — user pays provider directly, key never stored here),
 * "local" (open model on user's own machine, e.g. the Lenovo home server).
 */

var PROVIDERS = [
  { id: "pollinations-image", name: "Pollinations (image)", kind: "image", cost: "free",
    models: ["flux"], notes: "Already used in the Non-Human app as default image engine. ~1 image/45s shared IP, HTTP 402/429 = wait and retry." },
  { id: "wan-local", name: "Wan (local open model)", kind: "video", cost: "local",
    models: ["wan2.1", "wan2.2"], notes: "Open weights; runs on home server/GPU. Slow on CPU — queue overnight renders." },
  { id: "ltx-local", name: "LTX-Video (local)", kind: "video", cost: "local",
    models: ["ltx-video"], notes: "Open, fast for its size; good first local video target." },
  { id: "hunyuan-local", name: "HunyuanVideo (local)", kind: "video", cost: "local",
    models: ["hunyuan-video"], notes: "Open weights, heavy; needs decent GPU." },
  { id: "veo-byok", name: "Google Veo (BYOK)", kind: "video", cost: "byok",
    models: ["veo"], notes: "User supplies own key; Sabri Studios never hardcodes or stores keys in repo." },
  { id: "kling-byok", name: "Kling (BYOK)", kind: "video", cost: "byok",
    models: ["kling"], notes: "User supplies own key." },
  { id: "runway-byok", name: "Runway (BYOK)", kind: "video", cost: "byok",
    models: ["gen-4"], notes: "User supplies own key. Free tier is images-only per Ahmed's account notes." }
];

/** Adapter interface every real provider must implement in Phase 2. */
function createStubAdapter(provider) {
  return {
    provider: provider,
    submit: function (job) {
      return Promise.resolve({
        status: "stubbed",
        providerId: provider.id,
        message: "Adapter not wired yet (Phase 2). Job accepted locally only.",
        job: job
      });
    },
    poll: function () { return Promise.resolve({ status: "stubbed" }); }
  };
}

function listProviders(kind) {
  return PROVIDERS.filter(function (p) { return !kind || p.kind === kind; });
}

var api = { PROVIDERS: PROVIDERS, listProviders: listProviders, createStubAdapter: createStubAdapter };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.KanoProviders = api;
