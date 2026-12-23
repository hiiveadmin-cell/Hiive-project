import { useCallback, useEffect, useState } from 'react';
import { PARTNERS_CATALOG, type PartnerEntry } from './partnersCatalog';
import { supabase } from './supabase';

interface Row {
  id: string;
  category: PartnerEntry['category'];
  name: string;
  url: string;
  logo: string;
  description_en: string;
  description_mr: string;
}

const toEntry = (r: Row): PartnerEntry => {
  const base = PARTNERS_CATALOG.find((p) => p.id === r.id);
  return {
    id: r.id,
    category: r.category,
    name: r.name,
    url: r.url,
    logo: r.logo,
    logoAlt: r.name,
    logoStyle: base && base.logo === r.logo ? base.logoStyle : undefined,
    role: r.description_en ? [r.description_en, r.description_mr || r.description_en] : null,
    go: base?.go ?? [`About ${r.name}`, `${r.name} विषयी`],
  };
};

export function usePartners() {
  const [partners, setPartners] = useState<PartnerEntry[]>(supabase ? [] : PARTNERS_CATALOG);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!supabase) return;
    const { data, error: e } = await supabase.from('site_partners').select('*').order('sort');
    if (e) {
      setError(e.message);
      setPartners(PARTNERS_CATALOG);
      return;
    }
    setError('');
    setPartners((data as Row[]).map(toEntry));
  }, []);

  useEffect(() => {
    void reload();
    const client = supabase;
    if (!client) return;
    const channel = client
      .channel(`site-partners-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_partners' }, () => void reload())
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [reload]);

  return { partners, error, reload };
}

const DENIED = 'Not saved. Sign in with a Supabase admin account that is listed in partner_admins.';

export async function savePartner(id: string, description: string | null, file: File | null) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const changes: Partial<Row> =
    description === null ? {} : { description_en: description.trim(), description_mr: '' };
  if (file) {
    if (file.size > 2 * 1024 * 1024) throw new Error('Logo must be 2 MB or smaller.');
    const path = `${id}-${Date.now()}.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('partner-logos').upload(path, file);
    if (error) throw new Error(error.message);
    changes.logo = supabase.storage.from('partner-logos').getPublicUrl(path).data.publicUrl;
  }
  const { data, error } = await supabase.from('site_partners').update(changes).eq('id', id).select();
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error(DENIED);
}

export async function removePartner(id: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('site_partners').delete().eq('id', id).select();
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error(DENIED);
}