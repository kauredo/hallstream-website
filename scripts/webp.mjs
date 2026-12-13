#!/usr/bin/env node
// Writes WebP copies of the hero frame and the youth-game photo, which the home page
// serves ahead of the JPEGs. Run it after replacing onair-classico*.jpg (or re-running
// crops.mjs) or youth-game*.jpg. `node scripts/webp.mjs public/images/en` does the
// English copies; the youth-game photo lives in public/images only, so a folder
// without it skips it.
import fs from "node:fs";
import sharp from "sharp";

const dir = process.argv[2] ?? "public/images";

for (const name of ["onair-classico", "onair-classico-960", "onair-classico-phone", "youth-game", "youth-game-1440", "youth-game-phone"]) {
  if (!fs.existsSync(`${dir}/${name}.jpg`)) continue;
  const out = `${dir}/${name}.webp`;
  const { size } = await sharp(`${dir}/${name}.jpg`).webp({ quality: 72, effort: 6 }).toFile(out);
  console.log(`  ${out}  ${Math.round(size / 1024)} KB`);
}
