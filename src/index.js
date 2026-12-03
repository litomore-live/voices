import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import * as nativeSay from 'native-say';
import {listEdgeVoices, speakEdge} from './edge.js';
import {ensureHelper} from './helper.js';

export {getAudioDevices, getDataFormats, getFileFormats} from 'native-say';

function findVoice(voices, key) {
  return voices.find(voice => voice.identifier === key)
    ?? voices.find(voice => voice.name === key)
    ?? voices.find(voice => voice.aliases?.includes(key));
}

function usesLegacySpeech(voice, key) {
  return !voice || (voice.engine === 'native-say' && key === voice.name);
}

// Public fields from native-say are preserved; identifiers allow unambiguous Siri selection.
export function mergeVoices(legacy, modern) {
  const used = new Set();
  const result = legacy.map(voice => {
    const candidates = modern.filter(item => item.legacyName === voice.name);
    const match = candidates.find(item => !used.has(item.identifier)) ?? candidates[0];
    if (!match) return {...voice, engine: 'native-say'};
    used.add(match.identifier);
    return {...voice, identifier: match.identifier, language: match.language, quality: match.quality, isSiri: match.isSiri, engine: 'native-say'};
  });
  for (const voice of modern) {
    if (used.has(voice.identifier)) continue;
    result.push({name: voice.name, identifier: voice.identifier, language: voice.language,
      languageCode: voice.language.replaceAll('-', '_'), example: '', quality: voice.quality,
      isSiri: voice.isSiri, engine: 'avfoundation'});
  }
  // System downloads can rename Sinji to Sinji (Chinese (Hong Kong)).
  // Preserve unique short names without confusing names across languages.
  for (const voice of result) {
    const match = modern.find(item => item.identifier === voice.identifier);
    if (!match?.shortName || match.shortName === voice.name) continue;
    const languages = new Set(modern.filter(item => item.shortName === match.shortName).map(item => item.language));
    if (languages.size === 1) voice.aliases = [match.shortName];
  }
  return result;
}

export function createSpeechBackend({native = nativeSay, helper = ensureHelper, platform = process.platform,
  run = runProcess} = {}) {
  let catalog;
  let generation = 0;
  let legacyActive = 0;
  const edgeTasks = new Set();
  const speechChildren = new Set();
  const enumerate = async () => {
    if (platform !== 'darwin') return native.getVoices();
    const [legacy, modern] = await Promise.all([
      native.getVoices(),
      helper().then(({command, args}) => run(command, [...args, '--voices'])).then(JSON.parse),
    ]);
    return mergeVoices(legacy, modern);
  };
  const cachedVoices = () => catalog ??= enumerate().catch(error => { catalog = undefined; throw error; });
  return {
    async getVoices({source = 'native'} = {}) {
      if (source === 'edge') return listEdgeVoices(run);
      if (source !== 'native' && source !== 'all') throw new Error('Unknown voice source: ' + source);
      catalog = undefined;
      if (source === 'native') return cachedVoices();
      const [local, online] = await Promise.all([cachedVoices(), listEdgeVoices(run)]);
      return [...local, ...online];
    },
    async say(text, options = {}) {
      const online = options.voice?.startsWith('edge:');
      if (!online && platform === 'darwin') {
        if (typeof text !== 'string') throw new TypeError('Text must be a string');
        if (!text.trim() && !options.inputFile) throw new Error('Text must not be empty');
      }
      if (!options.skipRunningCheck && (online || platform === 'darwin' || edgeTasks.size)) {
        const nextGeneration = generation + 1;
        await this.killRunningSay();
        if (generation !== nextGeneration) return;
      }
      if (online) {
        const epoch = generation;
        const task = speakEdge(text, options, {run, platform, helper, children: speechChildren, cancelled: () => generation !== epoch});
        edgeTasks.add(task);
        try { return await task; }
        finally { edgeTasks.delete(task); }
      }
      if (platform !== 'darwin') return native.say(text, options);
      const epoch = generation;
      const available = options.voice ? await cachedVoices() : [];
      const voice = findVoice(available, options.voice);
      if (options.voice && !voice) throw new Error(`Voice is not available: ${options.voice}`);
      if (generation !== epoch) return;
      // Existing names retain native-say's rate, device and file-format behavior.
      if (usesLegacySpeech(voice, options.voice)) {
        legacyActive++;
        try { return await native.say(text, {...options, skipRunningCheck: true}); }
        finally { legacyActive--; }
      }
      for (const key of ['quality', 'networkSend', 'channels', 'volume']) {
        if (options[key] !== undefined) throw new Error(`${key} is not supported by AVFoundation voices`);
      }
      if (options.rate !== undefined && (!Number.isFinite(options.rate) || options.rate <= 0)) throw new Error('rate must be positive');
      const {command, args} = await helper();
      const input = options.inputFile ? await readFile(options.inputFile, 'utf8') : text;
      if (generation !== epoch) return;
      await run(command, [...args, '--speak'], {children: speechChildren, input: JSON.stringify({
        text: input, identifier: voice.identifier, rate: options.rate,
        audioDevice: options.audioDevice || undefined, outputFile: options.outputFile || undefined,
      })});
    },
    async saySegments(segments, {rate, audioDevice, volume, skipRunningCheck = false} = {}) {
      if (!segments.length) return;
      if (!skipRunningCheck) {
        const nextGeneration = generation + 1;
        await this.killRunningSay();
        if (generation !== nextGeneration) return;
      }
      const epoch = generation;
      if (platform === 'darwin' && !audioDevice && volume === undefined
        && segments.every(({voice}) => voice && !voice.startsWith('edge:'))) {
        const available = await cachedVoices();
        if (generation !== epoch) return;
        const resolved = segments.map(({voice}) => findVoice(available, voice));
        if (resolved.every((voice, i) => !usesLegacySpeech(voice, segments[i].voice))) {
          const {command, args} = await helper();
          if (generation !== epoch) return;
          const requests = segments.map(({text}, i) => ({text, identifier: resolved[i].identifier, rate}));
          await run(command, [...args, '--speak-segments'], {children: speechChildren, input: JSON.stringify(requests)});
          return;
        }
      }
      for (const {text, voice} of segments) {
        if (generation !== epoch) return;
        await this.say(text, {voice, rate, audioDevice, volume, skipRunningCheck: true});
      }
    },
    async killRunningSay() {
      generation++;
      const waiting = [];
      for (const child of speechChildren) {
        // xcrun/Swift can have compiler descendants during startup.
        if (child.pid) {
          try {
            if (platform === 'win32') child.kill();
            else process.kill(-child.pid, 'SIGTERM');
          } catch (error) { if (error.code !== 'ESRCH') throw error; }
        }
        waiting.push(child.completion.catch(() => {}));
      }
      if (platform !== 'darwin' || legacyActive) waiting.push(native.killRunningSay());
      await Promise.all([...waiting, ...Array.from(edgeTasks, task => task.catch(() => {}))]);
    },
    async checkIfSayIsRunning() {
      const child = [...speechChildren][0];
      if (child) return {platform, pid: child.pid, name: edgeTasks.size ? 'voices-edge' : 'voices-native', command: child.spawnargs.join(' ')};
      return native.checkIfSayIsRunning();
    },
  };
}

function runProcess(path, args, {children = new Set(), input} = {}) {
  const child = spawn(path, args, {stdio: ['pipe', 'pipe', 'pipe'], detached: process.platform !== 'win32', windowsHide: true});
  children.add(child);
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
  child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
  child.stdin.on('error', () => {});
  child.stdin.end(input);
  child.completion = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0 || signal === 'SIGTERM' || signal === 'SIGKILL') resolve(stdout);
      else reject(new Error(stderr.trim() || `${path} exited with code ${code}`));
    });
  }).finally(() => { children.delete(child); });
  return child.completion;
}

const backend = createSpeechBackend();
export const say = (text, options) => backend.say(text, options);
export const saySegments = (segments, options) => backend.saySegments(segments, options);
export const getVoices = options => backend.getVoices(options);
export const killRunningSay = () => backend.killRunningSay();
export const checkIfSayIsRunning = () => backend.checkIfSayIsRunning();
