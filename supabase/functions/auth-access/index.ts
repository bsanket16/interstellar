import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { clientIp, corsHeaders, jsonResponse, sha256 } from '../_shared/http.ts';

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const ownerEmail = Deno.env.get('HYDROGEN_EMAIL');
  const guestEmail = Deno.env.get('HELIUM_EMAIL');
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !ownerEmail || !guestEmail) {
    return jsonResponse({ error: 'Authentication service is not configured.' }, 503);
  }

  let password = '';
  try {
    const body = await request.json();
    if (typeof body.password !== 'string' || body.password.length < 1 || body.password.length > 128) return jsonResponse({ authenticated: false }, 200);
    password = body.password;
  } catch { return jsonResponse({ authenticated: false }, 200); }

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const rateKey = await sha256(`auth|${clientIp(request)}`);
  const { data: allowed, error: rateError } = await admin.rpc('consume_activity_rate_limit', { p_rate_key: rateKey, p_limit: 10, p_window_seconds: 60 });
  if (rateError || allowed !== true) return jsonResponse({ authenticated: false, rate_limited: true }, 200);

  for (const expectedIdentity of ['Hydrogen', 'Helium'] as const) {
    const email = expectedIdentity === 'Hydrogen' ? ownerEmail : guestEmail;
    const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data, error } = await authClient.auth.signInWithPassword({ email, password });
    const identity = data.user?.app_metadata?.identity;
    if (!error && data.session && identity === expectedIdentity) {
      return jsonResponse({
        authenticated: true,
        identity,
        session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
      });
    }
  }
  return jsonResponse({ authenticated: false }, 200);
});
