import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ClipboardList,
  Database,
  FilePlus2,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { AdminContentView } from './components/AdminContentView';
import { CaseManagementView } from './components/CaseManagementView';
import { DashboardView } from './components/DashboardView';
import { HomeView } from './components/HomeView';
import { PreventionAndTeamView } from './components/PreventionAndTeamView';
import { ReportFormView } from './components/ReportFormView';
import { TrackTicketView } from './components/TrackTicketView';
import {
  SEED_INCIDENTS,
  SEED_PROGRAMS,
  SEED_TPPK_MEMBERS,
} from './data/seedData';
import {
  addActionLogAndUpdateIncidentInFirestore,
  auth,
  createIncidentInFirestore,
  createPreventionProgramInFirestore,
  createTppkMemberInFirestore,
  deleteTppkMemberInFirestore,
  ensureUserProfile,
  fetchSchoolContentFromFirestore,
  fetchTppkWorkspaceData,
  formatCloudErrorForUi,
  formatFirebaseAuthError,
  isBootstrappedAdmin,
  saveSchoolContentToFirestore,
  seedSchoolDataInFirestore,
  seedTppkMembersIfMissingInFirestore,
  signInWithGoogle,
  signOutUser,
  updatePreventionProgramStatusInFirestore,
  updateTppkMemberInFirestore,
} from './services/firebase';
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
} from './types/tppk';
import {
  DEFAULT_SCHOOL_CONTENT,
  FIELD_LIMITS,
  generateTicketCode,
  generateTrackingPin,
  isAllowedPhotoSource,
  sanitizeText,
  SCHOOL_NAME,
} from './utils/tppkLogic';

type NavTab =
  | 'beranda'
  | 'ringkasan'
  | 'lapor'
  | 'lacak'
  | 'kasus'
  | 'pencegahan'
  | 'konten';

const LOCAL_STORAGE_KEY = 'tppk_bentenna_workspace_v1';
const PRINCIPAL_STORAGE_KEY = 'tppk_bentenna_principal_msg_v1';
const SITE_CONTENT_STORAGE_KEY = 'tppk_bentenna_site_content_v1';

function loadLocalSiteContent(): SchoolSiteContent {
  try {
    const raw = window.localStorage.getItem(SITE_CONTENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SchoolSiteContent>;
      return {
        heroEyebrow: parsed.heroEyebrow || DEFAULT_SCHOOL_CONTENT.heroEyebrow,
        heroTitle: parsed.heroTitle || DEFAULT_SCHOOL_CONTENT.heroTitle,
        heroSubtitle: parsed.heroSubtitle || DEFAULT_SCHOOL_CONTENT.heroSubtitle,
        heroCaption: parsed.heroCaption || DEFAULT_SCHOOL_CONTENT.heroCaption,
        schoolPhotoUrl:
          parsed.schoolPhotoUrl && isAllowedPhotoSource(parsed.schoolPhotoUrl)
            ? parsed.schoolPhotoUrl
            : DEFAULT_SCHOOL_CONTENT.schoolPhotoUrl,
        principalName:
          parsed.principalName || DEFAULT_SCHOOL_CONTENT.principalName,
        principalTitle:
          parsed.principalTitle || DEFAULT_SCHOOL_CONTENT.principalTitle,
        greetingOpening:
          parsed.greetingOpening || DEFAULT_SCHOOL_CONTENT.greetingOpening,
        greetingBody:
          parsed.greetingBody || DEFAULT_SCHOOL_CONTENT.greetingBody,
        closingQuote:
          parsed.closingQuote || DEFAULT_SCHOOL_CONTENT.closingQuote,
        principalPhotoUrl:
          parsed.principalPhotoUrl &&
          isAllowedPhotoSource(parsed.principalPhotoUrl)
            ? parsed.principalPhotoUrl
            : DEFAULT_SCHOOL_CONTENT.principalPhotoUrl,
        preventionTitle:
          parsed.preventionTitle || DEFAULT_SCHOOL_CONTENT.preventionTitle,
        preventionBody:
          parsed.preventionBody || DEFAULT_SCHOOL_CONTENT.preventionBody,
        counselingPhotoUrl:
          parsed.counselingPhotoUrl &&
          isAllowedPhotoSource(parsed.counselingPhotoUrl)
            ? parsed.counselingPhotoUrl
            : DEFAULT_SCHOOL_CONTENT.counselingPhotoUrl,
      };
    }

    const legacyRaw = window.localStorage.getItem(PRINCIPAL_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        principalName?: string;
        principalTitle?: string;
        greetingOpening?: string;
        paragraphs?: string[];
        closingQuote?: string;
      };
      return {
        ...DEFAULT_SCHOOL_CONTENT,
        principalName:
          legacy.principalName || DEFAULT_SCHOOL_CONTENT.principalName,
        principalTitle:
          legacy.principalTitle || DEFAULT_SCHOOL_CONTENT.principalTitle,
        greetingOpening:
          legacy.greetingOpening || DEFAULT_SCHOOL_CONTENT.greetingOpening,
        greetingBody:
          Array.isArray(legacy.paragraphs) && legacy.paragraphs.length > 0
            ? legacy.paragraphs.join('\n\n')
            : DEFAULT_SCHOOL_CONTENT.greetingBody,
        closingQuote:
          legacy.closingQuote || DEFAULT_SCHOOL_CONTENT.closingQuote,
      };
    }
  } catch {
    // Use default content
  }
  return DEFAULT_SCHOOL_CONTENT;
}

function saveLocalSiteContent(content: SchoolSiteContent) {
  try {
    window.localStorage.setItem(
      SITE_CONTENT_STORAGE_KEY,
      JSON.stringify(content)
    );
  } catch {
    // Ignore storage quota errors
  }
}

interface LocalWorkspaceState {
  incidents: IncidentReport[];
  programs: PreventionProgram[];
  members: TppkMember[];
}

function loadLocalWorkspace(): LocalWorkspaceState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalWorkspaceState>;
      if (
        Array.isArray(parsed.incidents) &&
        Array.isArray(parsed.programs) &&
        Array.isArray(parsed.members)
      ) {
        return {
          incidents: parsed.incidents,
          programs: parsed.programs,
          members: parsed.members,
        };
      }
    }
  } catch {
    // Fallback to initial school seed data
  }
  return {
    incidents: SEED_INCIDENTS,
    programs: SEED_PROGRAMS,
    members: SEED_TPPK_MEMBERS,
  };
}

function saveLocalWorkspace(state: LocalWorkspaceState) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  breadcrumb: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}> = [
  {
    id: 'beranda',
    label: 'Beranda',
    breadcrumb: 'Beranda & Sambutan Kepala Sekolah',
    icon: Home,
  },
  {
    id: 'ringkasan',
    label: 'Ringkasan',
    breadcrumb: 'Ringkasan TPPK',
    icon: LayoutDashboard,
  },
  {
    id: 'lapor',
    label: 'Buat Laporan',
    breadcrumb: 'Buat Laporan Kekerasan',
    icon: FilePlus2,
  },
  {
    id: 'lacak',
    label: 'Lacak Tiket',
    breadcrumb: 'Pelacakan Tiket Laporan',
    icon: Search,
  },
  {
    id: 'kasus',
    label: 'Manajemen Kasus',
    breadcrumb: 'Manajemen & Penanggulangan Kasus',
    icon: ClipboardList,
  },
  {
    id: 'pencegahan',
    label: 'Pencegahan & TPPK',
    breadcrumb: 'Program Pencegahan & Tim TPPK',
    icon: Users,
  },
  {
    id: 'konten',
    label: 'Kelola Narasi & Foto',
    breadcrumb: 'Kelola Narasi & Foto Sekolah',
    icon: ImageIcon,
    adminOnly: true,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('beranda');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [siteContent, setSiteContent] = useState<SchoolSiteContent>(() =>
    loadLocalSiteContent()
  );
  const [previewRole, setPreviewRole] = useState<'admin' | 'visitor'>('admin');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<'admin' | 'tppk' | 'guru' | 'pelapor'>('pelapor');
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const [incidents, setIncidents] = useState<IncidentReport[]>(() => loadLocalWorkspace().incidents);
  const [programs, setPrograms] = useState<PreventionProgram[]>(() => loadLocalWorkspace().programs);
  const [members, setMembers] = useState<TppkMember[]>(() => loadLocalWorkspace().members);

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [trackPrefill, setTrackPrefill] = useState<{
    code: string;
    pin: string;
  }>({ code: '', pin: '' });
  const [seedingCloud, setSeedingCloud] = useState(false);

  const pendingLoginRedirectRef = useRef(false);
  const lastHandledUidRef = useRef<string | null>(null);
  const inFlightSyncUidRef = useRef<string | null>(null);

  const isAdminUser = userRole === 'admin' || isBootstrappedAdmin(user);
  const canManageContent = user ? isAdminUser : previewRole === 'admin';

  useEffect(() => {
    if (activeTab === 'konten' && !canManageContent) {
      setActiveTab('beranda');
    }
  }, [activeTab, canManageContent]);

  const loadCloudData = useCallback(async (currentUser: User, adminFlag: boolean) => {
    setIsLoadingData(true);
    try {
      const [data, cloudContent] = await Promise.all([
        fetchTppkWorkspaceData(currentUser.uid, adminFlag),
        fetchSchoolContentFromFirestore().catch(() => null),
      ]);
      setIncidents(data.incidents);
      setPrograms(data.programs.length > 0 ? data.programs : SEED_PROGRAMS);
      setMembers(data.members.length > 0 ? data.members : SEED_TPPK_MEMBERS);
      if (cloudContent) {
        setSiteContent(cloudContent);
      }
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const syncSignedInUser = useCallback(
    async (nextUser: User) => {
      if (inFlightSyncUidRef.current === nextUser.uid) {
        return;
      }
      if (
        lastHandledUidRef.current === nextUser.uid &&
        !pendingLoginRedirectRef.current
      ) {
        return;
      }
      inFlightSyncUidRef.current = nextUser.uid;
      lastHandledUidRef.current = nextUser.uid;
      setAuthError('');
      try {
        const profile = await ensureUserProfile(nextUser);
        setUserRole(profile.role);
        const adminFlag =
          profile.role === 'admin' || isBootstrappedAdmin(nextUser);
        await loadCloudData(nextUser, adminFlag);
        if (pendingLoginRedirectRef.current) {
          pendingLoginRedirectRef.current = false;
          setActiveTab('ringkasan');
          setMobileNavOpen(false);
        }
      } catch (err) {
        lastHandledUidRef.current = null;
        pendingLoginRedirectRef.current = false;
        setAuthError(formatCloudErrorForUi(err));
        setIsLoadingData(false);
      } finally {
        if (inFlightSyncUidRef.current === nextUser.uid) {
          inFlightSyncUidRef.current = null;
        }
      }
    },
    [loadCloudData]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        await syncSignedInUser(nextUser);
      } else {
        lastHandledUidRef.current = null;
        const local = loadLocalWorkspace();
        setIncidents(local.incidents);
        setPrograms(local.programs);
        setMembers(local.members);
        setSiteContent(loadLocalSiteContent());
        setUserRole('pelapor');
        setIsLoadingData(false);
      }
    });

    return unsubscribe;
  }, [syncSignedInUser]);

  // Keep local preview workspace synchronized when unauthenticated
  useEffect(() => {
    if (authReady && !user) {
      saveLocalWorkspace({ incidents, programs, members });
    }
  }, [authReady, user, incidents, programs, members]);

  useEffect(() => {
    if (authReady && !user) {
      saveLocalSiteContent(siteContent);
    }
  }, [authReady, user, siteContent]);

  const handleGoogleLogin = async () => {
    if (isSigningIn) return;
    setAuthError('');
    setIsSigningIn(true);
    pendingLoginRedirectRef.current = true;
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      setAuthReady(true);
      await syncSignedInUser(signedInUser);
    } catch (err) {
      pendingLoginRedirectRef.current = false;
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    setAuthError('');
    pendingLoginRedirectRef.current = false;
    lastHandledUidRef.current = null;
    await signOutUser();
  };

  const handleSeedCloudData = async () => {
    if (!user || !isAdminUser) return;
    setSeedingCloud(true);
    try {
      await seedSchoolDataInFirestore(
        user.uid,
        SEED_INCIDENTS,
        SEED_PROGRAMS,
        SEED_TPPK_MEMBERS
      );
      await loadCloudData(user, true);
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleCreateReport = async (
    input: NewIncidentInput
  ): Promise<IncidentReport> => {
    const ticketCode = generateTicketCode(incidents.map((i) => i.ticketCode));
    const trackingPin = generateTrackingPin();

    if (user) {
      const created = await createIncidentInFirestore(
        user.uid,
        input,
        ticketCode,
        trackingPin
      );
      setIncidents((prev) => [created, ...prev]);
      return created;
    }

    const nowIso = new Date().toISOString();
    const createdLocal: IncidentReport = {
      id: `inc_local_${Date.now()}`,
      ticketCode,
      trackingPin,
      reporterUid: 'local-demo-user',
      reporterRole: input.reporterRole,
      isConfidential: input.isConfidential,
      reporterName: input.isConfidential
        ? 'Pelapor Dirahasiakan'
        : sanitizeText(input.reporterName, FIELD_LIMITS.reporterNameMax),
      category: input.category as IncidentReport['category'],
      urgency: input.urgency as IncidentReport['urgency'],
      status: 'Diterima',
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
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      actionLogs: [],
    };

    setIncidents((prev) => [createdLocal, ...prev]);
    return createdLocal;
  };

  const handleAddActionLog = async (
    incidentId: string,
    input: NewActionLogInput
  ): Promise<void> => {
    const target = incidents.find((item) => item.id === incidentId);
    if (!target) return;

    if (user && isAdminUser) {
      const { updatedIncident } = await addActionLogAndUpdateIncidentInFirestore(
        user.uid,
        target,
        input
      );
      setIncidents((prev) =>
        prev.map((item) => (item.id === incidentId ? updatedIncident : item))
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const newLog: IncidentActionLog = {
      id: `log_local_${Date.now()}`,
      incidentId,
      authorUid: user?.uid || 'local-tppk',
      authorName: sanitizeText(input.authorName, FIELD_LIMITS.reporterNameMax),
      actionType: input.actionType,
      notes: sanitizeText(input.notes, FIELD_LIMITS.logNotesMax),
      statusAfter: input.statusAfter,
      createdAtIso: nowIso,
    };

    setIncidents((prev) =>
      prev.map((item) =>
        item.id === incidentId
          ? {
              ...item,
              status: input.statusAfter,
              assignedToName: sanitizeText(
                input.assignedToName || item.assignedToName || input.authorName,
                FIELD_LIMITS.assignedToMax
              ),
              recoveryPlan: sanitizeText(
                input.recoveryPlan !== undefined
                  ? input.recoveryPlan
                  : item.recoveryPlan,
                FIELD_LIMITS.recoveryPlanMax
              ),
              updatedAtIso: nowIso,
              actionLogs: [...item.actionLogs, newLog],
            }
          : item
      )
    );
  };

  const handleCreateProgram = async (
    input: NewPreventionProgramInput
  ): Promise<void> => {
    if (user && isAdminUser) {
      const created = await createPreventionProgramInFirestore(user.uid, input);
      setPrograms((prev) => [created, ...prev]);
      return;
    }

    const nowIso = new Date().toISOString();
    const createdLocal: PreventionProgram = {
      id: `prog_local_${Date.now()}`,
      title: sanitizeText(input.title, FIELD_LIMITS.programTitleMax),
      category: input.category as PreventionProgram['category'],
      targetAudience: sanitizeText(
        input.targetAudience,
        FIELD_LIMITS.programAudienceMax
      ),
      scheduleDate: input.scheduleDate.trim(),
      coordinator: sanitizeText(input.coordinator, FIELD_LIMITS.reporterNameMax),
      status: input.status,
      description: sanitizeText(input.description, FIELD_LIMITS.programDescMax),
      isPublic: true,
      createdByUid: user?.uid || 'local-tppk',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
    setPrograms((prev) => [createdLocal, ...prev]);
  };

  const handleUpdateProgramStatus = async (
    programId: string,
    status: ProgramStatus
  ): Promise<void> => {
    if (user && isAdminUser) {
      await updatePreventionProgramStatusInFirestore(programId, status);
    }
    setPrograms((prev) =>
      prev.map((p) =>
        p.id === programId
          ? { ...p, status, updatedAtIso: new Date().toISOString() }
          : p
      )
    );
  };

  const handleSaveSiteContent = async (
    nextContent: SchoolSiteContent
  ): Promise<void> => {
    if (!canManageContent) {
      throw new Error('Hanya Admin sekolah yang dapat mengubah narasi dan foto.');
    }
    if (user && isAdminUser) {
      const saved = await saveSchoolContentToFirestore(user.uid, nextContent);
      setSiteContent(saved);
      return;
    }
    setSiteContent(nextContent);
    saveLocalSiteContent(nextContent);
  };

  const handleCreateMember = async (input: TppkMemberInput): Promise<void> => {
    if (!canManageContent) {
      throw new Error('Hanya Admin sekolah yang dapat menambah anggota TPPK.');
    }
    if (user && isAdminUser) {
      await seedTppkMembersIfMissingInFirestore(user.uid, members);
      const created = await createTppkMemberInFirestore(user.uid, input);
      setMembers((prev) => [...prev, created]);
      return;
    }
    const createdLocal: TppkMember = {
      id: `mem_local_${Date.now()}`,
      fullName: sanitizeText(input.fullName, FIELD_LIMITS.memberNameMax),
      position: sanitizeText(input.position, FIELD_LIMITS.memberPositionMax),
      element: input.element,
      roleInTeam: input.roleInTeam,
      dutySummary: sanitizeText(input.dutySummary, FIELD_LIMITS.memberDutyMax),
      isActive: Boolean(input.isActive),
      isPublic: true,
      createdByUid: user?.uid || 'local-tppk',
    };
    setMembers((prev) => [...prev, createdLocal]);
  };

  const handleUpdateMember = async (
    memberId: string,
    input: TppkMemberInput
  ): Promise<void> => {
    if (!canManageContent) {
      throw new Error('Hanya Admin sekolah yang dapat mengubah data anggota TPPK.');
    }
    if (user && isAdminUser) {
      await seedTppkMembersIfMissingInFirestore(user.uid, members);
      const updated = await updateTppkMemberInFirestore(
        user.uid,
        memberId,
        input
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );
      return;
    }
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              fullName: sanitizeText(input.fullName, FIELD_LIMITS.memberNameMax),
              position: sanitizeText(
                input.position,
                FIELD_LIMITS.memberPositionMax
              ),
              element: input.element,
              roleInTeam: input.roleInTeam,
              dutySummary: sanitizeText(
                input.dutySummary,
                FIELD_LIMITS.memberDutyMax
              ),
              isActive: Boolean(input.isActive),
            }
          : m
      )
    );
  };

  const handleDeleteMember = async (memberId: string): Promise<void> => {
    if (!canManageContent) {
      throw new Error('Hanya Admin sekolah yang dapat menghapus data anggota TPPK.');
    }
    if (user && isAdminUser) {
      await seedTppkMembersIfMissingInFirestore(user.uid, members);
      await deleteTppkMemberInFirestore(memberId);
    }
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const navigateTo = (tab: NavTab) => {
    if (tab === 'konten' && !canManageContent) {
      return;
    }
    setActiveTab(tab);
    if (tab !== 'kasus') {
      setSelectedIncidentId(null);
    }
    setMobileNavOpen(false);
  };

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || canManageContent
  );

  const currentNav =
    visibleNavItems.find((item) => item.id === activeTab) ?? visibleNavItems[0];

  const defaultAuthorName =
    user?.displayName || 'Ibu Hj. Nurhayati, S.Pd (Ketua TPPK)';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800">
        <div className="p-6 border-b border-slate-800 space-y-1">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-teal-400 shrink-0" />
            <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
              SIGAP TPPK
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-snug">
            {SCHOOL_NAME}
          </p>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 p-4 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          {user ? (
            <div className="space-y-2.5">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-white truncate">
                  {user.displayName || user.email}
                </p>
                <p className="text-xs text-teal-300">
                  {isAdminUser ? 'Admin / Ketua TPPK · Cloud' : 'Pelapor Terverifikasi · Cloud'}
                </p>
              </div>
              {isAdminUser && incidents.length === 0 && (
                <button
                  type="button"
                  onClick={handleSeedCloudData}
                  disabled={seedingCloud}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-teal-100 bg-teal-800/70 rounded-lg hover:bg-teal-800 transition-colors"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{seedingCloud ? 'Memuat...' : 'Muat Data Contoh Sekolah'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg hover:bg-slate-700 hover:text-white transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Akun</span>
              </button>
              {authError && (
                <p className="text-xs text-red-300 break-words" role="alert">
                  {authError}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="space-y-1.5">
                <p className="text-xs text-slate-400">
                  Peran Pratinjau Sekolah
                </p>
                <div
                  role="group"
                  aria-label="Pilih peran pratinjau"
                  className="grid grid-cols-2 gap-1 p-1 bg-slate-800 rounded-lg"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewRole('admin')}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      previewRole === 'admin'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Admin TPPK
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewRole('visitor')}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      previewRole === 'visitor'
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Pengunjung
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isSigningIn}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 disabled:opacity-60 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isSigningIn ? 'Memproses masuk...' : 'Masuk Akun Google'}</span>
              </button>
              {authError && (
                <p className="text-xs text-red-300 break-words" role="alert">
                  {authError}
                </p>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-slate-950/60"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-slate-900 text-slate-100 flex flex-col h-full">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-teal-400" />
                <span className="text-sm font-bold text-white">SIGAP TPPK</span>
              </div>
              <button
                type="button"
                aria-label="Tutup panel menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label="Navigasi seluler" className="flex-1 p-4 space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg ${
                      isActive
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-2.5">
              {!user && (
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPreviewRole('admin')}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md ${
                      previewRole === 'admin'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300'
                    }`}
                  >
                    Admin TPPK
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewRole('visitor')}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md ${
                      previewRole === 'visitor'
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300'
                    }`}
                  >
                    Pengunjung
                  </button>
                </div>
              )}
              {user ? (
                <div className="space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-white truncate">
                      {user.displayName || user.email}
                    </p>
                    <p className="text-xs text-teal-300">
                      {isAdminUser
                        ? 'Admin / Ketua TPPK · Cloud'
                        : 'Pelapor Terverifikasi · Cloud'}
                    </p>
                  </div>
                  {isAdminUser && incidents.length === 0 && (
                    <button
                      type="button"
                      onClick={handleSeedCloudData}
                      disabled={seedingCloud}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-teal-100 bg-teal-800/70 rounded-lg"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>
                        {seedingCloud ? 'Memuat...' : 'Muat Data Contoh Sekolah'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar Akun</span>
                  </button>
                  {authError && (
                    <p className="text-xs text-red-300 break-words" role="alert">
                      {authError}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isSigningIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 bg-white rounded-lg disabled:opacity-60"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>
                      {isSigningIn ? 'Memproses masuk...' : 'Masuk Akun Google'}
                    </span>
                  </button>
                  {authError && (
                    <p className="text-xs text-red-300 break-words" role="alert">
                      {authError}
                    </p>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="font-semibold text-slate-900 truncate">
                {SCHOOL_NAME}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 hidden sm:inline truncate">
                {currentNav.breadcrumb}
              </span>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab === 'lapor' ? (
              <button
                type="button"
                onClick={() => navigateTo('lacak')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Lacak Tiket</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('lapor')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Buat Laporan</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {authError && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-3 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl"
            >
              <span className="leading-relaxed break-words">{authError}</span>
              <button
                type="button"
                aria-label="Tutup pesan kendala login"
                onClick={() => setAuthError('')}
                className="p-1 text-red-600 hover:text-red-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'beranda' && (
            <HomeView
              incidents={incidents}
              programs={programs}
              members={members}
              siteContent={siteContent}
              canEditContent={canManageContent}
              onOpenAdminContentEditor={() => navigateTo('konten')}
              onNavigateReport={() => navigateTo('lapor')}
              onNavigateTrack={() => navigateTo('lacak')}
              onNavigateDashboard={() => navigateTo('ringkasan')}
              onNavigatePrevention={() => navigateTo('pencegahan')}
            />
          )}

          {activeTab === 'ringkasan' && (
            <DashboardView
              incidents={incidents}
              programs={programs}
              siteContent={siteContent}
              isLoading={isLoadingData}
              onNavigateReport={() => navigateTo('lapor')}
              onNavigateTrack={() => navigateTo('lacak')}
              onNavigateCases={() => navigateTo('kasus')}
              onOpenIncident={(id) => {
                setSelectedIncidentId(id);
                setActiveTab('kasus');
              }}
            />
          )}

          {activeTab === 'lapor' && (
            <ReportFormView
              onSubmitReport={handleCreateReport}
              onTrackTicket={(code, pin) => {
                setTrackPrefill({ code, pin });
                setActiveTab('lacak');
              }}
            />
          )}

          {activeTab === 'lacak' && (
            <TrackTicketView
              incidents={incidents}
              initialTicketCode={trackPrefill.code}
              initialPin={trackPrefill.pin}
            />
          )}

          {activeTab === 'kasus' && (
            <CaseManagementView
              incidents={incidents}
              selectedIncidentId={selectedIncidentId}
              onSelectIncident={setSelectedIncidentId}
              onAddActionLog={handleAddActionLog}
              defaultAuthorName={defaultAuthorName}
            />
          )}

          {activeTab === 'pencegahan' && (
            <PreventionAndTeamView
              programs={programs}
              members={members}
              siteContent={siteContent}
              canManageTppk={canManageContent}
              onCreateProgram={handleCreateProgram}
              onUpdateProgramStatus={handleUpdateProgramStatus}
              onCreateMember={handleCreateMember}
              onUpdateMember={handleUpdateMember}
              onDeleteMember={handleDeleteMember}
            />
          )}

          {activeTab === 'konten' && canManageContent && (
            <AdminContentView
              siteContent={siteContent}
              isCloudSynced={Boolean(user && isAdminUser)}
              onSaveContent={handleSaveSiteContent}
              onPreviewBeranda={() => navigateTo('beranda')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
