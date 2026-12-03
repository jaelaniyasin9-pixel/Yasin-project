import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import {
  BarChart3,
  Database,
  Home,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CANDIDATE_NAME,
  CANDIDATE_NUMBER,
  ROLE_ALLOWED_MENUS,
  TPS_LIST,
  VILLAGE_NAME,
  isFullAccessRole,
} from './data/seedData';
import {
  adminGoogleProvider,
  auth,
  db,
  googleProvider,
  googleSwitchAccountProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  addSingleDptDoc,
  addTeamMemberDoc,
  addVoterDoc,
  addWitnessDoc,
  checkVoterNikTaken,
  createUserInviteDoc,
  deleteDptDoc,
  deleteTeamMemberDoc,
  deleteUserInviteDoc,
  deleteVoterDoc,
  ensureUserProfile,
  importDptDocs,
  lookupDptByNik,
  mapDptDoc,
  mapRealCountDoc,
  mapSummaryDoc,
  mapTeamDoc,
  mapVoterDoc,
  mapWitnessDoc,
  saveRealCountDoc,
  seedInitialCampaignData,
  syncCampaignSummary,
  toggleTeamActiveDoc,
  updateOwnRequestedRoleDoc,
  updateUserRoleDoc,
  updateVoterStatusDoc,
  updateWitnessDoc,
} from './services/firestoreCampaign';
import {
  AuthUser,
  CampaignState,
  CampaignSummary,
  DptRecord,
  InviteRole,
  MenuId,
  RealCountTpsEntry,
  SupportStatus,
  TeamMember,
  UserDirectoryItem,
  UserInviteRecord,
  UserRole,
  UserStatus,
  VoterRecord,
  WitnessRecord,
} from './types';
import ConfirmModal from './components/ConfirmModal';
import DashboardView from './components/DashboardView';
import DptImportView from './components/DptImportView';
import DusunMapView from './components/DusunMapView';
import LoginView from './components/LoginView';
import PortalView, { PublicPage } from './components/PortalView';
import RealCountView from './components/RealCountView';
import TeamView from './components/TeamView';
import TpsMapView from './components/TpsMapView';
import UsersView from './components/UsersView';
import VotersView from './components/VotersView';
import WitnessView from './components/WitnessView';

type AppPage = PublicPage | 'dashboard';

interface NavItem {
  id: MenuId;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Ringkasan Eksekutif', icon: LayoutDashboard },
  { id: 'dpt', label: 'Basis Data DPT', icon: Database },
  { id: 'pemilih', label: 'Input Data Pemilih', icon: UserPlus },
  { id: 'dusun', label: 'Sebaran per Dusun', icon: MapIcon },
  { id: 'tps', label: 'Sebaran per TPS', icon: MapPin },
  { id: 'tim', label: 'Tim Pemenangan', icon: Users },
  { id: 'saksi', label: 'Saksi TPS', icon: ShieldCheck },
  { id: 'realcount', label: 'Real Count', icon: BarChart3 },
  { id: 'pengguna', label: 'Manajemen Pengguna', icon: UserCog },
];

const EMPTY_CAMPAIGN_STATE: CampaignState = {
  dptList: [],
  voters: [],
  team: [],
  witnesses: [],
  realCount: TPS_LIST.map((t) => ({
    tps: t.code,
    entered: false,
    votes01: 0,
    votes02: 0,
    votes03: 0,
    invalidVotes: 0,
  })),
};

function getPageFromHash(): AppPage {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'login') return 'login';
  if (hash === 'logout') return 'logout';
  if (hash === 'dashboard') return 'dashboard';
  return 'awal';
}

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [currentPage, setCurrentPage] = useState<AppPage>(() => getPageFromHash());
  const [loginRedirectNotice, setLoginRedirectNotice] = useState<string>('');
  const [campaignState, setCampaignState] = useState<CampaignState>(EMPTY_CAMPAIGN_STATE);
  const [campaignSummary, setCampaignSummary] = useState<CampaignSummary | null>(null);
  const [directoryUsers, setDirectoryUsers] = useState<UserDirectoryItem[]>([]);
  const [userInvites, setUserInvites] = useState<UserInviteRecord[]>([]);
  const [dataSyncing, setDataSyncing] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeMenu, setActiveMenu] = useState<MenuId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  // Sync dark mode class on <html> without browser storage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }

      if (!firebaseUser) {
        setAuthUser(null);
        setCampaignState(EMPTY_CAMPAIGN_STATE);
        setCampaignSummary(null);
        setDirectoryUsers([]);
        setUserInvites([]);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfile(firebaseUser);
        setAuthUser(profile);
        setAuthReady(true);

        if (profile.role === 'admin' && profile.status === 'approved') {
          void seedInitialCampaignData(profile.uid, false);
        }

        // Subscribe to own user profile so pending->approved role upgrades happen live
        unsubUserDoc = onSnapshot(
          doc(db, 'users', firebaseUser.uid),
          (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setAuthUser((prev) => ({
                uid: firebaseUser.uid,
                email: prev?.email || firebaseUser.email || '',
                displayName: String(d.displayName || prev?.displayName || 'Pengguna'),
                role: (d.role as UserRole) || 'pending',
                status: (d.status as UserStatus) || 'pending',
                requestedRole: d.requestedRole,
                title: String(d.title || prev?.title || ''),
              }));
            }
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          },
        );
      } catch (err) {
        console.error('Auth profile initialization error:', err);
        setAuthReady(true);
      }
    });

    return () => {
      if (unsubUserDoc) unsubUserDoc();
      unsubAuth();
    };
  }, []);

  // Subscribe to shared Firestore collections once auth is ready & approved
  useEffect(() => {
    if (!authReady || !authUser || authUser.status !== 'approved') {
      return;
    }

    const role = authUser.role;
    const fullAccess = isFullAccessRole(role);
    const unsubs: Array<() => void> = [];
    setDataSyncing(true);

    if (fullAccess) {
      // Calon Kepala Desa & Admin: Akses penuh seluruh data aplikasi
      unsubs.push(
        onSnapshot(
          collection(db, 'dpt_records'),
          (snap) => {
            const list = snap.docs
              .map((d) => mapDptDoc(d.id, d.data() as Record<string, unknown>))
              .sort((a, b) => a.fullName.localeCompare(b.fullName));
            setCampaignState((prev) => ({ ...prev, dptList: list }));
            setDataSyncing(false);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'dpt_records');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'voters'),
          (snap) => {
            const list = snap.docs
              .map((d) => mapVoterDoc(d.id, d.data() as Record<string, unknown>))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            setCampaignState((prev) => ({ ...prev, voters: list }));
            setDataSyncing(false);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'voters');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'team_members'),
          (snap) => {
            const list = snap.docs
              .map((d) => mapTeamDoc(d.id, d.data() as Record<string, unknown>))
              .sort((a, b) => a.name.localeCompare(b.name));
            setCampaignState((prev) => ({ ...prev, team: list }));
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'team_members');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'witnesses'),
          (snap) => {
            const list = snap.docs
              .map((d) => mapWitnessDoc(d.id, d.data() as Record<string, unknown>))
              .sort((a, b) => a.tps.localeCompare(b.tps));
            setCampaignState((prev) => ({ ...prev, witnesses: list }));
            setDataSyncing(false);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'witnesses');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'real_count'),
          (snap) => {
            const docMap = new Map<string, RealCountTpsEntry>();
            snap.docs.forEach((d) => {
              const mapped = mapRealCountDoc(d.data() as Record<string, unknown>);
              docMap.set(mapped.tps, mapped);
            });
            const merged = TPS_LIST.map(
              (t) =>
                docMap.get(t.code) || {
                  tps: t.code,
                  entered: false,
                  votes01: 0,
                  votes02: 0,
                  votes03: 0,
                  invalidVotes: 0,
                },
            );
            setCampaignState((prev) => ({ ...prev, realCount: merged }));
            setDataSyncing(false);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'real_count');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'campaign_summary', 'latest'),
          (snap) => {
            if (snap.exists()) {
              setCampaignSummary(mapSummaryDoc(snap.data() as Record<string, unknown>));
            }
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, 'campaign_summary/latest');
          },
        ),
      );

      if (role === 'admin') {
        unsubs.push(
          onSnapshot(
            collection(db, 'users'),
            async (snap) => {
              const baseUsers: UserDirectoryItem[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  uid: d.id,
                  displayName: String(data.displayName || 'Pengguna'),
                  role: (data.role as UserRole) || 'pending',
                  status: (data.status as UserStatus) || 'pending',
                  requestedRole: data.requestedRole,
                  title: String(data.title || ''),
                };
              });

              // Fetch isolated private email for admin view
              const enriched = await Promise.all(
                baseUsers.map(async (u) => {
                  try {
                    const priv = await getDoc(doc(db, 'users', u.uid, 'private', 'info'));
                    return {
                      ...u,
                      email: priv.exists() ? String(priv.data().email || '') : undefined,
                    };
                  } catch {
                    return u;
                  }
                }),
              );
              setDirectoryUsers(enriched);
            },
            (error) => {
              handleFirestoreError(error, OperationType.LIST, 'users');
            },
          ),
        );

        unsubs.push(
          onSnapshot(
            collection(db, 'user_invites'),
            (snap) => {
              const invs: UserInviteRecord[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  email: String(data.email || ''),
                  role: (data.role as InviteRole) || 'tim_pemenangan',
                  title: String(data.title || ''),
                };
              });
              setUserInvites(invs);
            },
            (error) => {
              handleFirestoreError(error, OperationType.LIST, 'user_invites');
            },
          ),
        );
      } else {
        setDirectoryUsers([]);
        setUserInvites([]);
      }
    } else {
      // Tim Pemenangan, Kordus, Koordinator TPS, Saksi & Relawan Door-to-Door:
      // Hanya mengakses menu input pemilih & riwayat inputannya sendiri
      setCampaignState(EMPTY_CAMPAIGN_STATE);
      setCampaignSummary(null);
      setDirectoryUsers([]);
      setUserInvites([]);

      const ownVotersQuery = query(
        collection(db, 'voters'),
        where('createdBy', '==', authUser.uid),
      );
      unsubs.push(
        onSnapshot(
          ownVotersQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => mapVoterDoc(d.id, d.data() as Record<string, unknown>))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            setCampaignState((prev) => ({ ...prev, voters: list }));
            setDataSyncing(false);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'voters');
          },
        ),
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, authUser?.uid, authUser?.role, authUser?.status]);

  // Listen to browser back/forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const next = getPageFromHash();
      if (next === 'dashboard' && (!authUser || authUser.status !== 'approved')) {
        setLoginRedirectNotice('Silakan login dengan akun Google yang disetujui untuk membuka Dashboard.');
        setCurrentPage('login');
      } else {
        setCurrentPage(next);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [authUser]);

  // Auto-advance from login to dashboard once approved
  useEffect(() => {
    if (
      authReady &&
      authUser &&
      authUser.status === 'approved' &&
      currentPage === 'login'
    ) {
      const defaultMenu = ROLE_ALLOWED_MENUS[authUser.role][0] || 'dashboard';
      setActiveMenu(defaultMenu);
      setLoginRedirectNotice('');
      setCurrentPage('dashboard');
      window.location.hash = '#/dashboard';
    }
  }, [authReady, authUser, currentPage]);

  const navigatePage = (page: AppPage) => {
    if (page === 'dashboard' && (!authUser || authUser.status !== 'approved')) {
      setLoginRedirectNotice('Silakan login dengan akun Google terlebih dahulu untuk mengakses Dashboard.');
      setCurrentPage('login');
      window.location.hash = '#/login';
      return;
    }
    setLoginRedirectNotice('');
    setCurrentPage(page);
    window.location.hash = page === 'awal' ? '#/' : `#/${page}`;
  };

  const allowedMenus =
    authUser && authUser.status === 'approved' ? ROLE_ALLOWED_MENUS[authUser.role] : [];

  useEffect(() => {
    if (authUser && authUser.status === 'approved' && !allowedMenus.includes(activeMenu)) {
      setActiveMenu(allowedMenus[0] || 'dashboard');
    }
  }, [authUser, allowedMenus, activeMenu]);

  const handleGoogleLogin = async (mode: 'default' | 'admin' | 'switch' = 'default') => {
    const provider =
      mode === 'admin'
        ? adminGoogleProvider
        : mode === 'switch'
          ? googleSwitchAccountProvider
          : googleProvider;
    await signInWithPopup(auth, provider);
  };

  const handleDirectLogout = async () => {
    await signOut(auth);
    setAuthUser(null);
    setLogoutModalOpen(false);
    setMobileMenuOpen(false);
    setCurrentPage('logout');
    window.location.hash = '#/logout';
  };

  const handleConfirmReset = async () => {
    if (!authUser) return;
    setResetBusy(true);
    try {
      await seedInitialCampaignData(authUser.uid, true);
      setResetModalOpen(false);
    } finally {
      setResetBusy(false);
    }
  };

  // Firestore Mutations
  const handleAddVoter = async (voter: VoterRecord) => {
    if (!authUser) return;
    await addVoterDoc(voter, authUser.uid);
    if (isFullAccessRole(authUser.role)) {
      const updatedVoters = [voter, ...campaignState.voters];
      await syncCampaignSummary(campaignState.dptList.length, updatedVoters, campaignState.team);
    }
  };

  const handleUpdateVoterStatus = async (id: string, status: SupportStatus) => {
    await updateVoterStatusDoc(id, status);
    if (authUser && isFullAccessRole(authUser.role)) {
      const updatedVoters = campaignState.voters.map((v) =>
        v.id === id ? { ...v, status } : v,
      );
      await syncCampaignSummary(campaignState.dptList.length, updatedVoters, campaignState.team);
    }
  };

  const handleDeleteVoter = async (id: string) => {
    await deleteVoterDoc(id);
    if (authUser && isFullAccessRole(authUser.role)) {
      const updatedVoters = campaignState.voters.filter((v) => v.id !== id);
      await syncCampaignSummary(campaignState.dptList.length, updatedVoters, campaignState.team);
    }
  };

  const handleImportDpt = async (
    records: DptRecord[],
    mode: 'merge' | 'replace',
  ): Promise<{ added: number; skipped: number }> => {
    if (!authUser) return { added: 0, skipped: 0 };
    const res = await importDptDocs(records, campaignState.dptList, mode, authUser.uid);
    const nextDptCount =
      mode === 'replace' ? records.length : campaignState.dptList.length + res.added;
    await syncCampaignSummary(nextDptCount, campaignState.voters, campaignState.team);
    return res;
  };

  const handleAddSingleDpt = async (record: DptRecord) => {
    if (!authUser) return;
    await addSingleDptDoc(record, authUser.uid);
    await syncCampaignSummary(
      campaignState.dptList.length + 1,
      campaignState.voters,
      campaignState.team,
    );
  };

  const handleDeleteDpt = async (id: string) => {
    await deleteDptDoc(id);
    await syncCampaignSummary(
      Math.max(0, campaignState.dptList.length - 1),
      campaignState.voters,
      campaignState.team,
    );
  };

  const handleAddTeamMember = async (member: TeamMember) => {
    if (!authUser) return;
    await addTeamMemberDoc(member, authUser.uid);
    await syncCampaignSummary(campaignState.dptList.length, campaignState.voters, [
      member,
      ...campaignState.team,
    ]);
  };

  const handleToggleTeamActive = async (id: string) => {
    const target = campaignState.team.find((m) => m.id === id);
    if (!target) return;
    await toggleTeamActiveDoc(id, !target.active);
    const updatedTeam = campaignState.team.map((m) =>
      m.id === id ? { ...m, active: !m.active } : m,
    );
    await syncCampaignSummary(campaignState.dptList.length, campaignState.voters, updatedTeam);
  };

  const handleDeleteTeamMember = async (id: string) => {
    await deleteTeamMemberDoc(id);
    const updatedTeam = campaignState.team.filter((m) => m.id !== id);
    await syncCampaignSummary(campaignState.dptList.length, campaignState.voters, updatedTeam);
  };

  const handleUpdateWitness = async (id: string, updates: Partial<WitnessRecord>) => {
    await updateWitnessDoc(id, updates);
  };

  const handleAddWitness = async (witness: WitnessRecord) => {
    if (!authUser) return;
    await addWitnessDoc(witness, authUser.uid);
  };

  const handleSaveRealCount = async (entry: RealCountTpsEntry) => {
    if (!authUser) return;
    await saveRealCountDoc(entry, authUser.uid);
  };

  // Public Pages: Menu Awal ('awal'), Logout ('logout')
  if (currentPage === 'awal' || currentPage === 'logout') {
    return (
      <PortalView
        mode={currentPage}
        currentUser={authUser && authUser.status === 'approved' ? authUser : null}
        darkMode={darkMode}
        onNavigate={navigatePage}
        onLogout={() => void handleDirectLogout()}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />
    );
  }

  // Login / Pending Approval Gate
  if (currentPage === 'login' || !authReady || !authUser || authUser.status !== 'approved') {
    return (
      <LoginView
        currentUser={authUser}
        authLoading={!authReady}
        redirectNotice={loginRedirectNotice}
        onGoogleLogin={handleGoogleLogin}
        onUpdatePendingRequest={async (name, reqRole) => {
          if (authUser) {
            await updateOwnRequestedRoleDoc(authUser.uid, name, reqRole);
          }
        }}
        onNavigate={navigatePage}
        onLogout={() => void handleDirectLogout()}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) => allowedMenus.includes(item.id));
  const currentNav = NAV_ITEMS.find((item) => item.id === activeMenu) || NAV_ITEMS[0];

  const handleNavClick = (id: MenuId) => {
    setActiveMenu(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-slate-900 text-white transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Brand */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500 font-display text-base font-extrabold text-slate-950">
              {CANDIDATE_NUMBER}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-white">
                {CANDIDATE_NAME}
              </p>
              <p className="truncate text-[11px] text-amber-400">
                {VILLAGE_NAME}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu Utama">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-amber-500 font-semibold text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-2.5 border-t border-slate-800 p-4">
          <div className="rounded-lg bg-slate-800/70 px-3 py-2.5">
            <p className="truncate text-xs font-bold text-white">
              {authUser.displayName}
            </p>
            <p className="truncate text-[11px] text-slate-400">{authUser.title}</p>
          </div>

          <button
            type="button"
            onClick={() => navigatePage('awal')}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Menu Awal</span>
          </button>

          {authUser.role === 'admin' && (
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Data Awal</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Tim Pemenangan No. 01 · {VILLAGE_NAME}
              </p>
              <h1 className="truncate font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigatePage('awal')}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Menu Awal</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              aria-label="Ubah mode gelap atau terang"
            >
              {darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Mode Terang</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-slate-700" />
                  <span className="hidden sm:inline">Mode Gelap</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {dataSyncing && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
              Menyinkronkan data tim dari database cloud...
            </div>
          )}

          {activeMenu === 'dashboard' && allowedMenus.includes('dashboard') && (
            <DashboardView
              state={campaignState}
              summary={campaignSummary}
              darkMode={darkMode}
              allowedMenus={allowedMenus}
              onNavigate={setActiveMenu}
            />
          )}

          {activeMenu === 'dpt' && allowedMenus.includes('dpt') && (
            <DptImportView
              dptList={campaignState.dptList}
              voters={campaignState.voters}
              onImportDpt={handleImportDpt}
              onAddSingleDpt={(rec) => void handleAddSingleDpt(rec)}
              onDeleteDpt={(id) => void handleDeleteDpt(id)}
            />
          )}

          {activeMenu === 'pemilih' && allowedMenus.includes('pemilih') && (
            <VotersView
              dptList={campaignState.dptList}
              voters={campaignState.voters}
              team={campaignState.team}
              restrictedInputOnly={!isFullAccessRole(authUser.role)}
              currentUser={authUser}
              onLookupDptByNik={lookupDptByNik}
              onCheckVoterNikTaken={checkVoterNikTaken}
              onAddVoter={handleAddVoter}
              onUpdateStatus={handleUpdateVoterStatus}
              onDeleteVoter={handleDeleteVoter}
              onOpenDptMenu={
                allowedMenus.includes('dpt')
                  ? () => setActiveMenu('dpt')
                  : undefined
              }
            />
          )}

          {activeMenu === 'dusun' && allowedMenus.includes('dusun') && (
            <DusunMapView
              voters={campaignState.voters}
              team={campaignState.team}
            />
          )}

          {activeMenu === 'tps' && allowedMenus.includes('tps') && (
            <TpsMapView voters={campaignState.voters} darkMode={darkMode} />
          )}

          {activeMenu === 'tim' && allowedMenus.includes('tim') && (
            <TeamView
              team={campaignState.team}
              voters={campaignState.voters}
              onAddMember={(m) => void handleAddTeamMember(m)}
              onToggleActive={(id) => void handleToggleTeamActive(id)}
              onDeleteMember={(id) => void handleDeleteTeamMember(id)}
            />
          )}

          {activeMenu === 'saksi' && allowedMenus.includes('saksi') && (
            <WitnessView
              witnesses={campaignState.witnesses}
              onUpdateWitness={(id, u) => void handleUpdateWitness(id, u)}
              onAddWitness={(w) => void handleAddWitness(w)}
            />
          )}

          {activeMenu === 'realcount' && allowedMenus.includes('realcount') && (
            <RealCountView
              realCount={campaignState.realCount}
              darkMode={darkMode}
              onSaveTpsResult={(e) => void handleSaveRealCount(e)}
            />
          )}

          {activeMenu === 'pengguna' && allowedMenus.includes('pengguna') && (
            <UsersView
              currentUserUid={authUser.uid}
              users={directoryUsers}
              invites={userInvites}
              onUpdateUserAccess={updateUserRoleDoc}
              onCreateInvite={async (email, role, title) => {
                await createUserInviteDoc(email, role, title, authUser.uid);
              }}
              onDeleteInvite={deleteUserInviteDoc}
            />
          )}
        </main>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        open={logoutModalOpen}
        title="Konfirmasi Logout"
        description={`Akhiri sesi login untuk ${authUser.displayName}? Seluruh data yang sudah diinput tetap tersimpan aman terpusat di cloud database untuk seluruh tim.`}
        confirmLabel="Ya, Logout"
        cancelLabel="Batal"
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={() => void handleDirectLogout()}
      />

      <ConfirmModal
        open={resetModalOpen}
        title="Reset Data Cloud ke Pengaturan Awal"
        description={
          resetBusy
            ? 'Sedang mereset database cloud...'
            : 'Perhatian: Tindakan ini akan mengembalikan seluruh data pemilih, DPT, tim, saksi, dan real count di database cloud bersama ke data awal desa. Lanjutkan?'
        }
        confirmLabel={resetBusy ? 'Memproses...' : 'Ya, Reset Data Cloud'}
        cancelLabel="Batal"
        variant="danger"
        onCancel={() => {
          if (!resetBusy) setResetModalOpen(false);
        }}
        onConfirm={() => {
          if (!resetBusy) void handleConfirmReset();
        }}
      />
    </div>
  );
}
