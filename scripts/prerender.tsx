import { readFile, writeFile } from 'node:fs/promises';
import { renderToString } from 'react-dom/server';
import { App } from '../site/App';
import type { Voice } from '../src/voice-catalog';
import { generateReadme } from './generate-readme.mjs';

const dist = new URL('../dist/', import.meta.url);
const voices: Voice[] = JSON.parse(await readFile(new URL('voices.json', dist), 'utf8'));
const index = new URL('index.html', dist);
const html = await readFile(index, 'utf8');
const mount = '<div id="root"></div>';
if (!html.includes(mount)) throw new Error('Missing React mount in dist/index.html');

const markup = renderToString(<App voices={voices} />);
await writeFile(index, html.replace(mount, () => `<div id="root">${markup}</div>`));
await generateReadme(voices);
