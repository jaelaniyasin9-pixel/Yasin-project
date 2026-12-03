import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { BOOTSTRAP_ADMIN_EMAIL, INITIAL_CAMPAIGN_STATE } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AuthUser,
  CampaignSummary,
  DptRecord,
  DusunName,
  InviteRole,
  RealCountTpsEntry,
  RequestedRole,
  SupportStatus,
  TeamMember,
  TpsCode,
  UserRole,
  VoterRecord,
  WitnessRecord,
} from '../types';

export function sanitizeEmailKey(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 128);
}

export function tpsToDocId(tps: TpsCode): string {
  return tps.replace(/\s+/g, '_');
}

export function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
}

export function roleDefaultTitle(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Admin Utama · Tim Pemenangan';
    case 'calon_kades':
      return 'Calon Kepala Desa · Heri Iskandar';
    case 'tim_pemenangan':
      return 'Tim Pemenangan';
    case 'kordus':
      return 'Koordinator Dusun (Kordus)';
    case 'koordinator_tps':
      return 'Koordinator TPS';
    case 'saksi':
      return 'Saksi TPS';
    case 'relawan':
      return 'Relawan Door-to-Door';
    default:
      return 'Menunggu Persetujuan Admin';
  }
}

export function computeSummaryPayload(
  dptCount: number,
  voters: VoterRecord[],
  team: TeamMember[],
) {
  let pasti01 = 0;
  let ragu = 0;
  let lawan = 0;
  let belum = 0;
  let batuNamparPasti = 0;
  let batuNamparSelatanPasti = 0;
  let temayangPasti = 0;

  for (const v of voters) {
    if (v.status === 'Pasti Pilih No. 01') {
      pasti01 += 1;
      if (v.dusun === 'Dusun Batu Nampar') batuNamparPasti += 1;
      else if (v.dusun === 'Dusun Batu Nampar Selatan') batuNamparSelatanPasti += 1;
      else if (v.dusun === 'Dusun Temayang') temayangPasti += 1;
    } else if (v.status === 'Ragu-ragu / Perlu Pendekatan') {
      ragu += 1;
    } else if (v.status === 'Condong ke Lawan') {
      lawan += 1;
    } else {
      belum += 1;
    }
  }

  return {
    dptCount: Math.max(0, Math.floor(dptCount)),
    votersTotal: voters.length,
    pasti01,
    ragu,
    lawan,
    belum,
    activeTeamCount: team.filter((t) => t.active).length,
    batuNamparPasti,
    batuNamparSelatanPasti,
    temayangPasti,
    updatedAt: serverTimestamp(),
  };
}

export async function syncCampaignSummary(
  dptCount: number,
  voters: VoterRecord[],
  team: TeamMember[],
): Promise<void> {
  const path = 'campaign_summary/latest';
  try {
    await setDoc(doc(db, 'campaign_summary', 'latest'), computeSummaryPayload(dptCount, voters, team));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureUserProfile(firebaseUser: User): Promise<AuthUser> {
  const uid = firebaseUser.uid;
  const email = (firebaseUser.email || '').trim().toLowerCase();
  const displayName = (firebaseUser.displayName || email.split('@')[0] || 'Pengguna').trim().slice(0, 100);
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (userSnap.exists()) {
    const data = userSnap.data();
    // Ensure private info is synced
    try {
      const privRef = doc(db, 'users', uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists() && email) {
        await setDoc(privRef, {
          uid,
          email: email.slice(0, 160),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }

    const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && firebaseUser.emailVerified;
    if (isBootstrap && (data.role !== 'admin' || data.status !== 'approved')) {
      try {
        await updateDoc(doc(db, 'users', uid), {
          role: 'admin',
          status: 'approved',
          title: 'Admin Utama · Ketua Tim Pemenangan',
          updatedAt: serverTimestamp(),
        });
        return {
          uid,
          email,
          displayName: String(data.displayName || displayName),
          role: 'admin',
          status: 'approved',
          title: 'Admin Utama · Ketua Tim Pemenangan',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }

    return {
      uid,
      email,
      displayName: String(data.displayName || displayName),
      role: (data.role as UserRole) || 'pending',
      status: data.status || 'pending',
      requestedRole: data.requestedRole,
      title: String(data.title || roleDefaultTitle(data.role)),
    };
  }

  // Create new profile
  const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && firebaseUser.emailVerified;
  let assignedRole: UserRole = isBootstrap ? 'admin' : 'pending';
  let assignedStatus: 'approved' | 'pending' = isBootstrap ? 'approved' : 'pending';
  let assignedTitle = isBootstrap ? 'Admin Utama · Ketua Tim Pemenangan' : 'Menunggu Persetujuan Admin';

  if (!isBootstrap && email && firebaseUser.emailVerified) {
    const inviteId = sanitizeEmailKey(email);
    try {
      const inviteSnap = await getDoc(doc(db, 'user_invites', inviteId));
      if (inviteSnap.exists()) {
        const inv = inviteSnap.data();
        const validInviteRoles: InviteRole[] = [
          'admin',
          'calon_kades',
          'tim_pemenangan',
          'kordus',
          'koordinator_tps',
          'saksi',
          'relawan',
        ];
        if (inv.email === email && validInviteRoles.includes(inv.role as InviteRole)) {
          assignedRole = inv.role as UserRole;
          assignedStatus = 'approved';
          assignedTitle = String(inv.title || roleDefaultTitle(assignedRole)).slice(0, 120);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `user_invites/${inviteId}`);
    }
  }

  const newUserPayload: Record<string, unknown> = {
    uid,
    displayName,
    role: assignedRole,
    status: assignedStatus,
    title: assignedTitle,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (assignedStatus === 'pending') {
    newUserPayload.requestedRole = 'relawan';
  }

  try {
    await setDoc(doc(db, 'users', uid), newUserPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  if (email) {
    try {
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        uid,
        email: email.slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }
  }

  return {
    uid,
    email,
    displayName,
    role: assignedRole,
    status: assignedStatus,
    requestedRole: assignedStatus === 'pending' ? 'relawan' : undefined,
    title: assignedTitle,
  };
}

export async function updateOwnRequestedRoleDoc(
  uid: string,
  displayName: string,
  requestedRole: RequestedRole,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: displayName.trim().slice(0, 100) || 'Pengguna',
      requestedRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleDoc(
  targetUid: string,
  role: UserRole,
  status: 'approved' | 'pending' | 'suspended',
  title?: string,
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role,
      status,
      title: (title || roleDefaultTitle(role)).trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createUserInviteDoc(
  email: string,
  role: InviteRole,
  title: string,
  createdBy: string,
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase().slice(0, 128);
  const inviteId = sanitizeEmailKey(normalizedEmail);
  const path = `user_invites/${inviteId}`;
  try {
    await setDoc(doc(db, 'user_invites', inviteId), {
      email: normalizedEmail,
      role,
      title: (title.trim() || roleDefaultTitle(role)).slice(0, 120),
      createdBy,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function lookupDptByNik(nik: string): Promise<DptRecord | null> {
  const cleanNik = nik.replace(/\D/g, '');
  if (cleanNik.length !== 16) return null;
  const docId = `dpt_${cleanNik}`;
  try {
    const snap = await getDoc(doc(db, 'dpt_records', docId));
    if (!snap.exists()) return null;
    return mapDptDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `dpt_records/${docId}`);
  }
}

export async function checkVoterNikTaken(nik: string): Promise<boolean> {
  const cleanNik = nik.replace(/\D/g, '');
  if (cleanNik.length !== 16) return false;
  const docId = `v_${cleanNik}`;
  try {
    const snap = await getDoc(doc(db, 'voters', docId));
    return snap.exists();
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    // If permission-denied on existing doc created by another team member, it already exists!
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return true;
    }
    handleFirestoreError(error, OperationType.GET, `voters/${docId}`);
  }
}

export async function deleteUserInviteDoc(inviteId: string): Promise<void> {
  const path = `user_invites/${inviteId}`;
  try {
    await deleteDoc(doc(db, 'user_invites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function commitBatchedOps(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>,
  pathLabel: string,
) {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const apply of slice) {
      apply(batch);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, pathLabel);
    }
  }
}

export async function seedInitialCampaignData(
  adminUid: string,
  forceReset = false,
): Promise<boolean> {
  const metaRef = doc(db, 'campaign_meta', 'config');
  try {
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists() && !forceReset) {
      return false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'campaign_meta/config');
  }

  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  if (forceReset) {
    const collectionsToClear = ['dpt_records', 'voters', 'team_members', 'witnesses', 'real_count'];
    for (const colName of collectionsToClear) {
      try {
        const snap = await getDocs(collection(db, colName));
        snap.docs.forEach((d) => {
          ops.push((batch) => batch.delete(d.ref));
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, colName);
      }
    }
  }

  for (const d of INITIAL_CAMPAIGN_STATE.dptList) {
    const docId = `dpt_${d.nik}`;
    ops.push((batch) =>
      batch.set(doc(db, 'dpt_records', docId), {
        nik: d.nik,
        fullName: d.fullName.slice(0, 120),
        gender: d.gender,
        dusun: d.dusun,
        rtRw: d.rtRw.slice(0, 20),
        tps: d.tps,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  }

  for (const v of INITIAL_CAMPAIGN_STATE.voters) {
    const docId = `v_${v.nik}`;
    ops.push((batch) =>
      batch.set(doc(db, 'voters', docId), {
        nik: v.nik,
        fullName: v.fullName.slice(0, 120),
        phone: v.phone.slice(0, 25),
        dusun: v.dusun,
        rtRw: v.rtRw.slice(0, 20),
        tps: v.tps,
        status: v.status,
        recruiterName: v.recruiterName.slice(0, 120),
        recordedDate: v.createdAt.slice(0, 20),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  }

  for (const m of INITIAL_CAMPAIGN_STATE.team) {
    const docId = sanitizeId(m.id, 'tim');
    ops.push((batch) =>
      batch.set(doc(db, 'team_members', docId), {
        name: m.name.slice(0, 120),
        role: m.role,
        area: m.area.slice(0, 160),
        phone: m.phone.slice(0, 25),
        active: Boolean(m.active),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  }

  for (const w of INITIAL_CAMPAIGN_STATE.witnesses) {
    const docId = sanitizeId(w.id, 'w');
    ops.push((batch) =>
      batch.set(doc(db, 'witnesses', docId), {
        tps: w.tps,
        type: w.type,
        name: w.name.slice(0, 120),
        phone: w.phone.slice(0, 25),
        status: w.status,
        notes: w.notes.slice(0, 500),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  }

  for (const r of INITIAL_CAMPAIGN_STATE.realCount) {
    const docId = tpsToDocId(r.tps);
    ops.push((batch) =>
      batch.set(doc(db, 'real_count', docId), {
        tps: r.tps,
        entered: Boolean(r.entered),
        votes01: Math.max(0, Math.min(10000, Math.floor(r.votes01))),
        votes02: Math.max(0, Math.min(10000, Math.floor(r.votes02))),
        votes03: Math.max(0, Math.min(10000, Math.floor(r.votes03))),
        invalidVotes: Math.max(0, Math.min(10000, Math.floor(r.invalidVotes))),
        updatedAtLabel: (r.updatedAt || '').slice(0, 32),
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      }),
    );
  }

  ops.push((batch) =>
    batch.set(
      doc(db, 'campaign_summary', 'latest'),
      computeSummaryPayload(
        INITIAL_CAMPAIGN_STATE.dptList.length,
        INITIAL_CAMPAIGN_STATE.voters,
        INITIAL_CAMPAIGN_STATE.team,
      ),
    ),
  );

  ops.push((batch) =>
    batch.set(metaRef, {
      initialized: true,
      seededBy: adminUid,
      updatedAt: serverTimestamp(),
    }),
  );

  await commitBatchedOps(ops, 'campaign_seed');
  return true;
}

export async function addVoterDoc(voter: VoterRecord, uid: string): Promise<void> {
  const docId = `v_${voter.nik}`;
  const path = `voters/${docId}`;
  try {
    await setDoc(doc(db, 'voters', docId), {
      nik: voter.nik,
      fullName: voter.fullName.trim().slice(0, 120),
      phone: voter.phone.trim().slice(0, 25),
      dusun: voter.dusun,
      rtRw: (voter.rtRw.trim() || '01/01').slice(0, 20),
      tps: voter.tps,
      status: voter.status,
      recruiterName: (voter.recruiterName.trim() || 'Tim Pemenangan').slice(0, 120),
      recordedDate: (voter.createdAt || new Date().toISOString().slice(0, 10)).slice(0, 20),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVoterStatusDoc(
  voterId: string,
  status: SupportStatus,
): Promise<void> {
  const path = `voters/${voterId}`;
  try {
    await updateDoc(doc(db, 'voters', voterId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVoterDoc(voterId: string): Promise<void> {
  const path = `voters/${voterId}`;
  try {
    await deleteDoc(doc(db, 'voters', voterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importDptDocs(
  records: DptRecord[],
  existingDptList: DptRecord[],
  mode: 'merge' | 'replace',
  uid: string,
): Promise<{ added: number; skipped: number }> {
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  if (mode === 'replace') {
    const newNiks = new Set(records.map((r) => r.nik));
    for (const oldDoc of existingDptList) {
      if (!newNiks.has(oldDoc.nik)) {
        ops.push((batch) => batch.delete(doc(db, 'dpt_records', oldDoc.id)));
      }
    }
    for (const rec of records) {
      const docId = `dpt_${rec.nik}`;
      ops.push((batch) =>
        batch.set(doc(db, 'dpt_records', docId), {
          nik: rec.nik,
          fullName: rec.fullName.trim().slice(0, 120),
          gender: rec.gender,
          dusun: rec.dusun,
          rtRw: (rec.rtRw.trim() || '01/01').slice(0, 20),
          tps: rec.tps,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    await commitBatchedOps(ops, 'dpt_records');
    return { added: records.length, skipped: 0 };
  }

  const existingNiks = new Set(existingDptList.map((d) => d.nik));
  let added = 0;
  let skipped = 0;

  for (const rec of records) {
    if (existingNiks.has(rec.nik)) {
      skipped += 1;
      continue;
    }
    existingNiks.add(rec.nik);
    added += 1;
    const docId = `dpt_${rec.nik}`;
    ops.push((batch) =>
      batch.set(doc(db, 'dpt_records', docId), {
        nik: rec.nik,
        fullName: rec.fullName.trim().slice(0, 120),
        gender: rec.gender,
        dusun: rec.dusun,
        rtRw: (rec.rtRw.trim() || '01/01').slice(0, 20),
        tps: rec.tps,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  }

  if (ops.length > 0) {
    await commitBatchedOps(ops, 'dpt_records');
  }
  return { added, skipped };
}

export async function addSingleDptDoc(record: DptRecord, uid: string): Promise<void> {
  const docId = `dpt_${record.nik}`;
  const path = `dpt_records/${docId}`;
  try {
    await setDoc(doc(db, 'dpt_records', docId), {
      nik: record.nik,
      fullName: record.fullName.trim().slice(0, 120),
      gender: record.gender,
      dusun: record.dusun,
      rtRw: (record.rtRw.trim() || '01/01').slice(0, 20),
      tps: record.tps,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDptDoc(recordId: string): Promise<void> {
  const path = `dpt_records/${recordId}`;
  try {
    await deleteDoc(doc(db, 'dpt_records', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addTeamMemberDoc(member: TeamMember, uid: string): Promise<void> {
  const docId = sanitizeId(`tim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'tim');
  const path = `team_members/${docId}`;
  try {
    await setDoc(doc(db, 'team_members', docId), {
      name: member.name.trim().slice(0, 120),
      role: member.role,
      area: member.area.trim().slice(0, 160),
      phone: member.phone.trim().slice(0, 25),
      active: Boolean(member.active),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTeamActiveDoc(id: string, nextActive: boolean): Promise<void> {
  const path = `team_members/${id}`;
  try {
    await updateDoc(doc(db, 'team_members', id), {
      active: nextActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamMemberDoc(id: string): Promise<void> {
  const path = `team_members/${id}`;
  try {
    await deleteDoc(doc(db, 'team_members', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addWitnessDoc(witness: WitnessRecord, uid: string): Promise<void> {
  const docId = sanitizeId(`w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'w');
  const path = `witnesses/${docId}`;
  try {
    await setDoc(doc(db, 'witnesses', docId), {
      tps: witness.tps,
      type: witness.type,
      name: witness.name.trim().slice(0, 120),
      phone: witness.phone.trim().slice(0, 25),
      status: witness.status,
      notes: witness.notes.trim().slice(0, 500),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWitnessDoc(
  id: string,
  updates: Partial<WitnessRecord>,
): Promise<void> {
  const path = `witnesses/${id}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.notes !== undefined) payload.notes = updates.notes.slice(0, 500);
  if (updates.phone !== undefined) payload.phone = updates.phone.slice(0, 25);

  try {
    await updateDoc(doc(db, 'witnesses', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveRealCountDoc(
  entry: RealCountTpsEntry,
  uid: string,
): Promise<void> {
  const docId = tpsToDocId(entry.tps);
  const path = `real_count/${docId}`;
  try {
    await setDoc(doc(db, 'real_count', docId), {
      tps: entry.tps,
      entered: Boolean(entry.entered),
      votes01: Math.max(0, Math.min(10000, Math.floor(entry.votes01))),
      votes02: Math.max(0, Math.min(10000, Math.floor(entry.votes02))),
      votes03: Math.max(0, Math.min(10000, Math.floor(entry.votes03))),
      invalidVotes: Math.max(0, Math.min(10000, Math.floor(entry.invalidVotes))),
      updatedAtLabel: (entry.updatedAt || '').slice(0, 32),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function mapDptDoc(id: string, data: Record<string, unknown>): DptRecord {
  return {
    id,
    nik: String(data.nik || ''),
    fullName: String(data.fullName || ''),
    gender: data.gender === 'P' ? 'P' : 'L',
    dusun: data.dusun as DusunName,
    rtRw: String(data.rtRw || '01/01'),
    tps: data.tps as TpsCode,
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
  };
}

export function mapVoterDoc(id: string, data: Record<string, unknown>): VoterRecord {
  return {
    id,
    nik: String(data.nik || ''),
    fullName: String(data.fullName || ''),
    phone: String(data.phone || ''),
    dusun: data.dusun as DusunName,
    rtRw: String(data.rtRw || '01/01'),
    tps: data.tps as TpsCode,
    status: data.status as SupportStatus,
    recruiterName: String(data.recruiterName || 'Tim Pemenangan'),
    createdAt: String(data.recordedDate || ''),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
  };
}

export function mapTeamDoc(id: string, data: Record<string, unknown>): TeamMember {
  return {
    id,
    name: String(data.name || ''),
    role: data.role as TeamMember['role'],
    area: String(data.area || ''),
    phone: String(data.phone || ''),
    active: Boolean(data.active),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
  };
}

export function mapWitnessDoc(id: string, data: Record<string, unknown>): WitnessRecord {
  return {
    id,
    tps: data.tps as TpsCode,
    type: data.type as WitnessRecord['type'],
    name: String(data.name || ''),
    phone: String(data.phone || ''),
    status: data.status as WitnessRecord['status'],
    notes: String(data.notes || ''),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
  };
}

export function mapRealCountDoc(data: Record<string, unknown>): RealCountTpsEntry {
  return {
    tps: data.tps as TpsCode,
    entered: Boolean(data.entered),
    votes01: Number(data.votes01 || 0),
    votes02: Number(data.votes02 || 0),
    votes03: Number(data.votes03 || 0),
    invalidVotes: Number(data.invalidVotes || 0),
    updatedAt: data.updatedAtLabel ? String(data.updatedAtLabel) : undefined,
    updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
  };
}

export function mapSummaryDoc(data: Record<string, unknown>): CampaignSummary {
  return {
    dptCount: Number(data.dptCount || 0),
    votersTotal: Number(data.votersTotal || 0),
    pasti01: Number(data.pasti01 || 0),
    ragu: Number(data.ragu || 0),
    lawan: Number(data.lawan || 0),
    belum: Number(data.belum || 0),
    activeTeamCount: Number(data.activeTeamCount || 0),
    batuNamparPasti: Number(data.batuNamparPasti || 0),
    batuNamparSelatanPasti: Number(data.batuNamparSelatanPasti || 0),
    temayangPasti: Number(data.temayangPasti || 0),
  };
}
