import type { Voice } from '../src/voice-catalog';
import { VoicePicker } from './VoicePicker';

export function App({ voices }: { voices: Voice[] }) {
  return (
    <>
      <header className="site-header">
        <a className="brand" href="./">voices<span aria-hidden="true">♡</span></a>
        <span className="header-note"><span className="tiny-star" aria-hidden="true">✦</span> 给你的弹幕选个声音</span>
        <a className="header-button" href="#voices">去选声音 <span aria-hidden="true">↗</span></a>
      </header>
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <span className="eyebrow"><span aria-hidden="true">♥</span> YOUR VOICE, YOUR VIBE</span>
            <h1 id="hero-title">你的弹幕，<br /><span>你来选声音<svg className="title-star" viewBox="0 0 64 64" aria-hidden="true"><path d="m32 0 8 24 24 8-24 8-8 24-8-24L0 32l24-8Z"/></svg></span></h1>
            <p>先试听，再复制喜欢的音色卡片上的指令。<br />发到直播间，就能用这个声音读你的弹幕 ♡</p>
            <a className="hero-button" href="#voices">给我的弹幕选声音 <span aria-hidden="true">↓</span></a>
            <span className="hero-caption">{voices.length} 个声音 · 等你翻牌</span>
          </div>
          <div className="hero-art" aria-hidden="true">
            <img className="hero-character" src="assets/hero-character.webp" width="800" height="800" alt="" fetchPriority="high" draggable={false} />
            <div className="orbit-star">✦</div>
            <div className="sticker sticker-top">SOUND ON!</div>
            <div className="sound-window">
              <div className="window-bar"><span>♡ voice crush.exe</span><span>— &nbsp; □ &nbsp; ×</span></div>
              <div className="window-screen"><span className="screen-label">FIND YOUR FREQUENCY</span><div className="big-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span className="screen-heart">♡</span><div className="screen-baseline"><span>GOOD VIBES ONLY</span><span>VOL. 100%</span></div></div>
              <div className="window-bottom"><span className="fake-play">▶</span><div className="fake-track"><span></span></div><span>SOUND ON ♡</span></div>
            </div>
            <div className="sticker sticker-bottom">听见喜欢的你 <span>♡</span></div>
            <div className="doodle-heart">♥</div>
          </div>
        </section>
        <div className="ribbon" aria-hidden="true"><span>PICK A VOICE</span><b>✦</b><span>MAKE IT YOURS</span><b>♡</b><span>SOUND CHECK</span><b>✦</b><span>PICK A VOICE</span><b>♡</b><span>MAKE IT YOURS</span></div>
        <VoicePicker voices={voices} />
        <section className="end-note"><span aria-hidden="true">♡</span><p>选好后，把卡片上的指令发到直播间。<br /><strong>你发的弹幕，用你选的声音读。</strong></p><span aria-hidden="true">✦</span></section>
      </main>
      <footer><a className="brand" href="./">voices<span aria-hidden="true">♡</span></a><span>A LITTLE SOUND, A LOT OF VIBE.</span><a href="https://github.com/litomore-live/voices" target="_blank" rel="noopener noreferrer">GitHub ↗</a></footer>
    </>
  );
}
