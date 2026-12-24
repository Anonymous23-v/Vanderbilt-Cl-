import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApiError,
  changeAdminPassword,
  deleteAdminApplication,
  downloadAdminCsv,
  fetchAdminApplications,
  fetchAdminAuthStatus,
  fetchAdminStats,
  loginAdmin,
  logoutAdmin,
  setupInitialAdmin,
  updateAdminApplication,
} from '../services/api.ts';
import { downloadReceiptPdf, downloadReceiptPng } from '../services/receiptExport.ts';
import { VANDERBILT_ASSETS } from '../shared/constants.ts';
import type {
  AdminStats,
  AdminUser,
  ApplicationRecord,
  ApplicationStatus,
} from '../types.ts';

interface AdminPanelProps {
  onBackToPortal: () => void;
}

const STATUS_META: Record<ApplicationStatus, { label: string; textClass: string; borderClass: string }> = {
  pending: {
    label: 'Pendente',
    textClass: 'text-[#EBD288]',
    borderClass: 'border-[#D4AF37]/30',
  },
  approved: {
    label: 'Aprovada',
    textClass: 'text-[#7CC497]',
    borderClass: 'border-[#4D9A6B]/35',
  },
  rejected: {
    label: 'Rejeitada',
    textClass: 'text-[#E59292]',
    borderClass: 'border-[#B44C4C]/35',
  },
};

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function AdminPanel({ onBackToPortal }: AdminPanelProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  // Setup / Login form state
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('Liderança Vanderbilt');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard state
  const [stats, setStats] = useState<AdminStats>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    today: 0,
    fromPreviousClan: 0,
    knowsMember: 0,
  });
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [filterStatus, setFilterStatus] = useState<'all' | ApplicationStatus>('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Selected application modal
  const [selected, setSelected] = useState<ApplicationRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [exportingReceipt, setExportingReceipt] = useState<'pdf' | 'png' | null>(null);

  // Password change modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const checkAuth = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const status = await fetchAdminAuthStatus();
      setNeedsSetup(status.needsSetup);
      setEnvConfigured(status.envConfigured);
      setAdmin(status.authenticated ? status.admin : null);
    } catch (err) {
      setAuthError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível verificar o estado de autenticação.',
      );
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(searchInput.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadDashboardData = useCallback(async () => {
    if (!admin) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [statsRes, appsRes] = await Promise.all([
        fetchAdminStats(),
        fetchAdminApplications({
          search: appliedSearch,
          status: filterStatus,
          limit: 100,
        }),
      ]);
      setStats(statsRes);
      setApplications(appsRes.applications);
      setTotalFiltered(appsRes.total);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAdmin(null);
        setAuthError('A sessão expirou. Inicie sessão novamente.');
      } else {
        setDataError(
          err instanceof ApiError
            ? err.message
            : 'Erro ao carregar candidaturas do servidor.',
        );
      }
    } finally {
      setDataLoading(false);
    }
  }, [admin, appliedSearch, filterStatus]);

  useEffect(() => {
    if (admin) {
      void loadDashboardData();
    }
  }, [admin, loadDashboardData]);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (username.trim().length < 3) {
      setAuthError('O utilizador deve ter pelo menos 3 caracteres.');
      return;
    }
    if (password.length < 8) {
      setAuthError('A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('As palavras-passe não coincidem.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await setupInitialAdmin({
        username: username.trim(),
        displayName: displayName.trim() || 'Liderança Vanderbilt',
        password,
      });
      setNeedsSetup(false);
      setAdmin(res.admin);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Erro ao configurar conta inicial.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!username.trim() || !password) {
      setAuthError('Informe o utilizador e a palavra-passe.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await loginAdmin({
        username: username.trim(),
        password,
      });
      setAdmin(res.admin);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Erro ao autenticar.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setAdmin(null);
    setSelected(null);
    setApplications([]);
    setActionNotice(null);
    setUsername('');
    setPassword('');
  };

  const openDetail = (record: ApplicationRecord) => {
    setSelected(record);
    setNotesDraft(record.adminNotes);
    setConfirmDeleteId(null);
    setActionNotice(null);
  };

  const handleUpdateRecord = async (
    id: number,
    payload: { status?: ApplicationStatus; adminNotes?: string },
    feedback: string,
  ) => {
    setSavingDetail(true);
    setDataError(null);
    try {
      const updated = await updateAdminApplication(id, payload);
      setApplications((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelected(updated);
      setNotesDraft(updated.adminNotes);
      setActionNotice(feedback);
      const statsRes = await fetchAdminStats();
      setStats(statsRes);
      if (filterStatus !== 'all' && updated.status !== filterStatus) {
        setApplications((prev) => prev.filter((item) => item.id !== updated.id));
        setTotalFiltered((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      setDataError(
        err instanceof ApiError ? err.message : 'Não foi possível guardar a alteração.',
      );
    } finally {
      setSavingDetail(false);
    }
  };

  const handleDeleteRecord = async (id: number) => {
    setSavingDetail(true);
    setDataError(null);
    try {
      await deleteAdminApplication(id);
      setSelected(null);
      setConfirmDeleteId(null);
      setActionNotice('Candidatura removida permanentemente.');
      await loadDashboardData();
    } catch (err) {
      setDataError(
        err instanceof ApiError ? err.message : 'Não foi possível remover a candidatura.',
      );
    } finally {
      setSavingDetail(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);
    if (newPassword.length < 8) {
      setPasswordError('A nova palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setPasswordError('A confirmação da nova palavra-passe não coincide.');
      return;
    }

    setPasswordBusy(true);
    try {
      await changeAdminPassword({ currentPassword, newPassword });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
    } catch (err) {
      setPasswordError(
        err instanceof ApiError ? err.message : 'Não foi possível atualizar a palavra-passe.',
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleExportCsv = async () => {
    setDataError(null);
    try {
      await downloadAdminCsv(filterStatus);
    } catch (err) {
      setDataError(err instanceof ApiError ? err.message : 'Erro ao exportar CSV.');
    }
  };

  const inputClass =
    'mt-2 min-h-[46px] w-full rounded-sm border border-[#D4AF37]/25 bg-[#12110F] px-4 text-sm text-[#F4EFE6] placeholder:text-[#6E675C] focus:border-[#D4AF37] focus:outline-none';

  // Loading state
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070707] px-4">
        <div className="text-center">
          <img
            src={VANDERBILT_ASSETS.crest}
            alt="Logótipo oficial Vanderbilt Clã"
            referrerPolicy="no-referrer"
            className="mx-auto h-20 w-20 rounded-sm border border-[#D4AF37]/40 object-cover"
          />
          <p className="mt-4 text-sm text-[#A9A296]">A verificar acesso administrativo...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated: First-run setup OR Login
  if (!admin) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#070707] px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#B7AFA2] transition-colors hover:text-[#EBD288]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Portal
          </button>
          <span className="font-display text-xs tracking-[0.18em] text-[#9E9689]">
            Área Restrita
          </span>
        </div>

        <main className="mx-auto my-12 w-full max-w-md">
          <div className="rounded-sm border border-[#D4AF37]/30 bg-[#0D0C0A] p-7 sm:p-9">
            <div className="text-center">
              <img
                src={VANDERBILT_ASSETS.crest}
                alt="Logótipo oficial Vanderbilt Clã"
                referrerPolicy="no-referrer"
                className="mx-auto h-24 w-24 rounded-sm border border-[#D4AF37]/45 object-cover shadow-md"
              />
              <h1 className="mt-4 font-display text-2xl font-semibold tracking-[0.04em] text-[#F4EFE6]">
                {needsSetup ? 'Configuração Inicial' : 'Painel Administrativo'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#A9A296]">
                {needsSetup
                  ? 'Crie a primeira conta da liderança. Esta configuração é única e fica bloqueada após o registo.'
                  : 'Acesso protegido e exclusivo para a liderança autorizada do Vanderbilt Clã.'}
              </p>
            </div>

            {needsSetup ? (
              <form onSubmit={handleSetupSubmit} className="mt-7 space-y-4">
                <div>
                  <label htmlFor="setup-username" className="block text-sm text-[#E5DEC9]">
                    Utilizador administrador
                  </label>
                  <input
                    id="setup-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex.: Ney_Rafaella"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="setup-display" className="block text-sm text-[#E5DEC9]">
                    Nome de exibição
                  </label>
                  <input
                    id="setup-display"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Liderança Vanderbilt"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="setup-password" className="block text-sm text-[#E5DEC9]">
                    Palavra-passe (mínimo 8 caracteres)
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="setup-confirm" className="block text-sm text-[#E5DEC9]">
                    Confirmar palavra-passe
                  </label>
                  <input
                    id="setup-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="rounded-sm border border-[#B44C4C]/45 bg-[#1B1010] px-3.5 py-2.5 text-xs text-[#EAB3B3]"
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm bg-[#D4AF37] px-5 text-sm font-semibold text-[#070707] transition-colors hover:bg-[#EBD288] disabled:opacity-60"
                >
                  <Shield className="h-4 w-4" />
                  {authSubmitting ? 'A configurar...' : 'Criar Conta da Liderança'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="mt-7 space-y-4">
                <div>
                  <label htmlFor="login-username" className="block text-sm text-[#E5DEC9]">
                    Utilizador
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Utilizador administrativo"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-sm text-[#E5DEC9]">
                    Palavra-passe
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="rounded-sm border border-[#B44C4C]/45 bg-[#1B1010] px-3.5 py-2.5 text-xs text-[#EAB3B3]"
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="mt-2 flex min-h-[46px] w-full items-center justify-center rounded-sm bg-[#D4AF37] px-5 text-sm font-semibold text-[#070707] transition-colors hover:bg-[#EBD288] disabled:opacity-60"
                >
                  {authSubmitting ? 'A autenticar...' : 'Iniciar Sessão'}
                </button>

                {envConfigured && (
                  <p className="pt-2 text-center text-xs text-[#8E8679]">
                    Autenticação gerida por variáveis de ambiente do servidor.
                  </p>
                )}
              </form>
            )}
          </div>
        </main>

        <footer className="text-center text-xs text-[#7C7569]">
          VANDERBILT CLÃ © 2026 · Sessão protegida por hash scrypt
        </footer>
      </div>
    );
  }

  // Authenticated Admin Dashboard
  return (
    <div className="min-h-screen bg-[#070707] text-[#F4EFE6]">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/20 bg-[#0A0A0A]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={VANDERBILT_ASSETS.crest}
              alt="Vanderbilt"
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-sm object-cover ring-1 ring-[#D4AF37]/45"
            />
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-display font-semibold tracking-[0.1em] text-[#EBD288] whitespace-nowrap">
                VANDERBILT
              </span>
              <span className="text-[#6E675C]" aria-hidden="true">
                /
              </span>
              <span className="truncate text-[#CFC7B9]">Painel Administrativo</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden text-xs text-[#A9A296] lg:inline">
              {admin.displayName} · <span className="font-mono">{admin.username}</span>
            </span>
            <button
              type="button"
              onClick={onBackToPortal}
              className="hidden min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D4AF37]/25 px-3 text-xs font-medium text-[#D9D1C3] transition-colors hover:border-[#D4AF37]/60 hover:text-[#F4EFE6] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Portal
            </button>
            {!admin.isEnvManaged && (
              <button
                type="button"
                onClick={() => {
                  setPasswordError(null);
                  setPasswordSuccess(false);
                  setShowPasswordModal(true);
                }}
                aria-label="Alterar palavra-passe"
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D4AF37]/25 px-3 text-xs font-medium text-[#D9D1C3] transition-colors hover:border-[#D4AF37]/60 hover:text-[#EBD288]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Senha</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-sm bg-[#D4AF37]/15 px-3.5 text-xs font-semibold text-[#EBD288] transition-colors hover:bg-[#D4AF37] hover:text-[#070707]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Statistics Row */}
        <section aria-label="Estatísticas de candidaturas">
          <div className="grid gap-px overflow-hidden rounded-sm border border-[#D4AF37]/20 bg-[#D4AF37]/15 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Total de Cadastros', value: stats.total, tone: 'text-[#F4EFE6]' },
              { label: 'Pendentes', value: stats.pending, tone: 'text-[#EBD288]' },
              { label: 'Aprovadas', value: stats.approved, tone: 'text-[#7CC497]' },
              { label: 'Rejeitadas', value: stats.rejected, tone: 'text-[#E59292]' },
              { label: 'Recebidas Hoje', value: stats.today, tone: 'text-[#D9D1C3]' },
            ].map((item) => (
              <div key={item.label} className="bg-[#0E0D0B] px-5 py-5">
                <p className="text-xs font-medium text-[#9E9689]">{item.label}</p>
                <p className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${item.tone}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Toolbar: Search, Status Filter Tabs, Actions */}
        <section className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Pesquisar por nome, username ou protocolo..."
                aria-label="Pesquisar candidaturas"
                className="min-h-[42px] w-full rounded-sm border border-[#D4AF37]/25 bg-[#11100E] pl-10 pr-4 text-sm text-[#F4EFE6] placeholder:text-[#6E675C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filtrar por estado"
              className="flex items-center gap-1 overflow-x-auto rounded-sm border border-[#D4AF37]/20 bg-[#0E0D0B] p-1"
            >
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'pending', label: 'Pendentes' },
                  { id: 'approved', label: 'Aprovadas' },
                  { id: 'rejected', label: 'Rejeitadas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filterStatus === tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`min-h-[34px] whitespace-nowrap shrink-0 rounded-sm px-3.5 text-xs font-medium transition-colors ${
                    filterStatus === tab.id
                      ? 'bg-[#D4AF37] text-[#070707]'
                      : 'text-[#B7AFA2] hover:bg-[#191714] hover:text-[#F4EFE6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadDashboardData()}
              disabled={dataLoading}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D4AF37]/25 bg-[#11100E] px-3.5 text-xs font-medium text-[#E5DEC9] transition-colors hover:border-[#D4AF37]/60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D4AF37]/35 bg-[#14130F] px-3.5 text-xs font-medium text-[#EBD288] transition-colors hover:border-[#D4AF37] hover:bg-[#1C1A14]"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>
          </div>
        </section>

        {actionNotice && (
          <div className="mt-5 flex items-center justify-between gap-4 rounded-sm border border-[#D4AF37]/35 bg-[#14120C] px-4 py-3 text-sm text-[#EBD288]">
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              aria-label="Fechar aviso"
              className="text-[#A9A296] hover:text-[#F4EFE6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {dataError && (
          <div
            role="alert"
            className="mt-5 rounded-sm border border-[#B44C4C]/45 bg-[#1B1010] px-4 py-3 text-sm text-[#EAB3B3]"
          >
            {dataError}
          </div>
        )}

        {/* Applications Table (Desktop) & Stacked Cards (Mobile) */}
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between text-xs text-[#9E9689]">
            <span>
              A exibir <span className="font-mono tabular-nums text-[#E5DEC9]">{applications.length}</span> de{' '}
              <span className="font-mono tabular-nums text-[#E5DEC9]">{totalFiltered}</span> registo(s)
            </span>
            <span className="hidden sm:inline">
              Clã anterior: <span className="font-mono tabular-nums text-[#E5DEC9]">{stats.fromPreviousClan}</span> · Conhece membro:{' '}
              <span className="font-mono tabular-nums text-[#E5DEC9]">{stats.knowsMember}</span>
            </span>
          </div>

          {applications.length === 0 && !dataLoading ? (
            <div className="rounded-sm border border-[#D4AF37]/20 bg-[#0D0C0A] px-6 py-16 text-center">
              <p className="font-display text-lg font-medium text-[#EBD288]">
                {appliedSearch || filterStatus !== 'all'
                  ? 'Nenhuma candidatura corresponde ao filtro atual'
                  : 'Ainda não existem candidaturas registadas'}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#9E9689]">
                {appliedSearch || filterStatus !== 'all'
                  ? 'Altere a pesquisa ou selecione outro estado para visualizar os registos.'
                  : 'Assim que novos membros preencherem o formulário no portal oficial, os pedidos aparecerão aqui automaticamente.'}
              </p>
              {(appliedSearch || filterStatus !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedSearch('');
                    setFilterStatus('all');
                  }}
                  className="mt-5 inline-flex min-h-[40px] items-center rounded-sm border border-[#D4AF37]/40 px-5 text-xs font-medium text-[#EBD288] hover:bg-[#D4AF37]/15"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto rounded-sm border border-[#D4AF37]/20 bg-[#0C0B0A] md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D4AF37]/20 bg-[#12110E] text-xs font-medium text-[#C8A45D]">
                      <th className="px-4 py-3.5">Protocolo</th>
                      <th className="px-4 py-3.5">Candidato</th>
                      <th className="px-4 py-3.5">Username</th>
                      <th className="px-4 py-3.5">Cidade</th>
                      <th className="px-4 py-3.5">Data</th>
                      <th className="px-4 py-3.5">Estado</th>
                      <th className="px-4 py-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/12">
                    {applications.map((item) => {
                      const statusInfo = STATUS_META[item.status];
                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-[#141310]"
                        >
                          <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#EBD288] whitespace-nowrap">
                            {item.protocol}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#F4EFE6]">
                            {item.fullName}
                          </td>
                          <td className="px-4 py-3.5 text-[#C8C0B4] whitespace-nowrap">
                            @{item.username}
                          </td>
                          <td className="px-4 py-3.5 text-[#B7AFA2]">{item.city}</td>
                          <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#9E9689] whitespace-nowrap">
                            {formatDateTime(item.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className={`text-xs font-semibold ${statusInfo.textClass}`}>
                              {statusInfo.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openDetail(item)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border border-[#D4AF37]/30 px-3 text-xs font-medium text-[#EBD288] transition-colors hover:bg-[#D4AF37] hover:text-[#070707]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Consultar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 md:hidden">
                {applications.map((item) => {
                  const statusInfo = STATUS_META[item.status];
                  return (
                    <article
                      key={item.id}
                      className="rounded-sm border border-[#D4AF37]/20 bg-[#0D0C0A] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-xs tabular-nums text-[#EBD288]">
                            {item.protocol}
                          </p>
                          <h3 className="mt-1 truncate text-base font-semibold text-[#F4EFE6]">
                            {item.fullName}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#A9A296]">
                            @{item.username} · {item.city}
                          </p>
                        </div>
                        <span className={`shrink-0 text-xs font-semibold ${statusInfo.textClass}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#D4AF37]/12 pt-3">
                        <span className="font-mono text-xs tabular-nums text-[#8E8679]">
                          {formatDateTime(item.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openDetail(item)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[#D4AF37]/35 px-3.5 text-xs font-medium text-[#EBD288]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Ver Ficha
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Candidate Detail Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-[#D4AF37]/35 bg-[#0D0C0A] p-5 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#D4AF37]/20 pb-5">
              <div>
                <p className="font-mono text-xs tabular-nums text-[#C8A45D]">
                  {selected.protocol} · {formatDateTime(selected.createdAt)}
                </p>
                <h2
                  id="detail-title"
                  className="mt-1.5 font-display text-2xl font-semibold text-[#F4EFE6]"
                >
                  {selected.fullName}
                </h2>
                <p className={`mt-1 text-xs font-semibold ${STATUS_META[selected.status].textClass}`}>
                  Estado atual: {STATUS_META[selected.status].label}
                  {selected.reviewedBy && (
                    <span className="font-normal text-[#9E9689]">
                      {' '}
                      · Analisada por {selected.reviewedBy} em {formatDateTime(selected.reviewedAt)}
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fechar ficha"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#D4AF37]/25 text-[#CFC7B9] hover:border-[#D4AF37] hover:text-[#F4EFE6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#9E9689]">Username</dt>
                <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">@{selected.username}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9E9689]">Idade</dt>
                <dd className="mt-1 text-sm font-medium tabular-nums text-[#F4EFE6]">
                  {selected.age} anos
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#9E9689]">Cidade</dt>
                <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">{selected.city}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9E9689]">Já pertenceu a outro clã?</dt>
                <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                  {selected.previousClan ? `Sim — ${selected.previousClanName}` : 'Não'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#9E9689]">Recomendado por</dt>
                <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                  {selected.recommendedBy || 'Não informado'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#9E9689]">Conhece algum membro atual?</dt>
                <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                  {selected.knowsMember ? `Sim — ${selected.knowsMemberDetails}` : 'Não'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#9E9689]">
                  Motivação para entrar no Vanderbilt Clã
                </dt>
                <dd className="mt-2 whitespace-pre-line rounded-sm border border-[#D4AF37]/15 bg-[#12110F] p-4 text-sm leading-relaxed text-[#E5DEC9]">
                  {selected.reason}
                </dd>
              </div>
            </dl>

            {/* Admin Notes */}
            <div className="mt-7 border-t border-[#D4AF37]/15 pt-6">
              <label htmlFor="admin-notes" className="block text-sm font-medium text-[#EBD288]">
                Observações Administrativas
              </label>
              <textarea
                id="admin-notes"
                rows={3}
                maxLength={1500}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Registe notas internas da avaliação, entrevistas ou justificativa da decisão..."
                className="mt-2 w-full rounded-sm border border-[#D4AF37]/25 bg-[#12110F] px-4 py-3 text-sm text-[#F4EFE6] placeholder:text-[#6E675C] focus:border-[#D4AF37] focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() =>
                    void handleUpdateRecord(
                      selected.id,
                      { adminNotes: notesDraft },
                      'Observações administrativas guardadas.',
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-[#D4AF37]/40 px-4 text-xs font-medium text-[#EBD288] transition-colors hover:bg-[#D4AF37]/15 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  Guardar Observações
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={exportingReceipt !== null}
                    onClick={async () => {
                      setExportingReceipt('pdf');
                      try {
                        await downloadReceiptPdf(selected);
                      } finally {
                        setExportingReceipt(null);
                      }
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[#D4AF37]/25 px-3 text-xs text-[#D9D1C3] hover:border-[#D4AF37]/60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exportingReceipt === 'pdf' ? 'PDF...' : 'PDF'}
                  </button>
                  <button
                    type="button"
                    disabled={exportingReceipt !== null}
                    onClick={async () => {
                      setExportingReceipt('png');
                      try {
                        await downloadReceiptPng(selected);
                      } finally {
                        setExportingReceipt(null);
                      }
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[#D4AF37]/25 px-3 text-xs text-[#D9D1C3] hover:border-[#D4AF37]/60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exportingReceipt === 'png' ? 'PNG...' : 'PNG'}
                  </button>
                </div>
              </div>
            </div>

            {/* Approval / Rejection / Delete Controls */}
            <div className="mt-7 flex flex-col gap-3 border-t border-[#D4AF37]/20 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={savingDetail || selected.status === 'approved'}
                  onClick={() =>
                    void handleUpdateRecord(
                      selected.id,
                      { status: 'approved', adminNotes: notesDraft },
                      `Candidatura ${selected.protocol} aprovada.`,
                    )
                  }
                  className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-sm bg-[#245A3B] px-5 text-xs font-semibold text-[#EAF8EF] transition-colors hover:bg-[#2E724B] disabled:opacity-45"
                >
                  <Check className="h-4 w-4" />
                  Aprovar Candidatura
                </button>
                <button
                  type="button"
                  disabled={savingDetail || selected.status === 'rejected'}
                  onClick={() =>
                    void handleUpdateRecord(
                      selected.id,
                      { status: 'rejected', adminNotes: notesDraft },
                      `Candidatura ${selected.protocol} rejeitada.`,
                    )
                  }
                  className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-sm bg-[#6E2626] px-5 text-xs font-semibold text-[#FBECEC] transition-colors hover:bg-[#8A3030] disabled:opacity-45"
                >
                  <X className="h-4 w-4" />
                  Rejeitar Candidatura
                </button>
                {selected.status !== 'pending' && (
                  <button
                    type="button"
                    disabled={savingDetail}
                    onClick={() =>
                      void handleUpdateRecord(
                        selected.id,
                        { status: 'pending', adminNotes: notesDraft },
                        `Candidatura ${selected.protocol} devolvida para pendente.`,
                      )
                    }
                    className="inline-flex min-h-[42px] items-center whitespace-nowrap rounded-sm border border-[#D4AF37]/30 px-4 text-xs font-medium text-[#EBD288] hover:bg-[#D4AF37]/10 disabled:opacity-45"
                  >
                    Marcar Pendente
                  </button>
                )}
              </div>

              {confirmDeleteId === selected.id ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingDetail}
                    onClick={() => void handleDeleteRecord(selected.id)}
                    className="inline-flex min-h-[40px] items-center rounded-sm bg-[#9B2C2C] px-3.5 text-xs font-semibold text-white hover:bg-[#B83232]"
                  >
                    Confirmar Remoção
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="inline-flex min-h-[40px] items-center rounded-sm border border-[#D4AF37]/25 px-3 text-xs text-[#C8C0B4]"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selected.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-[#9E9689] transition-colors hover:text-[#E59292]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pw-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowPasswordModal(false)}
        >
          <div
            className="w-full max-w-md rounded-sm border border-[#D4AF37]/35 bg-[#0D0C0A] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="pw-title" className="font-display text-lg font-semibold text-[#F4EFE6]">
                Alterar Palavra-Passe
              </h2>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                aria-label="Fechar"
                className="text-[#9E9689] hover:text-[#F4EFE6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
              <div>
                <label htmlFor="cur-pw" className="block text-sm text-[#E5DEC9]">
                  Palavra-passe atual
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="new-pw" className="block text-sm text-[#E5DEC9]">
                  Nova palavra-passe (mínimo 8 caracteres)
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="new-pw-confirm" className="block text-sm text-[#E5DEC9]">
                  Confirmar nova palavra-passe
                </label>
                <input
                  id="new-pw-confirm"
                  type="password"
                  required
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  className={inputClass}
                />
              </div>

              {passwordError && (
                <p role="alert" className="text-xs text-[#EAB3B3]">
                  {passwordError}
                </p>
              )}
              {passwordSuccess && (
                <p className="text-xs text-[#7CC497]">
                  Palavra-passe atualizada com sucesso. Outras sessões foram encerradas.
                </p>
              )}

              <button
                type="submit"
                disabled={passwordBusy}
                className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-sm bg-[#D4AF37] px-5 text-sm font-semibold text-[#070707] hover:bg-[#EBD288] disabled:opacity-60"
              >
                {passwordBusy ? 'A guardar...' : 'Atualizar Palavra-Passe'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
