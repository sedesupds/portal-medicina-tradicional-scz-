import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { PUBLIC_ENV } from './env';

let cachedClient: SupabaseClient | null = null;

/**
 * Devuelve un cliente único de Supabase si existen variables de entorno válidas.
 * En modo vista previa sin configurar (.env.local ausente) devuelve null de forma segura.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!PUBLIC_ENV.supabaseUrl || !PUBLIC_ENV.supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(PUBLIC_ENV.supabaseUrl, PUBLIC_ENV.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
