import {
  ADM_IDLE_MS,
  createSeedState,
  isRegistrationComplete,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type AppStatus,
  type InviteStatus,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';
import { loadMentorAssignmentsByRef } from './mentorAssignmentStore.js';

// In DEMO_MODE (or before Supabase credentials are supplied), the API runs against
// the deterministic seed store and logs every mutation to the immutable audit trail.
// When SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are provided and DEMO_MODE=false,
// repository calls read/write via Supabase Postgres (Supavisor transaction pooler).

class DataStore {
  private state: AdminState = createSeedState();
  private visits: Array<Record<string, unknown>> = [];
  private grievances: Array<Record<string, unknown>> = [];
  private idempotencyKeys = new Map<string, { ref: string; createdAt: number }>();

  getState(): AdminState {
    return this.state;
  }

  resetDemo(): AdminState {
    this.state = createSeedState();
    this.idempotencyKeys.clear();
    return this.state;
  }

  getUserById(id: string): AdminUser | undefined {
    return this.state.users.find((u) => u.id === id && u.active);
  }

  getUserByEmail(email: string): AdminUser | undefined {
    return this.state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  logAudit(actorId: string, act: string, det = ''): void {
    this.state.audit.unshift({
      at: new Date().toISOString(),
      by: actorId,
      act,
      det,
    });
    if (this.state.audit.length > 5000) {
      this.state.audit.length = 5000;
    }

    const sb = getSupabaseAdmin();
    if (sb) {
      void sb.from('audit_logs').insert({
        actor_label: actorId,
        action: act,
        details: det,
      });
    }
  }

  checkIdempotency(key: string): string | null {
    const hit = this.idempotencyKeys.get(key);
    if (!hit) return null;
    if (Date.now() - hit.createdAt > ADM_IDLE_MS) {
      this.idempotencyKeys.delete(key);
      return null;
    }
    return hit.ref;
  }

  saveIdempotency(key: string, ref: string): void {
    this.idempotencyKeys.set(key, { ref, createdAt: Date.now() });
  }

  addVisit(v: Record<string, unknown>) {
    this.visits.unshift(v);
  }

  addGrievance(g: Record<string, unknown>) {
    this.grievances.unshift(g);
  }

  findGrievance(ticket: string, mobile: string) {
    return this.grievances.find(
      (g) => String(g.ticket).toUpperCase() === ticket.toUpperCase() && String(g.mobile) === mobile
    );
  }

  async saveApplicationToSupabase(app: ApplicationRecord, idempotencyKey?: string): Promise<void> {
    const sb = getSupabaseAdmin();
    if (!sb) return;
    const basePayload = {
      ref_code: app.ref,
      hackathon_id: app.hack,
      ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
      team_name: app.team,
      idea_title: app.title,
      category: app.cat,
      state: app.state,
      district: app.dist,
      city: app.city,
      pincode: app.pin,
      stage: app.stage,
      domain_label: app.dom,
      problem_statement: app.prob,
      proposed_solution: app.sol,
      technology_approach: app.tech || '',
      production_support: app.prod || '',
      production_details: app.prodDet || '',
      previous_work: app.pw || [],
      previous_work_files: app.pwFiles || [],
      deck_meta: app.deck || {},
      video_meta: app.video || {},
      answers: app.answers || [],
      citizenship_declared: Boolean(app.citizen),
      mentor_mode: app.mentorMode || 'assign',
      status: app.status,
      is_sample: Boolean(app.sample),
      submitted_at: app.submitted || new Date().toISOString(),
    };

    let { data: inserted, error } = await sb
      .from('applications')
      .upsert(
        {
          ...basePayload,
          registration_complete: app.inviteCompletion !== 'pending',
        },
        { onConflict: 'ref_code' }
      )
      .select('id')
      .single();

    if (error?.code === '42703') {
      const retry = await sb
        .from('applications')
        .upsert(basePayload, { onConflict: 'ref_code' })
        .select('id')
        .single();
      inserted = retry.data;
      error = retry.error;
    }

    if (error || !inserted?.id) {
      console.error('[dataStore] Failed to persist application to Supabase:', error);
      throw new Error(error?.message || 'Failed to save application to Supabase');
    }

    if (app.members?.length) {
      const baseMembers = app.members.map((m, idx) => ({
        application_id: inserted.id,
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

      let { error: memberError } = await sb.from('team_members').insert(
        app.members.map((m, idx) => ({
          ...baseMembers[idx],
          invite_status: m.inviteStatus || (m.lead ? 'accepted' : 'pending'),
          invite_responded_at: m.inviteRespondedAt || null,
        }))
      );

      if (memberError?.code === '42703') {
        const retryMembers = await sb.from('team_members').insert(baseMembers);
        memberError = retryMembers.error;
      }

      if (memberError) {
        console.error('[dataStore] Failed to persist team_members to Supabase:', memberError);
        throw new Error(`Failed to save team members: ${memberError.message}`);
      }
    }
  }

  async syncApplicationsFromSupabase(): Promise<void> {
    const sb = getSupabaseAdmin();
    if (!sb) return;
    try {
      const { data: rows, error } = await sb
        .from('applications')
        .select('*, team_members(*)')
        .order('submitted_at', { ascending: false });

      if (error || !rows) {
        if (error) console.error('[dataStore] Failed to load applications from Supabase:', error);
        return;
      }

      const existingByRef = new Map(this.state.apps.map((a) => [a.ref, a]));
      const assignmentsByRef = await loadMentorAssignmentsByRef();
      const seenRefs = new Set<string>();
      const hydrated: ApplicationRecord[] = [];

      for (const row of rows as Array<Record<string, unknown>>) {
        const ref = String(row.ref_code || '');
        if (!ref) continue;
        seenRefs.add(ref);
        const existing = existingByRef.get(ref);
        const rawMembers = Array.isArray(row.team_members)
          ? (row.team_members as Array<Record<string, unknown>>)
          : [];
        const members = rawMembers
          .slice()
          .sort((a, b) => Number(a.member_order ?? 1) - Number(b.member_order ?? 1))
          .map((m, idx) => {
            const existingMember = existing?.members?.[idx];
            const dbStatus = m.invite_status;
            const inviteStatus: InviteStatus | undefined =
              dbStatus === 'accepted' || dbStatus === 'pending' || dbStatus === 'declined'
                ? dbStatus
                : existingMember?.inviteStatus;
            const inviteRespondedAt = m.invite_responded_at
              ? String(m.invite_responded_at)
              : existingMember?.inviteRespondedAt;

            return {
              name: String(m.full_name || ''),
              email: String(m.email || ''),
              mobile: String(m.mobile || ''),
              org: String(m.organisation || ''),
              role: String(m.role_or_course || ''),
              lead: Boolean(m.is_lead),
              cv: String(m.prev_doc_path || ''),
              cvt: String(m.prev_doc_type || 'resume'),
              li: String(m.linkedin_url || ''),
              idt: String(m.id_type || ''),
              idf: String(m.id_file_path || ''),
              addr: String(m.address_proof_path || ''),
              ...(inviteStatus ? { inviteStatus } : {}),
              ...(inviteRespondedAt ? { inviteRespondedAt } : {}),
            };
          });

        const resolvedMembers = members.length ? members : existing?.members || [];
        const hack = String(row.hackathon_id || '');
        const cat = String(row.category || '');
        const inviteCompletion: 'pending' | 'complete' =
          typeof row.registration_complete === 'boolean'
            ? row.registration_complete
              ? 'complete'
              : 'pending'
            : existing?.inviteCompletion ||
              (isRegistrationComplete({ hack, cat, members: resolvedMembers }) ? 'complete' : 'pending');

        hydrated.push({
          ref,
          hack: String(row.hackathon_id || ''),
          team: String(row.team_name || ''),
          title: String(row.idea_title || ''),
          cat: String(row.category || ''),
          city: String(row.city || ''),
          dist: String(row.district || ''),
          state: String(row.state || 'Maharashtra'),
          pin: String(row.pincode || ''),
          submitted: row.submitted_at ? String(row.submitted_at) : existing?.submitted || '',
          sample: Boolean(row.is_sample),
          stage: String(row.stage || ''),
          dom: String(row.domain_label || ''),
          prob: String(row.problem_statement || ''),
          sol: String(row.proposed_solution || ''),
          tech: String(row.technology_approach || ''),
          members: resolvedMembers,
          deck: (row.deck_meta as ApplicationRecord['deck']) || {},
          video: (row.video_meta as ApplicationRecord['video']) || {},
          prod: String(row.production_support || ''),
          prodDet: String(row.production_details || ''),
          pw: Array.isArray(row.previous_work) ? (row.previous_work as ApplicationRecord['pw']) : [],
          pwFiles: Array.isArray(row.previous_work_files)
            ? (row.previous_work_files as string[])
            : [],
          answers: Array.isArray(row.answers) ? (row.answers as string[]) : [],
          citizen: Boolean(row.citizenship_declared),
          mentorMode: row.mentor_mode === 'choose' ? 'choose' : 'assign',
          mentors: assignmentsByRef ? assignmentsByRef.get(ref) || [] : existing?.mentors || [],
          status: String(row.status || 'submitted') as AppStatus,
          inviteCompletion,
          screen: row.screened_at
            ? {
                by: existing?.screen?.by || String(row.screened_by || 'Admin'),
                at: new Date(String(row.screened_at)).toLocaleDateString('en-GB'),
                ...(row.ineligible_reason ? { reason: String(row.ineligible_reason) } : {}),
                ...(row.ineligible_note ? { note: String(row.ineligible_note) } : {}),
              }
            : existing?.screen || null,
        });
      }

      const remaining = this.state.apps.filter((a) => !seenRefs.has(a.ref));
      this.state.apps = [...hydrated, ...remaining];
    } catch (err) {
      console.error('[dataStore] Failed to hydrate applications from Supabase:', err);
    }
  }

  async updateApplicationStatusInSupabase(
    ref: string,
    status: string,
    reason?: string,
    note?: string
  ): Promise<void> {
    const sb = getSupabaseAdmin();
    if (!sb) return;
    try {
      await sb
        .from('applications')
        .update({
          status,
          screened_at: new Date().toISOString(),
          ...(reason ? { ineligible_reason: reason } : {}),
          ...(note ? { ineligible_note: note } : {}),
        })
        .eq('ref_code', ref);
    } catch (err) {
      console.error('[dataStore] Failed to update application status in Supabase:', err);
    }
  }
}

export const dataStore = new DataStore();
