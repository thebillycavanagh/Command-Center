import { supabase } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  return u?.email ? { id: u.id, email: u.email } : null;
}

export async function signUp(email: string, password: string): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  const u = data.user ?? (data.session?.user ?? null);
  if (!u?.email) throw new Error('Sign-up did not return a user. Try signing in instead.');
  return { id: u.id, email: u.email };
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.user?.email) throw new Error('Sign-in failed. Check your email and password.');
  return { id: data.user.id, email: data.user.email };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
