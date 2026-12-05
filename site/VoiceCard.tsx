import { useEffect, useRef, useState } from 'react';
import type { PickerVoice } from '../src/voice-catalog';

export function stopAudio(audio: HTMLAudioElement) {
  audio.pause();
  if (audio.readyState > 0) audio.currentTime = 0;
}

interface Props {
  voice: PickerVoice;
  onSelectAudio: (audio: HTMLAudioElement) => void;
}

export function VoiceCard({ voice, onSelectAudio }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const command = `/voice ${voice.displayName}`;

  useEffect(() => {
    const audio = audioRef.current!;
    return () => {
      stopAudio(audio);
      clearTimeout(copyTimer.current);
    };
  }, []);

  async function togglePlayback() {
    const audio = audioRef.current!;
    if (!audio.paused) {
      stopAudio(audio);
      return;
    }
    onSelectAudio(audio);
    setFailed(false);
    if (audio.readyState > 0) audio.currentTime = 0;
    try {
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true);
    }
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      window.prompt('请手动复制弹幕指令', command);
      return;
    }
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <article className={playing ? 'voice-card is-playing' : 'voice-card'} data-series={voice.series.id} id={voice.id}>
      <div className="card-top">
        <span className="voice-number">VOICE / {String(voice.index + 1).padStart(2, '0')}</span>
        <span className="region-dot">{voice.region.label}</span>
      </div>
      <div className="voice-heading"><h3>{voice.displayName}</h3><span className="sparkle" aria-hidden="true">✦</span></div>
      <div className="voice-meta"><span>{command}</span></div>
      <div className="voice-tags">
        <span className={`edition quality-${voice.quality.id}`}>{voice.quality.label}<small>{voice.quality.english}</small></span>
        <span className="dialect">{voice.dialect.label}</span>
      </div>
      <p className="greeting">“{voice.greeting}”</p>
      <div className="card-player">
        <audio ref={audioRef} preload="none" src={voice.audio}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onEnded={() => { stopAudio(audioRef.current!); setPlaying(false); }}
          onError={() => { stopAudio(audioRef.current!); setPlaying(false); setFailed(true); }} />
        <button className="play-button" type="button" onClick={togglePlayback} aria-pressed={playing}
          aria-label={`${playing ? '停止' : '播放'} ${voice.displayName}，${voice.region.label}，${voice.dialect.label}，${voice.quality.label}`}>
          <span className="play-icon" aria-hidden="true">{playing ? '■' : '▶'}</span>
          <span className="play-label">{playing ? '停止试听' : '点击播放'}</span>
          <span className="mini-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </button>
        <button className="copy-button" type="button" onClick={copyCommand} value={command}
          aria-label={`复制指令，切换到${voice.displayName}`}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
            <path d="M10.5 4V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5H4" />
          </svg>
          <span className="copy-status" role="status">{copied ? '已复制' : '复制指令'}</span>
        </button>
        {failed && <p className="audio-error" role="status">暂时播放不了，<a href={voice.audio} download>下载试听 ↗</a></p>}
      </div>
    </article>
  );
}
