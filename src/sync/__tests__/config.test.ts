import { getSupabaseConfig, partageDisponible } from '../config';

test('sans identifiants, le partage est indisponible et rien ne lève', () => {
  const env = {};
  expect(getSupabaseConfig(env)).toBeNull();
  expect(partageDisponible(env)).toBe(false);
});

test('avec les deux identifiants, la configuration est complète', () => {
  const env = {
    EXPO_PUBLIC_SUPABASE_URL: 'https://exemple.supabase.co',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'cle-anonyme',
  };
  expect(getSupabaseConfig(env)).toEqual({
    url: 'https://exemple.supabase.co',
    anonKey: 'cle-anonyme',
  });
  expect(partageDisponible(env)).toBe(true);
});

test('un seul identifiant ne suffit pas', () => {
  expect(
    getSupabaseConfig({ EXPO_PUBLIC_SUPABASE_URL: 'https://exemple.supabase.co' })
  ).toBeNull();
  expect(getSupabaseConfig({ EXPO_PUBLIC_SUPABASE_ANON_KEY: 'cle-anonyme' })).toBeNull();
});
