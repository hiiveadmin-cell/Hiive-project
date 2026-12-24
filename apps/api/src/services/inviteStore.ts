import type { ApplicationRecord, InviteDecision } from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';

export async function persistTeamInviteDecision(
  app: ApplicationRecord,
  memberIndex: number,
  decision: InviteDecision,
  respondedAt: string
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { data: appRow, error: lookupError } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', app.ref)
    .maybeSingle();

  if (lookupError || !appRow?.id) return;

  const { error: memberError } = await sb
    .from('team_members')
    .update({
      invite_status: decision,
      invite_responded_at: respondedAt,
    })
    .eq('application_id', appRow.id)
    .eq('member_order', memberIndex + 1);

  if (memberError?.code === '42703') return;

  await sb
    .from('applications')
    .update({
      registration_complete: app.inviteCompletion !== 'pending',
    })
    .eq('id', appRow.id);
}

export async function syncApplicationMembersInSupabase(app: ApplicationRecord): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { data: appRow, error: lookupError } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', app.ref)
    .maybeSingle();

  if (lookupError || !appRow?.id) return;

  await sb
    .from('applications')
    .update({
      registration_complete: app.inviteCompletion !== 'pending',
    })
    .eq('id', appRow.id);

  const { error: deleteError } = await sb
    .from('team_members')
    .delete()
    .eq('application_id', appRow.id);
  if (deleteError) return;

  if (!app.members.length) return;

  const baseMembers = app.members.map((m, idx) => ({
    application_id: appRow.id,
    is_lead: Boolean(m.lead),
    full_name: m.name || '',
    email: m.email || '',
    mobile: m.mobile || '',
    organisation: m.org || '',
    role_or_course: m.role || '',
    prev_doc_type: m.cvt || '',
    prev_doc_path: m.cv || '',
    linkedin_url: m.li || '',
    id_type: m.idt || '',
    id_file_path: m.idf || '',
    address_proof_path: m.addr || '',
    member_order: idx + 1,
  }));

  const { error: insertError } = await sb.from('team_members').insert(
    app.members.map((m, idx) => ({
      ...baseMembers[idx],
      invite_status: m.inviteStatus || (m.lead ? 'accepted' : 'pending'),
      invite_responded_at: m.inviteRespondedAt || null,
    }))
  );

  if (insertError?.code === '42703') {
    await sb.from('team_members').insert(baseMembers);
  }
}
