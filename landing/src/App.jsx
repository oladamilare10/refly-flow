import { useEffect, useRef, useState } from 'react';

const DOWNLOAD_URL = '/refly-flow-Setup.exe';
const VERSION = '1.0.0';
const SIZE = '137 MB';

/* ---------------------------------------------------------------- icons --- */
/* Consistent Lucide-style line icons — 1.75 stroke, no emoji as icons. */
const Icon = ({ path, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {path}
  </svg>
);

const icons = {
  swap: (
    <>
      <path d="m16 3 4 4-4 4" />
      <path d="M20 7H4" />
      <path d="m8 21-4-4 4-4" />
      <path d="M4 17h16" />
    </>
  ),
  video: (
    <>
      <path d="m22 8-6 4 6 4V8Z" />
      <rect width="14" height="12" x="2" y="6" rx="2" />
    </>
  ),
  image: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
    </>
  ),
  key: (
    <>
      <path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4" />
      <path d="m21 2-9.6 9.6" />
      <circle cx="7.5" cy="15.5" r="5.5" />
    </>
  ),
  bolt: <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />,
  edit: (
    <>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
    </>
  ),
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};

const features = [
  {
    icon: 'swap',
    title: 'Real-time face swap',
    text: 'Become any character live — anime hero, oil painting, cyberpunk — straight from your webcam with sub-second latency.',
    span: 'wide',
  },
  {
    icon: 'video',
    title: 'Built for OBS',
    text: 'A clean output mode feeds straight into OBS via window capture for streams and calls.',
  },
  {
    icon: 'image',
    title: 'Bring your own face',
    text: 'Drop in a reference photo to steer the look on top of your text prompt.',
  },
  {
    icon: 'edit',
    title: 'Change the look live',
    text: 'Swap prompt or reference image any time — it updates instantly, no restart.',
  },
  {
    icon: 'key',
    title: 'Your key, your machine',
    text: 'Bring your Decart API key. Stored locally, it never leaves your device.',
  },
  {
    icon: 'bolt',
    title: 'Runs on any laptop',
    text: 'One installer bundles every dependency. Install once, launch, go live.',
    span: 'wide',
  },
];

const steps = [
  { n: '01', title: 'Download & install', text: 'Run the Windows installer. Everything is bundled in — no setup.' },
  { n: '02', title: 'Add your API key', text: 'Paste your Decart key into Settings on first launch.' },
  { n: '03', title: 'Pick a look', text: 'Type a prompt or upload a reference picture, then hit Start Live.' },
  { n: '04', title: 'Go live in OBS', text: 'Add the output window as a source and stream as your new self.' },
];

const PROMPTS = [
  'anime hero, silver hair',
  'renaissance oil portrait',
  'cyberpunk street samurai',
  'claymation character',
  'pixar-style 3D',
  'noir detective',
  'watercolor sketch',
  'neon synthwave',
];

/* --------------------------------------------------------------- reveal --- */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('in');
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && (el.classList.add('in'), io.disconnect()),
      { threshold: 0.18 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

const Reveal = ({ children, className = '', as: Tag = 'div', style }) => {
  const ref = useReveal();
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={style}>
      {children}
    </Tag>
  );
};

function DownloadButton({ large, label = 'Download for Windows' }) {
  return (
    <a className={'btn-download' + (large ? ' btn-lg' : '')} href={DOWNLOAD_URL} download>
      <span className="btn-icon">
        <Icon path={icons.download} size={large ? 22 : 18} />
      </span>
      <span className="btn-text">
        {label}
        <small>
          v{VERSION} · {SIZE} · .exe installer
        </small>
      </span>
    </a>
  );
}

/* ------------------------------------------------------------- app demo --- */
function AppDemo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % PROMPTS.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="demo">
      <div className="demo-bar">
        <span className="dot r" />
        <span className="dot y" />
        <span className="dot g" />
        <span className="demo-title">Refly Flow</span>
        <span className="demo-live">
          <span className="live-dot" /> LIVE
        </span>
      </div>
      <div className="demo-body">
        <figure className="cam">
          <span className="cam-tag">Camera</span>
          <div className="cam-face">🙂</div>
        </figure>
        <div className="demo-flow">
          <Icon path={icons.arrow} size={20} />
        </div>
        <figure className="cam out">
          <span className="cam-tag">AI output</span>
          <div className="cam-face glow">🦸</div>
          <span className="scanline" />
        </figure>
      </div>
      <div className="demo-prompt">
        <span className="prompt-label">prompt</span>
        <span className="prompt-text" key={i}>
          {PROMPTS[i]}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ app --- */
export default function App() {
  return (
    <div className="page">
      <div className="aurora" aria-hidden />
      <div className="grain" aria-hidden />

      <header className="nav">
        <a className="brand" href="#top">
          <span className="brand-mark">
            <Icon path={icons.swap} size={18} />
          </span>
          Refly&nbsp;Flow
        </a>
        <nav className="nav-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <DownloadButton label="Download" />
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" /> Real-time · Windows · OBS-ready
            </span>
            <h1>
              Become anyone<br />
              on camera, <span className="grad">in real time.</span>
            </h1>
            <p className="lede">
              Refly Flow turns your webcam into a live AI character and pipes it straight
              into OBS Studio. Runs on any laptop. Bring your own prompt, your own reference
              photo, and your own API key.
            </p>
            <div className="hero-cta">
              <DownloadButton large />
              <a className="btn-ghost" href="#how">
                See how it works
                <Icon path={icons.arrow} size={18} />
              </a>
            </div>
            <p className="sub-note">Windows 10/11 · No account required · Free to install</p>
          </div>

          <Reveal className="hero-art" style={{ '--d': '120ms' }}>
            <AppDemo />
          </Reveal>
        </section>

        <div className="marquee" aria-hidden>
          <div className="marquee-track">
            {[...PROMPTS, ...PROMPTS].map((p, idx) => (
              <span className="chip" key={idx}>
                {p}
              </span>
            ))}
          </div>
        </div>

        <section id="features" className="section">
          <Reveal className="section-head">
            <span className="kicker">/ Built for creators</span>
            <h2>Everything you need to go live as someone else.</h2>
          </Reveal>
          <div className="bento">
            {features.map((f, idx) => (
              <Reveal
                key={f.title}
                className={`card ${f.span === 'wide' ? 'card-wide' : ''}`}
                style={{ '--d': `${idx * 60}ms` }}
              >
                <span className="card-icon">
                  <Icon path={icons[f.icon]} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="how" className="section">
          <Reveal className="section-head">
            <span className="kicker">/ Four steps</span>
            <h2>From download to live in minutes.</h2>
          </Reveal>
          <ol className="steps">
            {steps.map((s, idx) => (
              <Reveal as="li" key={s.n} className="step" style={{ '--d': `${idx * 70}ms` }}>
                <span className="step-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="cta">
          <Reveal className="cta-inner">
            <h2>Ready to transform your stream?</h2>
            <p>Download Refly Flow and go live as anyone in minutes.</p>
            <DownloadButton large />
          </Reveal>
        </section>
      </main>

      <footer className="footer">
        <span className="brand sm">
          <span className="brand-mark sm">
            <Icon path={icons.swap} size={14} />
          </span>
          Refly Flow v{VERSION}
        </span>
        <span className="footer-meta">Powered by Decart Lucy · Built with Electron</span>
      </footer>
    </div>
  );
}
