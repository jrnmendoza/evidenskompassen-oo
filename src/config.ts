import type { SyncConfig } from './types';

// Published client uses the protected Supabase report. No private keys belong here.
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
