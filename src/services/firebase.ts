import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  IncidentActionLog,
  IncidentReport,
  NewActionLogInput,
  NewIncidentInput,
  NewPreventionProgramInput,
  PreventionProgram,
  ProgramStatus,
  SchoolSiteContent,
  TppkMember,
  TppkMemberInput,
} from '../types/tppk';
import {
  ADMIN_EMAIL,
  DEFAULT_SCHOOL_CONTENT,
  FIELD_LIMITS,
  isAllowedPhotoSource,
  sanitizeText,
  SCHOOL_CONTENT_LIMITS,
} from '../utils/tppkLogic';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'id';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isBootstrappedAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message = error instanceof Error ? error.message : String(error || '');

  if (
    code === 'auth/unauthorized-domain' ||
    message.includes('auth/unauthorized-domain')
  ) {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'domain aplikasi';
    return `Domain "${host}" belum diizinkan di Firebase Authentication (Settings > Authorized domains).`;
  }
  if (
    code === 'auth/popup-blocked' ||
    message.includes('auth/popup-blocked')
  ) {
    return 'Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    message.includes('auth/popup-closed-by-user')
  ) {
    return 'Jendela login Google ditutup sebelum proses masuk selesai. Silakan coba lagi.';
  }
  if (
    code === 'auth/cancelled-popup-request' ||
    message.includes('auth/cancelled-popup-request')
  ) {
    return 'Permintaan login sebelumnya dibatalkan karena ada klik ganda. Silakan klik Masuk Akun Google satu kali.';
  }
  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    message.includes('auth/operation-not-supported-in-this-environment')
  ) {
    return 'Browser atau tampilan aplikasi ini tidak mendukung login popup Google. Buka aplikasi langsung melalui Chrome atau Safari terbaru.';
  }
  if (
    code === 'auth/web-storage-unsupported' ||
    message.includes('auth/web-storage-unsupported')
  ) {
    return 'Penyimpanan browser atau cookie pihak ketiga diblokir. Aktifkan cookie/penyimpanan situs lalu coba masuk lagi.';
  }
  if (
    code === 'auth/network-request-failed' ||
    message.includes('auth/network-request-failed')
  ) {
    return 'Koneksi jaringan terputus saat menghubungi layanan login Google. Periksa internet Anda lalu coba lagi.';
  }
  if (
    code === 'auth/operation-not-allowed' ||
    message.includes('auth/operation-not-allowed')
  ) {
    return 'Metode login Google belum diaktifkan di Firebase Console (Authentication > Sign-in method).';
  }
  if (
    code === 'auth/user-disabled' ||
    message.includes('auth/user-disabled')
  ) {
    return 'Akun Google ini dinonaktifkan pada proyek Firebase.';
  }
  if (
    code === 'auth/internal-error' ||
    message.includes('auth/internal-error')
  ) {
    return 'Terjadi kendala sementara pada jendela login Google. Pastikan cookie pihak ketiga aktif atau coba buka di browser Chrome/Safari.';
  }

  return message || 'Login Google dibatalkan atau gagal.';
}

export function formatCloudErrorForUi(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      path?: string | null;
    };
    const inner = parsed.error || raw;
    if (inner.includes('Quota exceeded')) {
      return 'Kuota harian database Firebase sedang habis. Data akan kembali normal setelah reset harian.';
    }
    if (inner.includes('the client is offline')) {
      return 'Tidak dapat terhubung ke database sekolah. Periksa koneksi internet Anda lalu muat ulang halaman.';
    }
    if (inner.includes('Missing or insufficient permissions')) {
      const target = parsed.path ? ` (${parsed.path})` : '';
      return `Akun berhasil masuk, namun akses database ditolak${target}. Pastikan Anda masuk menggunakan akun admin yang terverifikasi (${ADMIN_EMAIL}).`;
    }
    if (inner.includes('requires an index')) {
      return 'Akun berhasil masuk, namun query database memerlukan indeks Firestore. Hubungi admin proyek Firebase.';
    }
    return `Gagal memuat data cloud: ${inner}`;
  } catch {
    return formatFirebaseAuthError(error);
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<{
  role: 'admin' | 'tppk' | 'guru' | 'pelapor';
}> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const isAdminEmail = isBootstrappedAdmin(user);

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    let role: 'admin' | 'tppk' | 'guru' | 'pelapor' = isAdminEmail
      ? 'admin'
      : 'pelapor';

    const safeDisplayName = sanitizeText(
      (user.displayName || '').trim() || 'Pengguna Sekolah',
      120
    );
    const safeEmail = sanitizeText(
      (user.email || '').trim() || 'unknown@school.local',
      160
    );

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeDisplayName,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingRole = snap.data().role;
      if (
        existingRole === 'admin' ||
        existingRole === 'tppk' ||
        existingRole === 'guru' ||
        existingRole === 'pelapor'
      ) {
        role = isAdminEmail ? 'admin' : existingRole;
      }
    }

    const privateRef = doc(db, 'users', user.uid, 'private', 'info');
    await setDoc(
      privateRef,
      {
        uid: user.uid,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (role !== 'admin') {
      try {
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (adminDoc.exists()) {
          role = 'admin';
        }
      } catch {
        // Non-admins cannot read /admins; ignore expected permission check
      }
    }

    return { role };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} / ${privatePath}`);
  }
}

export async function fetchTppkWorkspaceData(
  uid: string,
  isAdminUser: boolean
): Promise<{
  incidents: IncidentReport[];
  programs: PreventionProgram[];
  members: TppkMember[];
}> {
  const incidentsPath = 'incidents';
  const programsPath = 'preventionPrograms';
  const membersPath = 'tppkMembers';

  try {
    const incidentsQuery = isAdminUser
      ? query(
          collection(db, incidentsPath),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
      : query(
          collection(db, incidentsPath),
          where('reporterUid', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );

    const programsQuery = isAdminUser
      ? query(collection(db, programsPath), limit(50))
      : query(
          collection(db, programsPath),
          where('isPublic', '==', true),
          limit(50)
        );

    const membersQuery = isAdminUser
      ? query(collection(db, membersPath), limit(50))
      : query(
          collection(db, membersPath),
          where('isPublic', '==', true),
          limit(50)
        );

    const [incSnap, progSnap, memSnap] = await Promise.all([
      getDocs(incidentsQuery),
      getDocs(programsQuery),
      getDocs(membersQuery),
    ]);

    const incidents: IncidentReport[] = await Promise.all(
      incSnap.docs.map(async (d) => {
        const data = d.data();
        let actionLogs: IncidentActionLog[] = [];
        try {
          const logsSnap = await getDocs(
            query(
              collection(db, 'incidents', d.id, 'actionLogs'),
              orderBy('createdAt', 'asc'),
              limit(50)
            )
          );
          actionLogs = logsSnap.docs.map((l) => {
            const ld = l.data();
            return {
              id: l.id,
              incidentId: String(ld.incidentId || d.id),
              authorUid: String(ld.authorUid || ''),
              authorName: String(ld.authorName || ''),
              actionType: ld.actionType,
              notes: String(ld.notes || ''),
              statusAfter: ld.statusAfter,
              createdAtIso: toIsoString(ld.createdAt),
            };
          });
        } catch (logErr) {
          handleFirestoreError(
            logErr,
            OperationType.LIST,
            `incidents/${d.id}/actionLogs`
          );
        }

        return {
          id: d.id,
          ticketCode: String(data.ticketCode || ''),
          trackingPin: String(data.trackingPin || ''),
          reporterUid: String(data.reporterUid || ''),
          reporterRole: data.reporterRole,
          isConfidential: Boolean(data.isConfidential),
          reporterName: String(data.reporterName || ''),
          category: data.category,
          urgency: data.urgency,
          status: data.status,
          title: String(data.title || ''),
          description: String(data.description || ''),
          location: String(data.location || ''),
          incidentDate: String(data.incidentDate || ''),
          victimInfo: String(data.victimInfo || ''),
          allegedPerpetratorInfo: String(data.allegedPerpetratorInfo || ''),
          assignedToName: String(data.assignedToName || ''),
          recoveryPlan: String(data.recoveryPlan || ''),
          createdAtIso: toIsoString(data.createdAt),
          updatedAtIso: toIsoString(data.updatedAt),
          actionLogs,
        };
      })
    );

    const programs: PreventionProgram[] = progSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        category: data.category,
        targetAudience: String(data.targetAudience || ''),
        scheduleDate: String(data.scheduleDate || ''),
        coordinator: String(data.coordinator || ''),
        status: data.status,
        description: String(data.description || ''),
        isPublic: Boolean(data.isPublic),
        createdByUid: String(data.createdByUid || ''),
        createdAtIso: toIsoString(data.createdAt),
        updatedAtIso: toIsoString(data.updatedAt),
      };
    });

    const members: TppkMember[] = memSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fullName: String(data.fullName || ''),
        position: String(data.position || ''),
        element: data.element,
        roleInTeam: data.roleInTeam,
        dutySummary: String(data.dutySummary || ''),
        isActive: Boolean(data.isActive),
        isPublic: Boolean(data.isPublic),
        createdByUid: String(data.createdByUid || ''),
      };
    });

    return { incidents, programs, members };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, incidentsPath);
  }
}

export async function createIncidentInFirestore(
  uid: string,
  input: NewIncidentInput,
  ticketCode: string,
  trackingPin: string
): Promise<IncidentReport> {
  const incidentId = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `incidents/${incidentId}`;
  const nowIso = new Date().toISOString();

  const payload = {
    ticketCode,
    trackingPin,
    reporterUid: uid,
    reporterRole: input.reporterRole,
    isConfidential: input.isConfidential,
    reporterName: input.isConfidential
      ? 'Pelapor Dirahasiakan'
      : sanitizeText(input.reporterName, FIELD_LIMITS.reporterNameMax),
    category: input.category,
    urgency: input.urgency,
    status: 'Diterima' as const,
    title: sanitizeText(input.title, FIELD_LIMITS.titleMax),
    description: sanitizeText(input.description, FIELD_LIMITS.descriptionMax),
    location: sanitizeText(input.location, FIELD_LIMITS.locationMax),
    incidentDate: input.incidentDate.trim(),
    victimInfo: sanitizeText(input.victimInfo, FIELD_LIMITS.victimInfoMax),
    allegedPerpetratorInfo: sanitizeText(
      input.allegedPerpetratorInfo || 'Dalam penelusuran awal',
      FIELD_LIMITS.perpetratorMax
    ),
    assignedToName: 'Menunggu Triase TPPK',
    recoveryPlan: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'incidents', incidentId), payload);
    return {
      id: incidentId,
      ticketCode: payload.ticketCode,
      trackingPin: payload.trackingPin,
      reporterUid: payload.reporterUid,
      reporterRole: payload.reporterRole,
      isConfidential: payload.isConfidential,
      reporterName: payload.reporterName,
      category: input.category as IncidentReport['category'],
      urgency: input.urgency as IncidentReport['urgency'],
      status: 'Diterima',
      title: payload.title,
      description: payload.description,
      location: payload.location,
      incidentDate: payload.incidentDate,
      victimInfo: payload.victimInfo,
      allegedPerpetratorInfo: payload.allegedPerpetratorInfo,
      assignedToName: payload.assignedToName,
      recoveryPlan: payload.recoveryPlan,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      actionLogs: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addActionLogAndUpdateIncidentInFirestore(
  uid: string,
  incident: IncidentReport,
  input: NewActionLogInput
): Promise<{ updatedIncident: IncidentReport }> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `incidents/${incident.id}/actionLogs/${logId}`;
  const nowIso = new Date().toISOString();

  const nextAssignedTo = sanitizeText(
    input.assignedToName || incident.assignedToName || input.authorName,
    FIELD_LIMITS.assignedToMax
  );
  const nextRecoveryPlan = sanitizeText(
    input.recoveryPlan !== undefined ? input.recoveryPlan : incident.recoveryPlan,
    FIELD_LIMITS.recoveryPlanMax
  );

  try {
    const batch = writeBatch(db);
    const incRef = doc(db, 'incidents', incident.id);
    const logRef = doc(db, 'incidents', incident.id, 'actionLogs', logId);

    batch.update(incRef, {
      status: input.statusAfter,
      assignedToName: nextAssignedTo,
      recoveryPlan: nextRecoveryPlan,
      updatedAt: serverTimestamp(),
    });

    batch.set(logRef, {
      incidentId: incident.id,
      authorUid: uid,
      authorName: sanitizeText(input.authorName, FIELD_LIMITS.reporterNameMax),
      actionType: input.actionType,
      notes: sanitizeText(input.notes, FIELD_LIMITS.logNotesMax),
      statusAfter: input.statusAfter,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    const newLog: IncidentActionLog = {
      id: logId,
      incidentId: incident.id,
      authorUid: uid,
      authorName: sanitizeText(input.authorName, FIELD_LIMITS.reporterNameMax),
      actionType: input.actionType,
      notes: sanitizeText(input.notes, FIELD_LIMITS.logNotesMax),
      statusAfter: input.statusAfter,
      createdAtIso: nowIso,
    };

    return {
      updatedIncident: {
        ...incident,
        status: input.statusAfter,
        assignedToName: nextAssignedTo,
        recoveryPlan: nextRecoveryPlan,
        updatedAtIso: nowIso,
        actionLogs: [...incident.actionLogs, newLog],
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createPreventionProgramInFirestore(
  uid: string,
  input: NewPreventionProgramInput
): Promise<PreventionProgram> {
  const progId = `prog_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `preventionPrograms/${progId}`;
  const nowIso = new Date().toISOString();

  const payload = {
    title: sanitizeText(input.title, FIELD_LIMITS.programTitleMax),
    category: input.category,
    targetAudience: sanitizeText(
      input.targetAudience,
      FIELD_LIMITS.programAudienceMax
    ),
    scheduleDate: input.scheduleDate.trim(),
    coordinator: sanitizeText(input.coordinator, FIELD_LIMITS.reporterNameMax),
    status: input.status,
    description: sanitizeText(input.description, FIELD_LIMITS.programDescMax),
    isPublic: true,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'preventionPrograms', progId), payload);
    return {
      id: progId,
      title: payload.title,
      category: input.category as PreventionProgram['category'],
      targetAudience: payload.targetAudience,
      scheduleDate: payload.scheduleDate,
      coordinator: payload.coordinator,
      status: payload.status,
      description: payload.description,
      isPublic: true,
      createdByUid: uid,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePreventionProgramStatusInFirestore(
  programId: string,
  status: ProgramStatus
): Promise<void> {
  const path = `preventionPrograms/${programId}`;
  try {
    await updateDoc(doc(db, 'preventionPrograms', programId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTppkMemberInFirestore(
  uid: string,
  input: TppkMemberInput
): Promise<TppkMember> {
  const memberId = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `tppkMembers/${memberId}`;

  const sanitized = {
    fullName: sanitizeText(input.fullName, FIELD_LIMITS.memberNameMax),
    position: sanitizeText(input.position, FIELD_LIMITS.memberPositionMax),
    element: input.element,
    roleInTeam: input.roleInTeam,
    dutySummary: sanitizeText(input.dutySummary, FIELD_LIMITS.memberDutyMax),
    isActive: Boolean(input.isActive),
    isPublic: true,
  };

  try {
    await setDoc(doc(db, 'tppkMembers', memberId), {
      ...sanitized,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: memberId,
      ...sanitized,
      createdByUid: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTppkMemberInFirestore(
  uid: string,
  memberId: string,
  input: TppkMemberInput
): Promise<TppkMember> {
  const path = `tppkMembers/${memberId}`;
  const memberRef = doc(db, 'tppkMembers', memberId);

  const sanitized = {
    fullName: sanitizeText(input.fullName, FIELD_LIMITS.memberNameMax),
    position: sanitizeText(input.position, FIELD_LIMITS.memberPositionMax),
    element: input.element,
    roleInTeam: input.roleInTeam,
    dutySummary: sanitizeText(input.dutySummary, FIELD_LIMITS.memberDutyMax),
    isActive: Boolean(input.isActive),
    isPublic: true,
  };

  try {
    const snap = await getDoc(memberRef);
    if (snap.exists()) {
      await updateDoc(memberRef, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
      const existingData = snap.data();
      return {
        id: memberId,
        ...sanitized,
        createdByUid: String(existingData.createdByUid || uid),
      };
    }

    await setDoc(memberRef, {
      ...sanitized,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: memberId,
      ...sanitized,
      createdByUid: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTppkMemberInFirestore(
  memberId: string
): Promise<void> {
  const path = `tppkMembers/${memberId}`;
  const memberRef = doc(db, 'tppkMembers', memberId);
  try {
    const snap = await getDoc(memberRef);
    if (snap.exists()) {
      await deleteDoc(memberRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedTppkMembersIfMissingInFirestore(
  uid: string,
  members: TppkMember[]
): Promise<void> {
  const path = 'tppkMembers';
  try {
    const existing = await getDocs(query(collection(db, 'tppkMembers'), limit(1)));
    if (!existing.empty) {
      return;
    }
    const batch = writeBatch(db);
    for (const mem of members.slice(0, 10)) {
      batch.set(doc(db, 'tppkMembers', mem.id), {
        fullName: sanitizeText(mem.fullName, FIELD_LIMITS.memberNameMax),
        position: sanitizeText(mem.position, FIELD_LIMITS.memberPositionMax),
        element: mem.element,
        roleInTeam: mem.roleInTeam,
        dutySummary: sanitizeText(mem.dutySummary, FIELD_LIMITS.memberDutyMax),
        isActive: Boolean(mem.isActive),
        isPublic: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSchoolDataInFirestore(
  uid: string,
  seedIncidents: IncidentReport[],
  seedPrograms: PreventionProgram[],
  seedMembers: TppkMember[]
): Promise<void> {
  const path = 'batchSeed';
  try {
    const batch = writeBatch(db);

    for (const inc of seedIncidents.slice(0, 3)) {
      const incRef = doc(db, 'incidents', inc.id);
      batch.set(incRef, {
        ticketCode: inc.ticketCode,
        trackingPin: inc.trackingPin,
        reporterUid: uid,
        reporterRole: inc.reporterRole,
        isConfidential: inc.isConfidential,
        reporterName: inc.reporterName,
        category: inc.category,
        urgency: inc.urgency,
        status: inc.status,
        title: inc.title,
        description: inc.description,
        location: inc.location,
        incidentDate: inc.incidentDate,
        victimInfo: inc.victimInfo,
        allegedPerpetratorInfo: inc.allegedPerpetratorInfo,
        assignedToName: inc.assignedToName,
        recoveryPlan: inc.recoveryPlan,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const prog of seedPrograms.slice(0, 3)) {
      const progRef = doc(db, 'preventionPrograms', prog.id);
      batch.set(progRef, {
        title: prog.title,
        category: prog.category,
        targetAudience: prog.targetAudience,
        scheduleDate: prog.scheduleDate,
        coordinator: prog.coordinator,
        status: prog.status,
        description: prog.description,
        isPublic: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const mem of seedMembers.slice(0, 4)) {
      const memRef = doc(db, 'tppkMembers', mem.id);
      batch.set(memRef, {
        fullName: mem.fullName,
        position: mem.position,
        element: mem.element,
        roleInTeam: mem.roleInTeam,
        dutySummary: mem.dutySummary,
        isActive: mem.isActive,
        isPublic: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSchoolContentFromFirestore(): Promise<SchoolSiteContent | null> {
  const path = 'schoolContent/main';
  try {
    const snap = await getDoc(doc(db, 'schoolContent', 'main'));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    return {
      heroEyebrow:
        typeof data.heroEyebrow === 'string' && data.heroEyebrow.trim()
          ? data.heroEyebrow
          : DEFAULT_SCHOOL_CONTENT.heroEyebrow,
      heroTitle:
        typeof data.heroTitle === 'string' && data.heroTitle.trim()
          ? data.heroTitle
          : DEFAULT_SCHOOL_CONTENT.heroTitle,
      heroSubtitle:
        typeof data.heroSubtitle === 'string' && data.heroSubtitle.trim()
          ? data.heroSubtitle
          : DEFAULT_SCHOOL_CONTENT.heroSubtitle,
      heroCaption:
        typeof data.heroCaption === 'string' && data.heroCaption.trim()
          ? data.heroCaption
          : DEFAULT_SCHOOL_CONTENT.heroCaption,
      schoolPhotoUrl:
        typeof data.schoolPhotoUrl === 'string' &&
        isAllowedPhotoSource(data.schoolPhotoUrl)
          ? data.schoolPhotoUrl
          : DEFAULT_SCHOOL_CONTENT.schoolPhotoUrl,
      principalName:
        typeof data.principalName === 'string' && data.principalName.trim()
          ? data.principalName
          : DEFAULT_SCHOOL_CONTENT.principalName,
      principalTitle:
        typeof data.principalTitle === 'string' && data.principalTitle.trim()
          ? data.principalTitle
          : DEFAULT_SCHOOL_CONTENT.principalTitle,
      greetingOpening:
        typeof data.greetingOpening === 'string' && data.greetingOpening.trim()
          ? data.greetingOpening
          : DEFAULT_SCHOOL_CONTENT.greetingOpening,
      greetingBody:
        typeof data.greetingBody === 'string' && data.greetingBody.trim()
          ? data.greetingBody
          : DEFAULT_SCHOOL_CONTENT.greetingBody,
      closingQuote:
        typeof data.closingQuote === 'string' && data.closingQuote.trim()
          ? data.closingQuote
          : DEFAULT_SCHOOL_CONTENT.closingQuote,
      principalPhotoUrl:
        typeof data.principalPhotoUrl === 'string' &&
        isAllowedPhotoSource(data.principalPhotoUrl)
          ? data.principalPhotoUrl
          : DEFAULT_SCHOOL_CONTENT.principalPhotoUrl,
      preventionTitle:
        typeof data.preventionTitle === 'string' && data.preventionTitle.trim()
          ? data.preventionTitle
          : DEFAULT_SCHOOL_CONTENT.preventionTitle,
      preventionBody:
        typeof data.preventionBody === 'string' && data.preventionBody.trim()
          ? data.preventionBody
          : DEFAULT_SCHOOL_CONTENT.preventionBody,
      counselingPhotoUrl:
        typeof data.counselingPhotoUrl === 'string' &&
        isAllowedPhotoSource(data.counselingPhotoUrl)
          ? data.counselingPhotoUrl
          : DEFAULT_SCHOOL_CONTENT.counselingPhotoUrl,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSchoolContentToFirestore(
  uid: string,
  content: SchoolSiteContent
): Promise<SchoolSiteContent> {
  const path = 'schoolContent/main';
  const sanitized: SchoolSiteContent = {
    heroEyebrow: sanitizeText(
      content.heroEyebrow,
      SCHOOL_CONTENT_LIMITS.heroEyebrowMax
    ),
    heroTitle: sanitizeText(
      content.heroTitle,
      SCHOOL_CONTENT_LIMITS.heroTitleMax
    ),
    heroSubtitle: sanitizeText(
      content.heroSubtitle,
      SCHOOL_CONTENT_LIMITS.heroSubtitleMax
    ),
    heroCaption: sanitizeText(
      content.heroCaption,
      SCHOOL_CONTENT_LIMITS.heroCaptionMax
    ),
    schoolPhotoUrl: content.schoolPhotoUrl.trim().slice(0, SCHOOL_CONTENT_LIMITS.photoUrlMax),
    principalName: sanitizeText(
      content.principalName,
      SCHOOL_CONTENT_LIMITS.principalNameMax
    ),
    principalTitle: sanitizeText(
      content.principalTitle,
      SCHOOL_CONTENT_LIMITS.principalTitleMax
    ),
    greetingOpening: sanitizeText(
      content.greetingOpening,
      SCHOOL_CONTENT_LIMITS.greetingOpeningMax
    ),
    greetingBody: sanitizeText(
      content.greetingBody,
      SCHOOL_CONTENT_LIMITS.greetingBodyMax
    ),
    closingQuote: sanitizeText(
      content.closingQuote,
      SCHOOL_CONTENT_LIMITS.closingQuoteMax
    ),
    principalPhotoUrl: content.principalPhotoUrl.trim().slice(0, SCHOOL_CONTENT_LIMITS.photoUrlMax),
    preventionTitle: sanitizeText(
      content.preventionTitle,
      SCHOOL_CONTENT_LIMITS.preventionTitleMax
    ),
    preventionBody: sanitizeText(
      content.preventionBody,
      SCHOOL_CONTENT_LIMITS.preventionBodyMax
    ),
    counselingPhotoUrl: content.counselingPhotoUrl.trim().slice(0, SCHOOL_CONTENT_LIMITS.photoUrlMax),
  };

  try {
    await setDoc(doc(db, 'schoolContent', 'main'), {
      ...sanitized,
      isPublic: true,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

