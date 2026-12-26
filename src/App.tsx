import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleHelp, Stars, X } from 'lucide-react';
import { formatTime, logPasswordAttempt, readPasswordAttempts, type Identity, type PasswordAttempt } from './services/activityLog';
import { LetterContent } from './components/LetterContent';
import { authenticateAccess, restoreIdentity } from './services/auth';

const MUSIC_TRACK = new URL('./100 Words - Prateek Kuhad (Karaoke Version) [oOl8oOmkShs].mp3', import.meta.url).href;
const HINT = 'What I call you, what Ash calls you (but mind the spelling), followed by our birthdates.';
const STARS = Array.from({ length: 22 }, (_, i) => ({ left: `${(i * 47 + 9) % 100}%`, top: `${(i * 71 + 5) % 100}%`, delay: `${(i % 7) * -0.8}s`, size: i % 5 === 0 ? 2 : 1 }));

function LetterPage() {
  const letterRef = useRef<HTMLElement>(null);
  const [size, setSize] = useState({ width: 1, height: 1 });

  useEffect(() => {
    const element = letterRef.current;
    if (!element) return;
    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      setSize({ width: Math.max(1, rect.width), height: Math.max(1, rect.height) });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const inset = 0.75;
  const radius = 4.25;
  const width = Math.max(1, size.width - inset * 2);
  const height = Math.max(1, size.height - inset * 2);
  const perimeter = 2 * (width + height - 4 * radius) + 2 * Math.PI * radius;

  return <section className="post-login letter-experience">
    <article className="letter-page" ref={letterRef}>
      <svg className="letter-border-light" viewBox={`0 0 ${size.width} ${size.height}`} preserveAspectRatio="none" aria-hidden="true">
        <rect className="letter-border-base" x={inset} y={inset} width={width} height={height} rx={radius} />
        <rect className="meteor-stroke" x={inset} y={inset} width={width} height={height} rx={radius} strokeDasharray={`140 ${Math.max(0, perimeter - 140)}`}>
          <animate attributeName="stroke-dashoffset" from={String(perimeter)} to="0" dur="20s" calcMode="linear" repeatCount="indefinite" />
        </rect>
      </svg>
      <h1 className="letter-title">To my helium,</h1>
      <LetterContent />
    </article>
  </section>;
}

function App() {
  const [password, setPassword] = useState(''); const [hintOpen, setHintOpen] = useState(false); const [identity, setIdentity] = useState<Identity | null>(null);
  const [events, setEvents] = useState<PasswordAttempt[]>([]); const [error, setError] = useState(false); const [errorMessage, setErrorMessage] = useState(''); const [authPending, setAuthPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null); const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    void restoreIdentity().then(restored => {
      if (restored) setIdentity(restored);
      if (restored === 'Hydrogen') void refreshEvents();
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!hintOpen) return; const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeHint(); };
    document.addEventListener('keydown', closeOnEscape); return () => document.removeEventListener('keydown', closeOnEscape);
  }, [hintOpen]);

  async function refreshEvents() {
    try { setEvents(await readPasswordAttempts()); } catch (cause) { console.error('Could not load password attempts.', cause); }
  }
  function closeHint() { setHintOpen(false); }
  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    if (authPending) return;
    setAuthPending(true); setError(false); setErrorMessage('');
    try {
      const who = await authenticateAccess(password);
      if (!who) {
        void logPasswordAttempt(false);
        setError(true); setPassword(''); setErrorMessage('');
        return;
      }
      void logPasswordAttempt(true, who);
      setIdentity(who); setError(false);
      if (who === 'Hydrogen') void refreshEvents();
      const audio = audioRef.current;
      if (audio) { audio.volume = 0.35; void audio.play().catch(() => undefined); }
    } catch (cause) {
      void logPasswordAttempt(false);
      setError(true); setErrorMessage(cause instanceof Error ? cause.message : 'Authentication could not be completed.');
    } finally { setAuthPending(false); }
  }
  const onPasswordChange = (value: string) => { setPassword(value.slice(0, 9)); setError(false); };

  return <main className="app-shell"><audio ref={audioRef} src={MUSIC_TRACK} loop preload="auto" playsInline aria-hidden="true" /><div className="star-field" aria-hidden="true">{STARS.map((star, i) => <i key={i} style={{ left: star.left, top: star.top, animationDelay: star.delay, width: star.size, height: star.size }} />)}</div><div className="grain" aria-hidden="true" />
    {!identity ? <section className="login-content" aria-label="Access">
      <Stars className="mark" size={30} strokeWidth={1.5} aria-hidden="true" /><h1>An interstellar dispatch</h1><p className="subtitle">Signal received</p>
      <form onSubmit={submit} className="access-form"><div className={`password-slots${error ? ' has-error' : ''}`} role="group" aria-label="Password, nine characters">
        {Array.from({ length: 9 }, (_, i) => <div className={`slot${password.length === i ? ' active' : ''}`} key={i} aria-hidden="true">{password[i] ? <span className="slot-dot" /> : null}</div>)}
        <input ref={inputRef} className="password-input" type="password" value={password} onChange={event => onPasswordChange(event.target.value)} autoComplete="current-password" inputMode="text" enterKeyHint="go" aria-label="Enter password" maxLength={9} onPaste={event => { const pasted = event.clipboardData.getData('text').slice(0, 9); event.preventDefault(); onPasswordChange(pasted); }} />
      </div><button className="access-button" type="submit" disabled={authPending}>{authPending ? 'Connecting' : 'Access'}</button>{errorMessage && <p className="auth-error" role="status">{errorMessage}</p>}</form>
      <button className="hint-button" type="button" aria-label="Password hint" onClick={() => setHintOpen(true)}><CircleHelp size={17} strokeWidth={1.5} /></button>
    </section> : identity === 'Hydrogen' ? <section className="post-login" key={identity}><h1>Password attempts</h1><div className="log-list">{events.map(entry => <article className="log-entry" key={entry.id}><time>{formatTime(entry.attemptedAt)}</time><p>{entry.successful ? `Successful login${entry.identity ? ` as ${entry.identity}` : ''}` : 'Incorrect password'}</p></article>)}</div></section> : <LetterPage />}
    {hintOpen && createPortal(<div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeHint(); }}><div className="hint-modal" role="dialog" aria-modal="true" aria-label="Password hint"><button className="modal-close" type="button" aria-label="Close hint" onClick={closeHint}><X size={17} strokeWidth={1.6} /></button><p>{HINT}</p></div></div>, document.body)}
  </main>;
}
export default App;
