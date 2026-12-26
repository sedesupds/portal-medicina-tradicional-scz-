import { z } from 'zod';

const publicEnvSchema = z.object({
  VITE_SUPABASE_URL: z.string().url().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().min(16).optional(),
  VITE_SITE_URL: z.string().url().optional(),
});

const DEFAULT_SUPABASE_URL = 'https://cjwwiaaoqoworxflddbe.supabase.co';
// Clave pública publishable de Supabase (diseñada para navegador; protegida por RLS)
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_IFExSwJpbrZF5WShNtAwTw_zm6EtOpR';
const DEFAULT_SITE_URL = 'https://portal-medicina-tradicional-scz.sedesupds.workers.dev';

const rawEnv = {
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_PUBLISHABLE_KEY,
  VITE_SITE_URL: import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL,
};

const parsed = publicEnvSchema.safeParse(rawEnv);

export const PUBLIC_ENV = parsed.success
  ? {
      supabaseUrl: parsed.data.VITE_SUPABASE_URL ?? null,
      supabaseAnonKey: parsed.data.VITE_SUPABASE_ANON_KEY ?? null,
      siteUrl: parsed.data.VITE_SITE_URL ?? null,
    }
  : {
      supabaseUrl: null,
      supabaseAnonKey: null,
      siteUrl: null,
    };

export const isSupabaseConfigured = Boolean(
  PUBLIC_ENV.supabaseUrl && PUBLIC_ENV.supabaseAnonKey,
);
