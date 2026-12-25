export type Identity = 'Hydrogen' | 'Helium';
export type ActivityEvent = { timestamp: string; event: string; description: string; identity?: Identity; sessionId: string; screen: string };
const LOG_KEY = 'interstellar.activity.v1';
const SESSION_KEY = 'interstellar.session.v1';
const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export function getSessionId(): string {
  try { let id = sessionStorage.getItem(SESSION_KEY); if (!id) { id = makeId(); sessionStorage.setItem(SESSION_KEY, id); } return id; }
  catch { return 'session-unavailable'; }
}
export function readEvents(): ActivityEvent[] {
  try { const value = localStorage.getItem(LOG_KEY); return value ? JSON.parse(value) as ActivityEvent[] : []; } catch { return []; }
}
export function logEvent(event: string, description: string, screen: string, identity?: Identity) {
  const entry: ActivityEvent = { timestamp: new Date().toISOString(), event, description, identity, sessionId: getSessionId(), screen };
  try { localStorage.setItem(LOG_KEY, JSON.stringify([...readEvents(), entry])); } catch { /* Storage may be disabled or full. */ }
  return entry;
}
export function formatTime(value: string) { return new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
export function exportEvents() {
  const lines = readEvents().map(item => `[${formatTime(item.timestamp)}] ${item.description}`);
  const blob = new Blob([`INTERSTELLAR DISPATCH - ACTIVITY LOG\n\n${lines.join('\n')}\n`], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'activity-log.txt'; anchor.click(); URL.revokeObjectURL(url);
}
