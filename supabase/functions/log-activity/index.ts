import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { clientIp, corsHeaders, jsonResponse, sha256 } from '../_shared/http.ts';

const safeMetadataKeys = new Set(['attempt', 'button_name', 'media_name', 'duration_seconds', 'previous_screen', 'next_screen']);

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return jsonResponse({ error: 'Logging service is not configured.' }, 503);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON.' }, 400); }
  const sessionId = body.session_id;
  const eventType = body.event_type;
  const screen = body.screen;
  const description = body.description;
  if (typeof sessionId !== 'string' || !/^[A-Za-z0-9._-]{8,100}$/.test(sessionId)
    || typeof eventType !== 'string' || eventType.length < 1 || eventType.length > 80
    || typeof screen !== 'string' || screen.length < 1 || screen.length > 100
    || typeof description !== 'string' || description.length < 1 || description.length > 600) {
    return jsonResponse({ error: 'Invalid activity event.' }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const authorization = request.headers.get('Authorization') ?? '';
  const bearer = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  let userId: string | null = null;
  let identity: unknown;
  if (bearer && bearer !== anonKey) {
    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await authClient.auth.getUser(bearer);
    if (error || !data.user) return jsonResponse({ error: 'Invalid session.' }, 401);
    userId = data.user.id;
    identity = data.user.app_metadata?.identity;
  }

  if (identity !== undefined && identity !== 'Hydrogen' && identity !== 'Helium') return jsonResponse({ error: 'Identity is not authorized.' }, 403);
  const rateKey = await sha256(`${clientIp(request)}|${sessionId}`);
  const { data: allowed, error: rateError } = await admin.rpc('consume_activity_rate_limit', { p_rate_key: rateKey, p_limit: userId ? 120 : 30, p_window_seconds: 60 });
  if (rateError || allowed !== true) return jsonResponse({ error: 'Activity limit reached.' }, 429);

  const metadata: Record<string, string | number> = {};
  if (body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)) {
    for (const [key, value] of Object.entries(body.metadata as Record<string, unknown>)) {
      if (!safeMetadataKeys.has(key)) continue;
      if (typeof value === 'string' && value.length <= 100) metadata[key] = value;
      if (key === 'attempt' && typeof value === 'number' && Number.isInteger(value) && value > 0 && value < 1000) metadata[key] = value;
      if (key === 'duration_seconds' && typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 86400) metadata[key] = value;
    }
  }

  if (eventType === 'Failed login') {
    const { count, error: countError } = await admin.from('activity_logs').select('id', { count: 'exact', head: true }).eq('session_id', sessionId).eq('event_type', 'Failed login');
    if (countError) return jsonResponse({ error: 'Could not count failed login attempts.' }, 500);
    metadata.attempt = (count ?? 0) + 1;
  }

  const { error } = await admin.from('activity_logs').insert({
    session_id: sessionId,
    user_id: userId,
    identity: identity ?? null,
    event_type: eventType,
    screen,
    description: eventType === 'Failed login' ? `Failed login attempt ${metadata.attempt}.` : description,
    metadata
  });
  if (error) return jsonResponse({ error: 'Could not save activity event.' }, 500);
  return jsonResponse({ saved: true });
});
