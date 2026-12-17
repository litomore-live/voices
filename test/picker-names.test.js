import assert from 'node:assert/strict';
import test from 'node:test';
import voices from '../voices.json' with {type: 'json'};
import {createPickerCatalog, voiceNames, withVoiceNames} from '../src/picker-names.js';

test('every website command has a matching shared name, including hidden samples', () => {
  for (const voice of voices) {
    const id = voice.identifier ?? voice.name;
    assert.equal(voiceNames.resolve(voice.displayName), id);
    assert.equal(voiceNames.displayName(id), voice.displayName);
    assert.equal(voiceNames.resolve(id), id);
  }
});

test('shared chat names resolve independently of the website samples', () => {
  for (const [input, expected] of [
    ['siri 2 普通话', 'com.apple.ttsbundle.gryphon-neural_Linfei_zh-CN_premium'],
    ['ＳＩＲＩ　２　粤语', 'com.apple.ttsbundle.gryphon-neural_Kayan_zh-HK_premium'],
    ['Siri二台湾口音', 'com.apple.ttsbundle.gryphon-neural_Shufen_zh-TW_premium'],
    ['晓晓', 'edge:zh-CN-XiaoxiaoNeural'],
  ]) {
    assert.equal(voiceNames.resolve(input), expected);
  }
  assert.equal(voiceNames.resolve('Siri 2'), 'Siri 2');
  assert.equal(voiceNames.resolve('An installed voice'), 'An installed voice');
  assert.throws(() => createPickerCatalog([
    {displayName: 'Siri 2 普通话', identifier: 'a'}, {displayName: 'SIRI二 普通话', identifier: 'b'},
  ]), /duplicate picker name/u);
});

test('labels only detected voices and preserves backend names and metadata', () => {
  const apple = Object.freeze({name: 'Binbin (Enhanced)', identifier: 'com.apple.voice.enhanced.zh-CN.Binbin'});
  const local = {name: 'Microsoft Example', culture: 'zh-CN'};
  const unknown = {name: 'New voice', identifier: 'new-id'};
  const edge = {name: 'edge:zh-CN-XiaoxiaoNeural', engine: 'edge'};
  assert.deepEqual(withVoiceNames([apple, local, unknown, edge]), [
    {...apple, displayName: '彬彬'}, {...local, displayName: local.name},
    {...unknown, displayName: unknown.name}, {...edge, displayName: '晓晓'},
  ]);
  assert.deepEqual(withVoiceNames([]), []);
});
