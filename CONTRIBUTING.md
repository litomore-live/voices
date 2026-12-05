# Maintaining the voice catalog

## Local text-to-speech tool

The project wraps `native-say` and the macOS `AVSpeechSynthesizer` API. The package is private. To run the CLI from a local checkout, install the dependencies and run these commands from the repository root.

```sh
npm ci
node bin/voices.mjs --voices
node bin/voices.mjs --voices --json
node bin/voices.mjs -v 'Siri Voice 2 (zh-CN)' '你好，欢迎来到直播间。'
node bin/voices.mjs -v 'Siri Voice 2 (yue-HK)' -o /tmp/demo.caf '你好，歡迎嚟到直播間。'
```

Use `-v` or `--voice` to select a voice, `-r` or `--rate` to set the speaking rate, and `-a` or `--audio-device` to choose an output device. Read text from a file with `-f` or `--file`, or save audio with `-o` or `--output`. Put `--` before any text that begins with a hyphen. To make the CLI available as `voices`, run `npm link`.

### Node.js API

The API follows the `native-say` calling conventions. A project in a sibling directory can import it directly.

```js
import {say, getVoices, killRunningSay} from '../voices/src/index.js';

const voices = await getVoices();
await say('你好', {voice: 'Siri Voice 2 (zh-CN)', skipRunningCheck: true});
await killRunningSay();
```

The module also exports `checkIfSayIsRunning()`, `getAudioDevices()`, `getDataFormats()`, and `getFileFormats()`. On macOS, existing voice names and options go through `native-say`. Additional voices and voices selected by system identifier use the Swift backend. Windows uses `native-say` for installed system voices. An unknown voice name raises an error.

`getVoices()` returns the original `name`, `languageCode`, and `example` fields along with `identifier`, `language`, `quality`, `isSiri`, and `engine`. The names of additional Siri voices include a language code, such as `Siri Voice 2 (zh-CN)` or `Siri Voice 2 (yue-HK)`. Natural variants also include `Natural` in the name. Pass the full `name` or exact `identifier` as the `voice` option. Each call to `getVoices()` refreshes the list. Calls to `say()` reuse the cached list.

### Edge online voices

Install the optional [edge-tts](https://github.com/rany2/edge-tts) client in this checkout using Python 3.9 or newer and uv. Only Edge operations use this environment.

```sh
uv venv .build/edge-tts
uv pip install --python .build/edge-tts edge-tts==7.4.2
node bin/voices.mjs --voices --edge
node bin/voices.mjs -v edge:zh-CN-XiaoxiaoNeural '你好，欢迎来到直播间。'
node bin/voices.mjs -v edge:zh-CN-YunxiNeural --rate=+10% -o sample.mp3 '晚上好！'
```

To use another Python environment with the same dependency, set `VOICES_EDGE_PYTHON` to its interpreter. For the Node API, use `getVoices({source: 'edge'})` for the live Microsoft directory or `getVoices({source: 'all'})` to include system voices. Pass the returned `edge:` identifier to `say()`. Edge sends the text to Microsoft, writes MP3 audio, and plays through the selected macOS output device or the default Windows output. The promise settles after playback. Calling `killRunningSay()` cancels synthesis or playback and removes temporary audio.

Edge accepts signed percentage rates such as `+10%`. Numeric rates use the caller's platform scale for compatibility: 175 WPM is the default on macOS, and the Windows range of −10 to +10 maps to half to double speed. Volume ranges from 0 to 100. Only completed synthesis replaces an MP3 export.

### macOS speech synthesis

Install Swift with the Xcode Command Line Tools (`xcode-select --install`) and download the voices you want in System Settings. The tool lists the voices available on your Mac. In local testing, a standalone binary built from the same Swift source could access fewer Siri voices, so the backend runs the source through the Swift interpreter. Each Siri utterance incurs the interpreter's startup time.

The Swift backend supports speech playback, file input and output, speaking rate, and output device selection.

- Pass `rate` in words per minute. The backend uses 175 WPM as its baseline, converts the value to AVFoundation's normalized rate, and clamps it to the system range. The resulting pace can differ from the macOS `say` command.
- Use `.caf` for audio output. The backend also supports PCM formats the system can write, such as `.wav` and `.aiff`. The sample generator uses FFmpeg to convert audio to MP3. The format lists from `getFileFormats()` and `getDataFormats()` describe native `say` support. Swift supports a subset.
- Swift voices raise an error if you set `networkSend`, `channels`, `quality`, or `volume`.
- Select an output device by ID, UID, or name prefix. For a custom device, the backend renders the audio before playing it.

`killRunningSay()` stops Swift speech processes started by this module. For native speech started by the module, it calls the `native-say` stop method. Use `skipRunningCheck: true` when the caller already queues chat messages for playback one at a time.

### Testing with blivechat-say

`blivechat-say` imports the API from the adjacent `voices` checkout. Keep the repositories side by side and install the dependencies in each one. Its per-user voice mapping accepts both names and identifiers. It continues to handle queuing and hot reloads, and the voice tool leaves its `user-voices.json` intact.

```sh
npm test
cd ../blivechat-say
npm test
npm run voices
npm run check
```

## Catalog entries and visibility

`voices.json` is the source for the voice picker. Each entry includes its display name (`displayName`), API voice name (`name`), system voice ID (`identifier`), locale (`locale`), sample text (`text`), audio path (`audio`), and duration in seconds (`duration`). The runtime API lists all available local voices independently of the picker.

Viewers select a voice with `/voice <displayName>`. Give each entry a unique display name, including hidden entries. Add a dialect or quality suffix when names overlap. The build checks uniqueness using the same normalization as the chat command.

To hide a voice, add its catalog `id` from `voices.json` to the `excludedVoiceIds` array in `excluded-voices.json`. For example, two entries might look like this.

```json
{
  "excludedVoiceIds": [
    "eddy-chinese-china-mainland",
    "yu-shu"
  ]
}
```

The list currently hides 17 Standard voices with English display names. Remove an ID to show its voice again. Regional and quality variants have separate IDs, so you can hide them individually. An ID can stay on the list while its voice is absent from the catalog.

After editing the list, run `npm run build` to update the website, filter counts, and README. The build publishes catalog entries and audio samples only for visible voices. The source `voices.json` and `audio/` directory retain the full collection.

### Quality, dialect, and sort order

Edge catalog entries use `neural` for `quality`. System voices use `standard`, `enhanced`, or `premium`. Quality tiers reflect the Enhanced and Premium designations in system voice names. The catalog assigns Standard to ordinary voices without a quality suffix and marks its Siri voices as Enhanced.

The `dialect` field reflects the system locale reported by `say -v '?'`. The catalog uses Mandarin for `zh_CN`, Taiwanese Mandarin for `zh_TW`, and Cantonese for `zh_HK`. The mainland subdivision codes `cnln`, `cnsn`, and `cnsc` identify the Liaoning, Shaanxi, and Sichuan varieties, respectively. See Apple's [list of voice languages](https://support.apple.com/en-asia/111748) and [macOS feature availability](https://www.apple.com/macos/feature-availability/).

The picker and README share the same sort order. They group voices by dialect and list Siri voices first within each group, in descending voice-number order. The remaining entries are ordered by region and English voice name. For otherwise matching entries, Premium comes first, followed by Enhanced and Standard.

## Building and previewing the site

The maintenance scripts use Node.js 24 or later. Node.js is sufficient for a local preview.

```sh
npm ci
npm run build
npm run preview
```

Run `npm run dev` for the Vite development server with React Fast Refresh. Open <http://localhost:8766> after `npm run preview` to check the production build. The build generates the website in `dist/` and updates the table in the repository README from the catalog. To regenerate just the README, run `npm run generate`.

### Regenerating audio samples

On a Mac with the relevant voices installed, sample generation requires Swift and FFmpeg, including `ffprobe`. Run `npm run generate:audio` to regenerate the MP3s with the project CLI, measure their durations, and update the README. To regenerate specific samples, pass their catalog IDs.

```sh
npm run generate:audio -- --only siri-zh-cn-2 siri-yue-hk-2
```

The generator uses the exact system identifier when available so that the sample matches the voice selected in the configuration.

### Site assets and deployment

The site uses React and TypeScript in `site/`. The production build type-checks the project, bundles the JavaScript and CSS with content hashes, and renders the picker into the initial HTML. React hydrates the page for playback, search, filtering, and copying commands.

Open Graph and Twitter cards use the 1200 × 630 image at `site/assets/og-image.png`. The README uses a lossless WebP copy at `site/assets/readme-cover.webp`. The generation prompt is in `site/og-image.prompt.txt`. The build copies `site/assets/` to `dist/assets/`. When changing domains, update the absolute URLs in the Open Graph, Twitter card, and canonical tags in `site/index.html`.

The 800 × 800 hero image at `site/assets/hero-character.webp` shows the character from the sharing image on a transparent background. Its editing prompt is in `site/hero-character.prompt.txt`. The character, player, and sticker layout is defined in `site/styles.css`.

The neighboring `../litomore-live-assets/` checkout (remote repository `litomore-live/assets`) archives the artwork and image prompts. When updating the site's local copies, update the archive as well. Both the artwork and prompts use [CC0-1.0](site/assets/LICENSE).

The workflow in `.github/workflows/pages.yml` builds and deploys the site to GitHub Pages on pushes to `main` and supports manual runs. Set the repository's Pages source to GitHub Actions. Relative asset paths allow the site to run under `/voices/`.
