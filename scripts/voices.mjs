import { readFile, access } from 'node:fs/promises';
import { createPickerCatalog } from '../src/picker-names.js';
import { DIALECTS, REGIONS, dialectOf, qualityOf, regionOf, seriesOf } from '../src/voice-catalog.ts';

export const root = new URL('../', import.meta.url);
const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
export function sortVoices(voices) {
  return [...voices].sort((a, b) =>
    DIALECTS.indexOf(dialectOf(a)) - DIALECTS.indexOf(dialectOf(b)) ||
    Number(seriesOf(b).id === 'siri') - Number(seriesOf(a).id === 'siri') ||
    (seriesOf(a).id === 'siri' && seriesOf(b).id === 'siri'
      ? byName.compare(b.name.split(' (')[0], a.name.split(' (')[0]) : 0) ||
    REGIONS.indexOf(regionOf(a)) - REGIONS.indexOf(regionOf(b)) ||
    byName.compare(a.name.split(' (')[0], b.name.split(' (')[0]) ||
    qualityOf(b).rank - qualityOf(a).rank ||
    byName.compare(a.id, b.id));
}
export async function loadVoices() {
  const source = JSON.parse(await readFile(new URL('voices.json', root), 'utf8'));
  if (!Array.isArray(source) || !source.length) throw new Error('voices.json must contain voices');
  // Hidden entries can be enabled again and must also have distinct chat names.
  createPickerCatalog(source);
  const { excludedVoiceIds } = JSON.parse(await readFile(new URL('excluded-voices.json', root), 'utf8'));
  if (!Array.isArray(excludedVoiceIds) || excludedVoiceIds.some(id => typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id))) {
    throw new Error('excluded-voices.json must contain an excludedVoiceIds array of voice IDs');
  }
  const excluded = new Set(excludedVoiceIds);
  if (excluded.size !== excludedVoiceIds.length) throw new Error('Duplicate IDs in excluded-voices.json');
  const voices = source.filter(voice => !excluded.has(voice.id));
  const ids = new Set();
  for (const voice of voices) {
    for (const key of ['id', 'name', 'displayName', 'locale', 'greeting', 'text', 'audio']) {
      if (typeof voice[key] !== 'string' || !voice[key]) throw new Error(`Missing ${key} in voice ${voice.id}`);
    }
    if (ids.has(voice.id) || !/^[a-z0-9-]+$/.test(voice.id)) throw new Error(`Invalid or duplicate voice ID: ${voice.id}`);
    ids.add(voice.id);
    if (!/^audio\/[a-z0-9-]+\.mp3$/.test(voice.audio)) throw new Error(`Invalid audio path: ${voice.audio}`);
    if (!Number.isFinite(voice.duration) || voice.duration <= 0) throw new Error(`Invalid duration: ${voice.id}`);
    if (!qualityOf(voice)) throw new Error(`Invalid quality: ${voice.id}`);
    if (!dialectOf(voice)) throw new Error(`Invalid dialect: ${voice.id}`);
    await access(new URL(voice.audio, root));
  }
  return sortVoices(voices);
}
