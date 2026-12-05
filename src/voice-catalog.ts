export interface Voice {
  id: string;
  name: string;
  displayName: string;
  locale: string;
  quality: string;
  dialect: string;
  greeting: string;
  audio: string;
  duration: number;
  text: string;
  identifier?: string;
}

export const SERIES = [{ id: 'siri', label: 'Siri' }, { id: 'edge', label: 'Edge TTS' }];
export const seriesOf = (voice: Voice) => ({ id: SERIES.find(series => voice.id.startsWith(series.id + '-'))?.id ?? 'other' });
export const REGIONS = [
  { id: 'mainland', label: '大陆', english: 'Mainland China' },
  { id: 'hongkong', label: '香港', english: 'Hong Kong' },
  { id: 'taiwan', label: '台湾', english: 'Taiwan' },
];
export const QUALITIES = [
  { id: 'neural', label: 'AI 合成', english: 'Neural', rank: 0 },
  { id: 'standard', label: '标准版', english: 'Standard', rank: 0 },
  { id: 'enhanced', label: '增强版', english: 'Enhanced', rank: 1 },
  { id: 'premium', label: '高品质版', english: 'Premium', rank: 2 },
];
export const DIALECTS = [
  { id: 'mandarin', label: '普通话', english: 'Mandarin' },
  { id: 'northeastern', label: '东北话（辽宁）', english: 'Northeastern Mandarin (Liaoning)' },
  { id: 'shaanxi', label: '陕西话', english: 'Shaanxi dialect' },
  { id: 'sichuan', label: '四川话', english: 'Sichuan dialect' },
  { id: 'cantonese', label: '粤语', english: 'Cantonese' },
  { id: 'taiwan-mandarin', label: '台湾口音', english: 'Taiwanese Mandarin' },
];
export function regionOf(voice: Voice) {
  const id = voice.locale === 'zh_TW' ? 'taiwan' : voice.locale === 'zh_HK' ? 'hongkong' : 'mainland';
  return REGIONS.find(region => region.id === id)!;
}
export const qualityOf = (voice: Voice) => QUALITIES.find(quality => quality.id === voice.quality);
export const dialectOf = (voice: Voice) => DIALECTS.find(dialect => dialect.id === voice.dialect);

export function describeVoice(voice: Voice, index: number) {
  const series = seriesOf(voice);
  const region = regionOf(voice);
  // loadVoices validates the quality and dialect before publishing the catalog.
  const quality = qualityOf(voice)!;
  const dialect = dialectOf(voice)!;
  const search = [voice.displayName, voice.name, region.label, quality.label, quality.english, dialect.label];
  return {
    ...voice, index, series, region, quality, dialect,
    search: search.join(' ').toLowerCase(),
  };
}

export type PickerVoice = ReturnType<typeof describeVoice>;
