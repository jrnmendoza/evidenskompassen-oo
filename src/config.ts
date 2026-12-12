import type { SyncConfig } from './types';

/**
 * Standardkonfiguration för datasynk när appen publiceras på GitHub Pages.
 *
 * - Lämna `provider: 'local'` för att köra helt lokalt i webbläsaren (t.ex. delad iPad i fikarummet).
 * - Byt till `'sheets'` och klistra in din Google Apps Script Web App-URL för enkel live-synk mellan telefoner.
 * - Eller byt till `'supabase'` med din Project URL + Publishable Anon Key för realtidsdatabas.
 *
 * OBS: Spara aldrig känsliga personuppgifter — endast anonyma { role, votes, scenarios, createdAt } skickas.
 */
export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  provider: 'supabase',
  sheetsEndpoint: '',
  supabaseUrl: 'https://fplwfpkmhealjvijfyno.supabase.co',
  supabaseAnonKey: 'sb_publishable_taxNja2IzDU2XEz1b2JaQA_tOVTvhIt',
  supabaseTable: 'jc_responses',
};

export const APP_META = {
  name: 'Evidenskompassen',
  unit: 'Operation Ortopedi · SUS Malmö',
  jcFormat: 'Journal Club · 2 träffar/termin · 90 min',
};
