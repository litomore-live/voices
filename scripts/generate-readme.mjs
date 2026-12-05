import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadVoices, root } from './voices.mjs';
import { regionOf, qualityOf, dialectOf } from '../src/voice-catalog.ts';

export async function generateReadme(voices) {
  const cell = value => String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const rows = voices.map(v => `| ${cell(v.displayName)} | ${regionOf(v).english} | ${dialectOf(v).english} | ${qualityOf(v).english} | ${cell(v.name)} |`).join('\n');
  await writeFile(new URL('README.md', root), `[![Voices ♡ — a pixel-art streamer wearing pink headphones beside an audio player](site/assets/readme-cover.webp)](https://litomore-live.github.io/voices/)

<h1 align="center">Voices ♡</h1>

<p align="center">Choose a voice to read your livestream chat messages aloud.</p>

<p align="center"><strong><a href="https://voices.litomore.me">Open the voice picker ↗</a></strong></p>

Listen to ${voices.length} samples in the voice picker, including Edge and Siri voices for Mandarin, Taiwanese Mandarin, and Cantonese. Copy the command on your favorite voice's card and send it in live chat, for example \`/voice Siri 2 粤语\`.

System voices use the Standard, Enhanced and Premium quality tiers. Edge voices are labeled Neural.

| Name in picker | Region | Dialect | Quality | Voice name or ID |
| --- | --- | --- | --- | --- |
${rows}

For CLI and API usage and instructions on maintaining the catalog, see the [contributor guide](CONTRIBUTING.md).

<h2 align="center">License</h2>

<p align="center"><a href="LICENSE">Code (MIT)</a> · <a href="site/assets/LICENSE">Artwork and image prompts (CC0)</a></p>
`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const voices = await loadVoices();
  await generateReadme(voices);
  console.log(`Generated README.md for ${voices.length} voices`);
}
