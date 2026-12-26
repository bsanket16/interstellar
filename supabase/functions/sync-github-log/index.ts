import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/http.ts';

type LogRow = { created_at: string; description: string };

function githubBody(text: string) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function formatLog(rows: LogRow[]) {
  const entries = rows.map(row => {
    const time = new Date(row.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' });
    return `[${time}] ${row.description}`;
  });
  return `INTERSTELLAR DISPATCH - ACTIVITY LOG\n\n${entries.join('\n')}\n`;
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!url || !anonKey || !serviceKey || !token) return jsonResponse({ error: 'Authentication required.' }, 401);

  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || authData.user?.app_metadata?.identity !== 'Hydrogen') return jsonResponse({ error: 'Hydrogen owner access required.' }, 403);

  const githubToken = Deno.env.get('GITHUB_TOKEN');
  const owner = Deno.env.get('GITHUB_OWNER');
  const repo = Deno.env.get('GITHUB_REPO');
  const branch = Deno.env.get('GITHUB_BRANCH');
  if (!githubToken || !owner || !repo || !branch) return jsonResponse({ error: 'GitHub sync secrets are incomplete.' }, 503);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const lockToken = crypto.randomUUID();
  const { data: locked, error: lockError } = await admin.rpc('acquire_activity_sync_lock', { p_lock_token: lockToken });
  if (lockError || locked !== true) return jsonResponse({ error: 'Another GitHub sync is already running.' }, 409);

  try {
    const rows: LogRow[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin.from('activity_logs').select('created_at, description').order('created_at', { ascending: true }).order('id', { ascending: true }).range(offset, offset + 999);
      if (error) throw new Error('Could not read activity logs from Supabase.');
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    const text = formatLog(rows);
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/activity-log.txt`;
    const commonHeaders = { Authorization: `Bearer ${githubToken}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    const getResponse = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers: commonHeaders });
    let sha: string | undefined;
    if (getResponse.ok) {
      const existing = await getResponse.json();
      sha = existing.sha;
      if (existing.encoding === 'base64' && typeof existing.content === 'string') {
        const currentText = new TextDecoder().decode(Uint8Array.from(atob(existing.content.replace(/\s/g, '')), character => character.charCodeAt(0)));
        if (currentText === text) return jsonResponse({ success: true, changed: false, count: rows.length, message: `Already current: ${rows.length} events.` });
      }
    } else if (getResponse.status !== 404) {
      throw new Error(`GitHub could not read activity-log.txt (${getResponse.status}).`);
    }

    const payload: Record<string, string> = { message: 'Sync activity log from Supabase', content: githubBody(text), branch };
    if (sha) payload.sha = sha;
    const putResponse = await fetch(apiUrl, { method: 'PUT', headers: { ...commonHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!putResponse.ok) throw new Error(`GitHub rejected the activity log update (${putResponse.status}).`);
    return jsonResponse({ success: true, changed: true, count: rows.length, message: `Synced ${rows.length} events to GitHub.` });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'GitHub sync failed.';
    return jsonResponse({ error: message }, 502);
  } finally {
    await admin.rpc('release_activity_sync_lock', { p_lock_token: lockToken });
  }
});
