#!/usr/bin/env node
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFile, lstat, mkdir } from 'node:fs/promises';
import { convertBook } from './lib/converter.mjs';

const usage = `Usage: node convert.mjs <book.json> --out <new-ftbquests-directory>
  [--version 1.21.1] [--ids <id-map.json>] [--layout-config <config.mjs>]
  [--preview <layout.svg>]

The output directory must be new or empty. Existing game files are never overwritten.
ID mappings default to ../id-map.json relative to book.json; keep this file for stable IDs.
Layout modules export default { progression: {...}, collection: {...}, tips: {...} }.`;

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log(usage); return; }
  const manifest = args.shift();
  if (!manifest || manifest.startsWith('-')) throw new Error(usage);
  const options = {};
  const allowed = new Set(['--out', '--version', '--ids', '--layout-config', '--preview']);
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index], value = args[index + 1];
    if (!allowed.has(flag) || !value || value.startsWith('--') || Object.hasOwn(options, flag)) throw new Error(`Invalid or repeated option ${flag}\n${usage}`);
    options[flag] = value;
  }
  if (!options['--out']) throw new Error(usage);
  const previewPath = options['--preview'] ? path.resolve(options['--preview']) : null;
  if (previewPath) {
    try {
      await lstat(previewPath);
      throw new Error(`Preview must be a new file: ${previewPath}`);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  let layoutConfig = {};
  if (options['--layout-config']) layoutConfig = (await import(pathToFileURL(path.resolve(options['--layout-config'])).href)).default;
  const result = await convertBook(manifest, {
    out: options['--out'], version: options['--version'], ids: options['--ids'], layoutConfig,
  });
  if (previewPath) {
    const { renderBookSvg } = await import('./lib/preview.mjs');
    await mkdir(path.dirname(previewPath), { recursive: true });
    await writeFile(previewPath, renderBookSvg(result.graph, result.layouts), { flag: 'wx' });
  }
  console.log(`Generated ${result.groups} chapter group(s), ${result.chapters} chapters, ${result.quests} quests, ${result.files.length} SNBT files for Minecraft 1.21.1.`);
  console.log(`Output: ${result.output}`);
  console.log(`ID map: ${result.idsPath}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
