import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleHelp, Stars, X } from 'lucide-react';
import { exportEvents, formatTime, getSessionId, logEvent, readEvents, type ActivityEvent, type Identity } from './services/activityLog';

const GUEST_PASSWORD = 'aastu1628';
const OWNER_PASSWORD = import.meta.env.VITE_OWNER_PASSWORD;
const MUSIC_TRACK = new URL('./100 Words - Prateek Kuhad (Karaoke Version) [oOl8oOmkShs].mp3', import.meta.url).href;
const HINT = 'What I call you, what Ash calls you (but mind the spelling), followed by our birthdates.';
const STARS = Array.from({ length: 22 }, (_, i) => ({ left: `${(i * 47 + 9) % 100}%`, top: `${(i * 71 + 5) % 100}%`, delay: `${(i % 7) * -0.8}s`, size: i % 5 === 0 ? 2 : 1 }));
const LETTER_DEMO_PAGES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer at sem sed neque feugiat consequat. Aenean vitae purus at justo tempor varius. Donec porttitor, lectus in blandit aliquet, nibh sapien suscipit arcu, vitae gravida risus erat vel nisl. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae; sed ut perspiciatis unde omnis iste natus error sit voluptatem. Curabitur sit amet tellus id lacus posuere interdum. Mauris sed mi sed libero posuere placerat. Praesent a nunc in neque posuere pellentesque. Nulla facilisi. In hac habitasse platea dictumst.\n\nPellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Nam vitae lorem quis orci iaculis semper. Suspendisse potenti. Integer euismod, massa eget commodo dictum, justo ipsum consequat enim, at luctus arcu ligula vel erat. Quisque vitae quam quis magna convallis viverra. Proin sed tincidunt justo. Donec vulputate libero sit amet dolor luctus, sit amet suscipit tellus tempus. Etiam in diam non mi egestas tempor. Nunc ornare lectus quis lectus suscipit, vel tempus arcu consequat.',
  'Aliquam erat volutpat. Sed posuere augue ut nibh feugiat, a elementum tortor volutpat. Vivamus cursus tristique sapien, vitae mattis lacus. Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam. Morbi consequat tristique velit, a lobortis justo malesuada in. Nunc consequat neque ut augue malesuada, vel ultricies urna malesuada.\n\nInteger at sem sed neque feugiat consequat. Aenean vitae purus at justo tempor varius. Donec porttitor, lectus in blandit aliquet, nibh sapien suscipit arcu, vitae gravida risus erat vel nisl. Quisque vitae quam quis magna convallis viverra. Proin sed tincidunt justo. Suspendisse potenti. Nulla facilisi. In hac habitasse platea dictumst.\n\nPraesent a nunc in neque posuere pellentesque. Donec vulputate libero sit amet dolor luctus, sit amet suscipit tellus tempus. Etiam in diam non mi egestas tempor. Nam vitae lorem quis orci iaculis semper. Nunc ornare lectus quis lectus suscipit, vel tempus arcu consequat.',
  'Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae; sed ut perspiciatis unde omnis iste natus error sit voluptatem. Curabitur sit amet tellus id lacus posuere interdum. Mauris sed mi sed libero posuere placerat.\n\nPellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Integer euismod, massa eget commodo dictum, justo ipsum consequat enim, at luctus arcu ligula vel erat. Aliquam erat volutpat. Sed posuere augue ut nibh feugiat, a elementum tortor volutpat.\n\nVivamus cursus tristique sapien, vitae mattis lacus. Morbi consequat tristique velit, a lobortis justo malesuada in. Nunc consequat neque ut augue malesuada, vel ultricies urna malesuada. Nulla facilisi. In hac habitasse platea dictumst.'
];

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
        <rect className="meteor-trail" x={inset} y={inset} width={width} height={height} rx={radius} strokeDasharray={`80 ${Math.max(0, perimeter - 80)}`}>
          <animate attributeName="stroke-dashoffset" from={String(perimeter)} to="0" dur="25s" calcMode="linear" repeatCount="indefinite" />
        </rect>
        <rect className="meteor-glow" x={inset} y={inset} width={width} height={height} rx={radius} strokeDasharray={`17 ${Math.max(0, perimeter - 17)}`}>
          <animate attributeName="stroke-dashoffset" from={String(perimeter + 17)} to="17" dur="25s" begin="-0.04s" calcMode="linear" repeatCount="indefinite" />
        </rect>
        <rect className="meteor-star" x={inset} y={inset} width={width} height={height} rx={radius} strokeDasharray={`4 ${Math.max(0, perimeter - 4)}`}>
          <animate attributeName="stroke-dashoffset" from={String(perimeter + 31)} to="31" dur="25s" begin="-0.07s" calcMode="linear" repeatCount="indefinite" />
        </rect>
      </svg>
      <h1 className="letter-title">To my helium,</h1>
      <p className="letter-copy">{LETTER_DEMO_PAGES.join('\n\n')}</p>
    </article>
  </section>;
}

function App() {
  const [password, setPassword] = useState(''); const [hintOpen, setHintOpen] = useState(false); const [identity, setIdentity] = useState<Identity | null>(null);
  const [events, setEvents] = useState<ActivityEvent[]>([]); const [failed, setFailed] = useState(0); const [error, setError] = useState(false); const [screen, setScreen] = useState('Password screen');
  const previousScreen = useRef(''); const screenStarted = useRef(Date.now()); const inputRef = useRef<HTMLInputElement>(null); const audioRef = useRef<HTMLAudioElement>(null);
  const currentScreen = useRef(screen); const currentIdentity = useRef(identity);
  currentScreen.current = screen; currentIdentity.current = identity;

  useEffect(() => {
    const existing = readEvents(); const sessionId = getSessionId(); const resumed = existing.some(e => e.sessionId === sessionId);
    logEvent('Website opened', 'Website opened.', 'Password screen');
    logEvent(resumed ? 'Session resumed' : 'New session started', resumed ? 'Session resumed.' : 'New session started.', 'Password screen');
    logEvent('Screen viewed', 'Password screen viewed.', 'Password screen'); logEvent('Password screen viewed', 'Password screen viewed.', 'Password screen');
    const activity = () => logEvent('Session activity', 'Session activity.', currentScreen.current, currentIdentity.current ?? undefined);
    const interval = window.setInterval(activity, 60_000); const close = () => {
      const activeScreen = currentScreen.current;
      const seconds = Math.max(0, Math.round((Date.now() - screenStarted.current) / 1000));
      logEvent('Screen time', `Spent ${seconds} seconds on ${activeScreen.toLowerCase()}.`, activeScreen, currentIdentity.current ?? undefined);
      logEvent('Session ended', 'Session ended.', activeScreen, currentIdentity.current ?? undefined);
    };
    window.addEventListener('pagehide', close); return () => { clearInterval(interval); window.removeEventListener('pagehide', close); };
  }, []);
  useEffect(() => {
    if (previousScreen.current && previousScreen.current !== screen) {
      const seconds = Math.max(0, Math.round((Date.now() - screenStarted.current) / 1000));
      logEvent('Screen time', `Spent ${seconds} seconds on ${previousScreen.current.toLowerCase()}.`, previousScreen.current, identity ?? undefined);
      logEvent('Screen viewed', `${screen} viewed.`, screen, identity ?? undefined);
    }
    previousScreen.current = screen; screenStarted.current = Date.now();
  }, [screen, identity]);
  useEffect(() => {
    if (!hintOpen) return; const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeHint(); };
    document.addEventListener('keydown', closeOnEscape); return () => document.removeEventListener('keydown', closeOnEscape);
  }, [hintOpen]);

  function refreshEvents() { setEvents(readEvents()); }
  function closeHint() { setHintOpen(false); logEvent('Hint popup closed', 'Helium closed the password hint.', 'Password screen'); refreshEvents(); }
  function submit(event?: React.FormEvent) {
    event?.preventDefault(); logEvent('Password submitted', 'A password was submitted.', 'Password screen');
    const matchesOwner = Boolean(OWNER_PASSWORD) && password === OWNER_PASSWORD; const matchesGuest = password === GUEST_PASSWORD;
    const attempting: Identity = matchesOwner ? 'Hydrogen' : 'Helium'; logEvent('Identity attempting access', `${attempting} attempted access.`, 'Password screen', attempting);
    if (!matchesOwner && !matchesGuest) {
      const attempt = failed + 1; setFailed(attempt); setError(true); setPassword('');
      logEvent('Incorrect password', 'Helium submitted an incorrect password.', 'Password screen', 'Helium'); logEvent('Failed attempt', `Failed attempt number ${attempt}.`, 'Password screen', 'Helium');
      logEvent('Failed login', 'Helium failed to log in.', 'Password screen', 'Helium'); refreshEvents(); return;
    }
    const who: Identity = matchesOwner ? 'Hydrogen' : 'Helium';
    logEvent('Correct password', `${who} entered a correct password.`, 'Password screen', who); logEvent('Successful login', `${who} successfully logged in.`, 'Password screen', who);
    logEvent('Session start', `${who} session started.`, 'Experience', who); setIdentity(who); setError(false); setScreen(who === 'Hydrogen' ? 'Owner activity log' : 'Experience'); refreshEvents();
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 0.35;
      void audio.play().catch(() => logEvent('Audio playback blocked', 'The browser could not start background audio.', 'Experience', who));
    }
  }
  function useButton(name: string) { logEvent('Button click', `${identity ?? 'Helium'} clicked ${name}.`, screen, identity ?? undefined); }
  const onPasswordChange = (value: string) => { setPassword(value.slice(0, 9)); setError(false); };

  return <main className="app-shell"><audio ref={audioRef} src={MUSIC_TRACK} loop preload="auto" playsInline aria-hidden="true" /><div className="star-field" aria-hidden="true">{STARS.map((star, i) => <i key={i} style={{ left: star.left, top: star.top, animationDelay: star.delay, width: star.size, height: star.size }} />)}</div><div className="grain" aria-hidden="true" />
    {!identity ? <section className="login-content" aria-label="Access">
      <Stars className="mark" size={30} strokeWidth={1.5} aria-hidden="true" /><h1>An interstellar dispatch</h1><p className="subtitle">Signal received</p>
      <form onSubmit={submit} className="access-form"><div className={`password-slots${error ? ' has-error' : ''}`} role="group" aria-label="Password, nine characters">
        {Array.from({ length: 9 }, (_, i) => <div className={`slot${password.length === i ? ' active' : ''}`} key={i} aria-hidden="true">{password[i] ? <span className="slot-dot" /> : null}</div>)}
        <input ref={inputRef} className="password-input" type="password" value={password} onChange={event => onPasswordChange(event.target.value)} onFocus={() => logEvent('Password input focused', 'Helium focused on password input.', 'Password screen', identity ?? 'Helium')} autoComplete="current-password" inputMode="text" enterKeyHint="go" aria-label="Enter password" maxLength={9} onPaste={event => { const pasted = event.clipboardData.getData('text').slice(0, 9); event.preventDefault(); onPasswordChange(pasted); }} />
      </div><button className="access-button" type="submit" onClick={() => useButton('Access')}>Access</button></form>
      <button className="hint-button" type="button" aria-label="Password hint" onClick={() => { useButton('Password hint'); logEvent('Hint button clicked', 'Helium clicked the password hint button.', 'Password screen'); logEvent('Hint popup opened', 'Helium opened the password hint.', 'Password screen'); setHintOpen(true); }}><CircleHelp size={17} strokeWidth={1.5} /></button>
    </section> : identity === 'Hydrogen' ? <section className="post-login" key={identity}><h1>Activity log</h1><button className="access-button export-button" onClick={() => { useButton('Download activity log'); exportEvents(); logEvent('Activity log exported', 'Hydrogen downloaded the activity log.', screen, identity); refreshEvents(); }}>Download activity-log.txt</button><div className="log-list">{events.map((entry, index) => <article className="log-entry" key={`${entry.timestamp}-${index}`}><time>{formatTime(entry.timestamp)}</time><p>{entry.description}</p></article>)}</div></section> : <LetterPage />}
    {hintOpen && createPortal(<div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeHint(); }}><div className="hint-modal" role="dialog" aria-modal="true" aria-label="Password hint"><button className="modal-close" type="button" aria-label="Close hint" onClick={closeHint}><X size={17} strokeWidth={1.6} /></button><p>{HINT}</p></div></div>, document.body)}
  </main>;
}
export default App;
