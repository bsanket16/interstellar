import { supabase } from './supabaseClient';

export type Identity = 'Hydrogen' | 'Helium';
export type PasswordAttempt = {
  id: string;
  attemptedAt: string;
  successful: boolean;
  identity: Identity | null;
};

export async function logPasswordAttempt(successful: boolean, identity: Identity | null = null) {
  if (!supabase) return;
  const { error } = await supabase.from('password_attempts').insert({
    successful,
    identity: successful ? identity : null
  });
  if (error) console.error('Could not save password attempt.', error.message);
}

export async function readPasswordAttempts(): Promise<PasswordAttempt[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('password_attempts')
    .select('id, attempted_at, successful, identity')
    .order('attempted_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map(row => ({
    id: row.id,
    attemptedAt: row.attempted_at,
    successful: row.successful,
    identity: row.identity === 'Hydrogen' || row.identity === 'Helium' ? row.identity : null
  }));
}

export function formatTime(value: string) {
  return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' });
}
