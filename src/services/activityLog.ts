import { supabase } from './supabaseClient';

export async function logPasswordAttempt(attemptValue: string, successful: boolean) {
  if (!supabase) return;
  const { error } = await supabase.from('password_attempts').insert({
    attempt_value: attemptValue,
    successful
  });
  if (error) console.error('Could not save password attempt.', error.message);
}
