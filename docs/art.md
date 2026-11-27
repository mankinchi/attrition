# 🎨 Art direction

All art is generated locally with FLUX.1 dev in ComfyUI. Only illustrations are generated: card frames, values, slot text and species colours are drawn by the client.

## Look

Grimdark science-fiction oil painting: heavy chiaroscuro, desaturated palette, smoke and haze, painterly brushwork, one accent colour per species. Never text, borders or logos in the image.

Every prompt is `<subject>, <species look>, <shared style>`. Species looks, the shared style and every subject live in `packages/art/src/prompts.ts`; image sizes per kind live in `packages/art/src/generate.ts`.

Keep clear of existing settings: no gothic cathedrals full of skulls, no green-skinned brutes, no bloated plague bodies or flies, no power armour.

## Making it

```
corepack pnpm art --url http://127.0.0.1:8188
```

ComfyUI must be running. The script sends one prompt at a time to ComfyUI's API and saves each image as `packages/client/public/art/<id>.png`. Each image uses a fixed seed derived from its id, so a rerun gives the same picture. `--only IND-C1,BF-03` regenerates chosen ids; `--seed-offset 1` tries new variations.
