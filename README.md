# Whispering Vale

An immediately playable, peaceful 3D open-world walk. It is built with Vite/vinext, React, and Three.js, and is deliberately asset-light: the entire world is generated from local code.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by the development server. Create a static production build with:

```bash
npm run build
```

The Vite build is Cloudflare Worker/Sites compatible and can be deployed as a static web experience.

## Controls

| Input | Action |
| --- | --- |
| `WASD` or arrow keys | Walk |
| Mouse or trackpad drag | Turn the cinematic camera |
| `Shift` | Gentle sprint |
| `E` | Record a nearby discovery |
| `Q` | Open / close the field journal |
| `Esc` | Pause |
| On-screen buttons | Touch movement and discovery |

Choose **Enable sound** in the top right to begin synthesized wind, water, soft music, birds, and footsteps (browser audio policies require this first interaction).

## What is in the world

- Windflower Meadow start, Elderwood forest, River Vale and cedar bridge, Mirror Lake, mountain trail and overlook, Lantern Ruins, and Lumen Grove.
- A terrain-aware third-person walking controller, sensible map boundary, smooth following camera, discovery markers, and a persistent local journal.
- Low-poly terrain, flower and grass fields, tall trees, water animation, fog, dynamic sun-to-night lighting, shadows, clouds, fireflies, glowing crystals, waterfall, path ribbons, and colour-mapped atmosphere.
- Wandering deer, looping birds, circling fish, and firefly behaviour.
- Responsive game HUD plus touch controls for mobile-sized viewports.

## Architecture

`app/components/WhisperingVale.tsx` contains the self-contained Three.js scene, procedural world generators, player controller, interactions, creature behaviour, Web Audio ambience, and game loop. `app/globals.css` contains the responsive HUD. Discoveries use browser `localStorage`; there is no server-side game state.

## Assets and credits

See [ASSET_CREDITS.md](./ASSET_CREDITS.md). No external models, textures, recordings, or images are used.

## Publishing

GitHub repository: https://github.com/ponyfizz2/whispering-vale

Playable deployment: https://whispering-vale-2026.ponyfizz.chatgpt.site

## Possible next steps

The current game is a polished exploration vertical slice. A larger production version could add save slots, more creature animations, accessibility remapping, a minimap, additional weather, authored quest chains, and streamed terrain sectors.
