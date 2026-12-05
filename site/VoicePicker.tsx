import { useMemo, useRef, useState } from 'react';
import { describeVoice, DIALECTS, QUALITIES, REGIONS, SERIES, type PickerVoice, type Voice } from '../src/voice-catalog';
import { stopAudio, VoiceCard } from './VoiceCard';

const groups = {
  series: { label: '声音', options: SERIES },
  region: { label: '地区', options: REGIONS },
  quality: { label: '音质', options: QUALITIES },
  dialect: { label: '方言', options: DIALECTS },
};
type Dimension = keyof typeof groups;
const dimensions: Dimension[] = ['series', 'region', 'quality', 'dialect'];
const initialSelection = { series: 'all', region: 'all', quality: 'all', dialect: 'all' };

export function VoicePicker({ voices }: { voices: Voice[] }) {
  const cards = useMemo(() => voices.map(describeVoice), [voices]);
  const [selection, setSelection] = useState(initialSelection);
  const [search, setSearch] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const selectedAudio = useRef<HTMLAudioElement>(null);
  const query = search.trim().toLowerCase();
  const searching = query !== '' || dimensions.some(key => selection[key] !== 'all');

  function matches(voice: PickerVoice, except?: Dimension) {
    return voice.search.includes(query) && dimensions.every(key =>
      key === except || selection[key] === 'all' || voice[key].id === selection[key]);
  }

  const visible = cards.filter(card => matches(card));

  function resetFilters() {
    setSelection(initialSelection);
    setSearch('');
    searchInput.current?.focus();
  }

  function selectAudio(audio: HTMLAudioElement) {
    if (selectedAudio.current && selectedAudio.current !== audio) stopAudio(selectedAudio.current);
    selectedAudio.current = audio;
  }

  function filterRow(key: Dimension, extraClass = '') {
    const { label, options } = groups[key];
    const all = { id: 'all', label: key === 'series' ? '全部声音' : '全部' };
    const available = cards.filter(card => matches(card, key));
    return (
      <div className={`filter-row ${extraClass}`.trimEnd()}>
        <span className="filter-title" id={`${key}-label`}>{label}</span>
        <div className="filters" role="group" aria-labelledby={`${key}-label`}
          aria-describedby={key === 'quality' ? 'quality-guide' : undefined}>
          {[all, ...options].map(({ id, label }) => {
            const active = selection[key] === id;
            const count = id === 'all' ? available.length : available.filter(card => card[key].id === id).length;
            return (
              <button key={id} type="button" className={active ? 'filter active' : 'filter'}
                data-value={id} aria-pressed={active} disabled={!active && id !== 'all' && count === 0}
                onClick={() => setSelection({ ...selection, [key]: key === 'series' && active ? 'all' : id })}>
                {label} <span data-count="">{count}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section className="voice-section" id="voices" aria-labelledby="voices-title">
      <div className="section-heading">
        <div><span className="eyebrow">THE VOICE COLLECTION</span><h2 id="voices-title">来，翻个牌 <span aria-hidden="true">↘</span></h2></div>
        <span className="count-sticker">{cards.length} VOICES ♡</span>
      </div>
      {filterRow('series', 'series-filters')}
      <div className="toolbar">
        {filterRow('region')}
        <label className="search"><span aria-hidden="true">⌕</span>
          <input ref={searchInput} id="search" type="search" placeholder="找找熟悉的名字…" aria-label="搜索音色名字"
            autoComplete="off" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
      </div>
      <div className="filter-panel">
        {filterRow('quality')}
        <p className="quality-guide" id="quality-guide"><span>标有「AI 合成」的音色来自 Edge TTS。</span>macOS 系统音色的音质分级：<span>标准版</span><b aria-hidden="true">↗</b><span>增强版 <small>Enhanced</small></span><b aria-hidden="true">↗</b><span className="premium-guide">高品质版 <small>Premium</small></span></p>
        {filterRow('dialect', 'dialect-filters')}
      </div>
      <div className="results-bar">
        <p id="result-count" className="result-count" role="status">{visible.length} 个声音，等你试听</p>
        {searching && <button id="clear-filters" type="button" onClick={resetFilters}>清除筛选 ×</button>}
      </div>
      <div className="voice-grid">
        {visible.map(voice => <VoiceCard key={voice.id} voice={voice} onSelectAudio={selectAudio} />)}
      </div>
      {visible.length === 0 && (
        <div className="empty-state"><span aria-hidden="true">(｡•́︿•̀｡)</span><h3>还没找到这个声音</h3>
          <p>换个名字，或看看其他地区吧。</p><button type="button" id="reset-filters" onClick={resetFilters}>看看全部声音 ↗</button>
        </div>
      )}
    </section>
  );
}
