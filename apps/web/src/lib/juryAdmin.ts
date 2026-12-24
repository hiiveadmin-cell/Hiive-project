import {
  EVAL_ST,
  inScope,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type JuryMemberRecord,
  type JuryStatus,
} from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';

export async function decideJuryMember(params: {
  jury: JuryMemberRecord;
  status: JuryStatus;
  reason?: string;
  note?: string;
  actorName: string;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { jury, status, reason, note, actorName, updateAdm, logAudit } = params;
  const action = status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'withdraw';

  let updatedRecord: JuryMemberRecord = {
    ...jury,
    status,
    decided:
      status === 'pending'
        ? undefined
        : {
            by: actorName,
            at: new Date().toISOString(),
            ...(status === 'rejected' ? { reason, note } : {}),
          },
  };

  if (hasApiBackend()) {
    const res = await apiFetch<{ jury?: JuryMemberRecord }>(`/admin/jury/${jury.id}/decision`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        ...(status === 'rejected' ? { reason, note } : {}),
      }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to update jury decision.' };
    }
    if (res.data.jury) {
      updatedRecord = res.data.jury;
    }
  }

  updateAdm((prev) => ({
    ...prev,
    juryMembers: (prev.juryMembers || []).map((j) =>
      j.id === jury.id ? updatedRecord : j
    ),
    users:
      status === 'approved'
        ? prev.users.map((u) =>
            u.role === 'jury' &&
            (u.juryId === jury.id ||
              u.email.trim().toLowerCase() === jury.email.trim().toLowerCase())
              ? { ...u, juryId: jury.id, active: true, hacks: [...jury.hacks] }
              : u
          )
        : prev.users,
  }));
  logAudit(`Jury ${status}`, `${jury.ref} · ${jury.name}`);
  return { ok: true };
}

export interface JuryDashboardStats {
  scopedApps: ApplicationRecord[];
  eligibleApps: ApplicationRecord[];
  scoredApps: ApplicationRecord[];
  pendingApps: ApplicationRecord[];
  draftCount: number;
  recusedCount: number;
}

export function getJuryDashboardStats(user: AdminUser, adm: AdminState): JuryDashboardStats {
  const scopedApps = (adm.apps || []).filter((a) => inScope(a, user));
  const eligibleSet = new Set<string>(EVAL_ST);
  const eligibleApps = scopedApps.filter((a) => eligibleSet.has(a.status));

  const scoredApps: ApplicationRecord[] = [];
  const pendingApps: ApplicationRecord[] = [];
  let draftCount = 0;
  let recusedCount = 0;

  for (const app of eligibleApps) {
    const entry = adm.scores[app.ref]?.[user.id];
    if (entry?.state === 'submitted') {
      scoredApps.push(app);
    } else if (entry?.state === 'recused') {
      recusedCount += 1;
    } else {
      if (entry?.state === 'draft') {
        draftCount += 1;
      }
      pendingApps.push(app);
    }
  }

  return {
    scopedApps,
    eligibleApps,
    scoredApps,
    pendingApps,
    draftCount,
    recusedCount,
  };
}
