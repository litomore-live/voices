import {mkdtemp, readFile, rename, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const script = fileURLToPath(new URL('../native/edge.py', import.meta.url));
const python = () => process.env.VOICES_EDGE_PYTHON || fileURLToPath(new URL(
  process.platform === 'win32' ? '../.build/edge-tts/Scripts/python.exe' : '../.build/edge-tts/bin/python',
  import.meta.url));

async function runEdge(run, args, options) {
  try {
    return await run(python(), [script, ...args], options);
  } catch (error) {
    if (error.code === 'ENOENT' || error.message.includes("No module named 'edge_tts'")) {
      throw new Error('Install the optional Edge TTS environment as described in voices/CONTRIBUTING.md, or set VOICES_EDGE_PYTHON.', {cause: error});
    }
    throw error;
  }
}

export async function listEdgeVoices(run) {
  const rows = JSON.parse(await runEdge(run, ['--voices']));
  return rows.map(({ShortName, Locale, Gender}) => ({
    name: `edge:${ShortName}`, identifier: `edge:${ShortName}`, language: Locale,
    languageCode: Locale.replaceAll('-', '_'), gender: Gender, engine: 'edge',
  }));
}

function rateForEdge(rate, platform) {
  if (rate === undefined) return '+0%';
  if (typeof rate === 'string' && /^[+-]\d+%$/.test(rate) && Number.parseInt(rate, 10) > -100) return rate;
  if (!Number.isFinite(rate) || (platform === 'win32'
    ? !Number.isInteger(rate) || rate < -10 || rate > 10 : rate <= 0)) {
    throw new Error('Invalid Edge speech rate');
  }
  const percent = platform === 'win32' ? Math.round((2 ** (rate / 10) - 1) * 100)
    : Math.max(-99, Math.round((rate / 175 - 1) * 100));
  return `${percent >= 0 ? '+' : ''}${percent}%`;
}

export async function speakEdge(text, options, {run, platform, helper, children, cancelled}) {
  const {audioDevice, inputFile, outputFile, volume} = options;
  const rate = rateForEdge(options.rate, platform);
  if (volume !== undefined && (!Number.isInteger(volume) || volume < 0 || volume > 100)) {
    throw new Error('Edge volume must be an integer from 0 to 100');
  }
  for (const key of ['quality', 'networkSend', 'channels', 'fileFormat', 'dataFormat']) {
    if (options[key] !== undefined) throw new Error(`${key} is not supported by Edge voices`);
  }
  if (audioDevice && platform !== 'darwin') throw new Error('Edge audioDevice requires macOS');
  if (outputFile && extname(outputFile).toLowerCase() !== '.mp3') throw new Error('Edge output file must use .mp3');
  const input = inputFile ? await readFile(inputFile, 'utf8') : text;
  if (typeof input !== 'string') throw new TypeError('Text must be a string');
  if (!input.trim()) throw new Error('Text must not be empty');
  // Stage exports on the same filesystem so errors and cancellation preserve the destination.
  const dir = await mkdtemp(join(outputFile ? dirname(outputFile) : tmpdir(), '.voices-edge-'));
  const file = join(dir, 'speech.mp3');
  try {
    if (cancelled()) return;
    await runEdge(run, ['--speak'], {children, input: JSON.stringify({
      text: input, voice: options.voice.slice(5), rate, volume: volume === undefined || volume === 100 ? '+0%' : `${volume - 100}%`,
      file, playWindows: platform === 'win32' && !outputFile,
    })});
    if (cancelled()) return;
    if (outputFile) await rename(file, outputFile);
    else if (platform === 'darwin' && audioDevice) {
      const {command, args} = await helper();
      if (!cancelled()) await run(command, [...args, '--play', file, audioDevice], {children});
    } else if (platform === 'darwin') await run('/usr/bin/afplay', [file], {children});
    else if (platform !== 'win32') await run('mpv', ['--no-video', file], {children});
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
}
