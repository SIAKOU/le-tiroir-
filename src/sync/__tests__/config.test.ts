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

test('accepte aussi les noms de variables de Next.js', () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://exemple.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'cle-publiable',
  };
  expect(getSupabaseConfig(env)).toEqual({
    url: 'https://exemple.supabase.co',
    anonKey: 'cle-publiable',
  });
});

test('les noms Expo priment sur les noms Next', () => {
  const env = {
    EXPO_PUBLIC_SUPABASE_URL: 'https://expo.supabase.co',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'cle-expo',
    NEXT_PUBLIC_SUPABASE_URL: 'https://next.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'cle-next',
  };
  expect(getSupabaseConfig(env)).toEqual({ url: 'https://expo.supabase.co', anonKey: 'cle-expo' });
});

test('accepte la clé sous son ancien nom anon', () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://exemple.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'cle-anon',
  };
  expect(getSupabaseConfig(env)?.anonKey).toBe('cle-anon');
});
