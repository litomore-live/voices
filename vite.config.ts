import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type UserConfig } from 'vite';
import { loadVoices } from './scripts/voices.mjs';

const repository = fileURLToPath(new URL('./', import.meta.url));
const catalogFiles = ['voices.json', 'excluded-voices.json'].map(name => resolve(repository, name));
const mediaDirs = ['audio', 'site/assets'].map(name => resolve(repository, name));

export default defineConfig(async ({ command, isPreview }): Promise<UserConfig> => {
  const publicDir = resolve(repository, '.build', `site-${command}`);
  const catalog = join(publicDir, 'voices.json');

  if (!isPreview) {
    const voices = await loadVoices();
    await rm(publicDir, { recursive: true, force: true });
    await mkdir(join(publicDir, 'audio'), { recursive: true });
    await Promise.all([
      ...voices.map(voice => cp(resolve(repository, voice.audio), join(publicDir, voice.audio))),
      cp(resolve(repository, 'site/assets'), join(publicDir, 'assets'), { recursive: true }),
      writeFile(catalog, JSON.stringify(voices, null, 2) + '\n'),
      writeFile(join(publicDir, '.nojekyll'), ''),
    ]);
  }

  return {
    root: resolve(repository, 'site'),
    base: './',
    publicDir,
    resolve: { alias: { 'picker-catalog': catalog } },
    build: { outDir: resolve(repository, 'dist'), emptyOutDir: true },
    preview: { port: 8766 },
    plugins: [
      react(),
      {
        name: 'watch-voice-catalog',
        configureServer(server) {
          server.watcher.add([...catalogFiles, ...mediaDirs]);
          server.watcher.on('all', (event, file) => {
            if (['add', 'change', 'unlink'].includes(event) &&
                (catalogFiles.includes(file) || mediaDirs.some(dir => file.startsWith(dir + sep)))) {
              void server.restart();
            }
          });
        },
      },
    ],
  };
});
