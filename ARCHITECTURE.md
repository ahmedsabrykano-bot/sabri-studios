# Sabri Studios — Architecture

Clean-room design. No code, assets, branding, or preset text copied from any
commercial platform; feature *categories* only.

## Layers

```
┌────────────────────────────────────────────────────────────┐
│ Agent layer (Kano brain)                                    │
│  plans shots → calls tools (tools/agent-tools.json, MCP)    │
├────────────────────────────────────────────────────────────┤
│ apps/web — static demo now; full studio UI later            │
│  preset pickers · character sheet · canvas · storyboard     │
├────────────────────────────────────────────────────────────┤
│ packages/core — prompt compiler + preset engine             │
│  shot spec → model-ready prompt + negative prompt           │
├────────────────────────────────────────────────────────────┤
│ API + job queue (Phase 2)                                   │
│  submit / poll / cancel · retries · free-tier rate limits   │
├────────────────────────────────────────────────────────────┤
│ packages/providers — adapter per model                      │
│  free (Pollinations) · local (Wan/LTX/Hunyuan) · BYOK       │
└────────────────────────────────────────────────────────────┘
```

## Frontend

- v0.1: static HTML/CSS/JS in `apps/web/`, zero build step, runs from
  `file://`. Presets bundled as `presets.js` (fetch is blocked on file://);
  source of truth stays `data/presets/*.json`.
- Later: same UI grows project/character management, canvas editor,
  storyboard grid, job status — still framework-light if possible.

## Prompt compiler (`packages/core`)

Input is a structured shot spec; output is `{prompt, negativePrompt, meta}`:

```js
compilePrompt({
  subject, action, setting,
  cameraMove, lens, lighting, emotion, vfx,   // preset objects or raw strings
  character,                                   // character sheet (optional)
  duration, aspect, style, negative
})
```

Order matters: subject → character anchor → action → setting → emotion →
VFX → camera → lens → lighting → style → aspect → duration → quality tags.
Negative prompt always guards identity drift when a character is attached.

## Preset engine (`data/presets/`)

Each preset: `{id, name_en, name_ar, prompt, category?, intensity?}`.
The `prompt` fragment is original wording written for this project.
Categories: camera-moves (64), lenses (20), lighting (22), emotions (20),
vfx (35). Arabic names first-class — the studio is Arabic-first.

## Character consistency

A character sheet `{name, age, appearance, hair, outfit, signature}` compiles
into an anchor phrase injected into every shot + identity negatives.
Phase 2+: reference images and identity embeddings per provider capability,
stored per character so a whole series reuses one identity.

## Provider adapters (`packages/providers`)

Interface: `submit(job) → {status, jobId?}`, `poll(jobId) → {status, url?}`.
Cost classes: `free`, `free-tier`, `local`, `byok`.
Rules: no keys in code/repo ever; BYOK keys live in the user's own vault/env
and are passed at runtime; free/local routes are tried before paid ones;
rate-limit responses (402/429) mean wait-and-retry, never silent upgrade.

v0.1 adapters are stubs returning `{status:"stubbed"}` — no network, no
spending, no false claims of generation.

## API + job queue (Phase 2)

- Small HTTP API (Node, no heavy framework): `POST /jobs`, `GET /jobs/:id`,
  `GET /presets`, `POST /characters`.
- Queue with per-provider concurrency + backoff; local renders can run
  overnight on the home server; results saved to project folders.
- Auth: single-user first (Ahmed), token in env.

## Agent layer (Kano brain)

`tools/agent-tools.json` defines MCP-shaped tools: `generate_image`,
`generate_video`, `lipsync`, `upscale`, `storyboard`, `canvas_edit`.
Phase 4 wraps them in a real MCP server so Kano (or any agent) can plan a
storyboard from one sentence, compile prompts via core, submit jobs, and
assemble the result — the studio becomes the agent's hands.
