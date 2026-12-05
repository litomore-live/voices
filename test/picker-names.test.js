import assert from 'node:assert/strict';
import test from 'node:test';
import voices from '../voices.json' with {type: 'json'};
import {createPickerCatalog} from '../src/picker-names.js';

test('every picker name selects the corresponding backend voice', () => {
  const picker = createPickerCatalog(voices);
  for (const voice of voices) {
    const id = voice.identifier ?? voice.name;
    assert.equal(picker.resolve(voice.displayName), id);
    assert.equal(picker.displayName(id), voice.displayName);
    assert.equal(picker.resolve(id), id);
  }
  for (const [input, expected] of [
    ['siri 2 普通话', 'siri-zh-cn-2'],
    ['ＳＩＲＩ　２　粤语', 'siri-yue-hk-2'],
    ['Siri二台湾口音', 'siri-zh-tw-2'],
    ['晓晓', 'edge-xiaoxiao'],
  ]) {
    assert.equal(picker.resolve(input), voices.find(voice => voice.id === expected).identifier);
  }
  assert.equal(picker.resolve('Siri 2'), 'Siri 2');
  assert.equal(picker.resolve('An installed voice'), 'An installed voice');
  assert.throws(() => createPickerCatalog([...voices, {displayName: 'SIRI二 普通话'}]), /duplicate picker name/u);
});
