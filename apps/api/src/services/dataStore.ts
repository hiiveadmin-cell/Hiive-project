import {
  ADM_IDLE_MS,
  createSeedState,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';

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
    const { data: inserted, error } = await sb
      .from('applications')
      .upsert(
        {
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
        },
        { onConflict: 'ref_code' }
      )
      .select('id')
      .single();

    if (error || !inserted?.id) {
      console.error('[dataStore] Failed to persist application to Supabase:', error);
      throw new Error(error?.message || 'Failed to save application to Supabase');
    }

    if (app.members?.length) {
      const { error: memberError } = await sb.from('team_members').insert(
        app.members.map((m, idx) => ({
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
          id_type: m.idt || 'aadhaar',
          id_file_path: m.idf || '',
          address_proof_path: m.addr || '',
          member_order: idx + 1,
        }))
      );

      if (memberError) {
        console.error('[dataStore] Failed to persist team_members to Supabase:', memberError);
        throw new Error(`Failed to save team members: ${memberError.message}`);
      }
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
