# Skinify

**Skin Studio**: a web-based skin editor and generator for Minecraft Java Edition (with Bedrock skin pack export). It runs entirely in the browser: no account or install needed, and nothing you load is uploaded.

**Try it:** [https://zinngar.github.io/Skinify/](https://zinngar.github.io/Skinify/)

## Features

### Paint

- **Pixel editor** with zoom, pinch-to-zoom on phones, a grid, and a 64×64 texture view.
- **Tools:** brush, eraser, colour picker, fill, line, box, darken, lighten, gradient, texture (noise), stamps, patterns, select and move, outline, and pixel text.
- **Mirror mode** paints both sides of the body at once.
- **Layers:** paint the base layer or the outer layer, and lock body parts so they can't be painted.
- **Recolour:** swap one colour for another everywhere, or shift the colours of the whole skin.
- **Palettes:** built-in palettes, your own saved palette, or a palette pulled from any picture, with a one-tap "recolour the skin with these" that keeps the shading.
- **Undo timeline:** undo and redo (Ctrl+Z / Ctrl+Y), plus thumbnails of every step so you can jump straight back to one.
- **References:** overlay any picture on the canvas to trace it, over or behind the skin, with opacity and scale controls, and drag it into place. A skin template overlay is included too.
- **Skin check:** spots things that look wrong in the game (see-through pixels, a solid old-style hat layer and more), each with a one-tap fix.

### Generate

- **Random skins** in dozens of themes: people, mobs and costume families (heroes, spooky, sci-fi, fantasy, jobs, sports, food, history, storybook, cyberpunk, mythic and many more).
- **Re-roll** just the skin, hair, face, outfit or colours, with locks to keep the parts you like.
- **Mix & match:** take the head, body, arms, legs and feet from different themes, or from your saved favourites exactly as they are.
- **Add-ons:** accessories that paint onto any skin, generated, drawn or uploaded.
- **Block disguises:** dress as any of more than 300 full blocks from the Overworld, the Nether and the End, or pick a colour to blend in with your build.
- **Skin of the day:** the same skin for everyone each day, with a streak for coming back.

### Use the game's own textures

Pick your Minecraft Java `.jar` (in `.minecraft/versions/<version>/`) or a resource pack `.zip`. It's read in your browser and never uploaded, and no game textures are bundled with this app.

- **Game block disguises:** search the block textures and wear one. Each body part becomes a little block with the right side, top, bottom and front textures.
- **Game armour:** see the real armour textures in the 3D preview.

### Preview

- **3D preview** (powered by skinview3d) with classic and slim arms, and painting directly on the model.
- **Poses:** idle, walk, run, wave, sneak, punch, fly, dance, swing, cheer, sit, or your own pose set with sliders.
- **Extras:**
  - **Try on:** armour in six materials, and a cape designer with matching or random capes that can also be shown as elytra.
  - **Scenery:** backdrops (meadow, sunset, night, Nether, End and more) and a name tag.
  - **Compare:** see a pinned skin next to the current one.

### Save and share

- **Download** a 64×64 PNG, a turntable GIF, a large picture of the posed model, or a Bedrock `.mcpack` skin pack.
- **Totem of your skin:** a 16×16 picture of your skin as a little figure, or a Java resource pack that shows it as the totem.
- **Library:** recent skins and favourites are saved in your browser, with a gallery for downloading many at once.
- **Share links** carry the skin itself in the link.
- **Skin search:** look up a player's skin by name to edit it or use it as a reference.

## Tech stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- skinview3d (3D rendering)
- Lucide React (icons)

All the skin generation, texture painting, GIF and zip writing, and `.jar` reading are written in plain TypeScript with no extra libraries.

## Getting started

```bash
npm install
npm run dev
```

Then open `http://localhost:3000/Skinify/`.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint |

## Deployment

Every push to the `Skinify` branch is built and published to GitHub Pages by the workflow in `.github/workflows/deploy.yml`.

To host your own copy, change the `base` path in `vite.config.ts` (and `homepage` in `package.json`) to match your Pages URL. Then turn on GitHub Pages with "GitHub Actions" as the source.

## Notes

Skinify is a fan-made tool and is not affiliated with Mojang or Microsoft. "Minecraft" is a trademark of Mojang Synergies AB. The generated designs, block disguises and armour designs are the project's own pixel art. The game's textures are only used when you load them from your own copy of the game.
