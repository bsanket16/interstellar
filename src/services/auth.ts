import { supabase } from './supabaseClient';
import type { Identity } from './activityLog';

export async function authenticateAccess(password: string): Promise<Identity | null> {
  if (!supabase) throw new Error('Authentication is not configured yet.');
  const { data, error } = await supabase.functions.invoke('auth-access', { body: { password } });
  if (error) throw new Error('Could not reach the authentication service.');
  if (!data?.authenticated) return null;
  const identity = data.identity as Identity;
  const session = data.session as { access_token: string; refresh_token: string } | undefined;
  if (!session || (identity !== 'Hydrogen' && identity !== 'Helium')) throw new Error('Authentication returned an invalid session.');
  const { error: sessionError } = await supabase.auth.setSession(session);
  if (sessionError) throw new Error('Could not start the authenticated session.');
  return identity;
}

export async function restoreIdentity(): Promise<Identity | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const identity = data.session?.user.app_metadata.identity;
  return identity === 'Hydrogen' || identity === 'Helium' ? identity : null;
}
