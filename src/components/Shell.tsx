import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Cloud,
  HardDrive,
  LogOut,
  Menu,
  Sparkles,
  Store,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp, defaultPageFor, needsOnboarding as accountNeedsOnboarding, type Page } from '@/lib/store';
import { navItemsForRole } from '@/lib/navigation';
import { ROLE_LABELS } from '@/lib/types';
import { Modal } from './ui';
import { Logo, LogoMark } from './Logo';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Header() {
  const page = useApp((s) => s.page);
  const setPage = useApp((s) => s.setPage);
  const currentUser = useApp((s) => s.currentUser());
  const logout = useApp((s) => s.logout);
  const [open, setOpen] = useState(false);

  const go = (target: Page) => {
    setPage(target);
    setOpen(false);
  };

  const onboardingPending = accountNeedsOnboarding(currentUser);
  const navItems = navItemsForRole(currentUser?.role);

  const goHome = () => {
    if (!currentUser) return;
    go(defaultPageFor(currentUser));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-base-950/85 backdrop-blur-2xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <button onClick={goHome} className="rounded-xl" aria-label="CollabLocal">
          <Logo size={38} />
        </button>

        {currentUser && (
          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-base-900/80 p-1 lg:flex">
            {navItems.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => go(id)}
                className={`rounded-full px-3.5 py-2 text-[13px] font-bold transition-all ${
                  page === id
                    ? 'bg-brand-500 text-white shadow-[0_10px_22px_-12px_rgba(249,96,28,0.9)]'
                    : 'text-ink-300 hover:bg-base-800 hover:text-ink-50'
                }`}
              >
                {label}
              </button>
            ))}
            {onboardingPending && (
              <button
                onClick={() => go('onboarding')}
                className="flex items-center gap-1.5 rounded-full bg-teal-400/15 px-3.5 py-2 text-[13px] font-bold text-teal-200 hover:bg-teal-400/20"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-300" />
                Complete registration
              </button>
            )}
          </nav>
        )}

        <div className="hidden items-center gap-2.5 lg:flex">
          {currentUser && (
            <>
              <button
                onClick={() => go(onboardingPending ? 'onboarding' : 'profile')}
                className="flex items-center gap-2.5 rounded-2xl border border-base-700 bg-base-900/80 py-1.5 pl-1.5 pr-3.5 text-left transition-colors hover:border-brand-400/45"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-accent-400 text-xs font-extrabold text-white">
                  {initials(currentUser.name)}
                </span>
                <span className="leading-tight">
                  <span className="block max-w-28 truncate text-xs font-bold text-ink-50">{currentUser.name}</span>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand-300">
                    {ROLE_LABELS[currentUser.role]}
                  </span>
                </span>
              </button>
              <button
                onClick={logout}
                className="rounded-xl border border-base-700 bg-base-900/60 p-2.5 text-ink-400 transition-colors hover:border-brand-400/45 hover:text-brand-300"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={16} />
              </button>
            </>
          )}
        </div>

        <button
          className="rounded-xl border border-base-700 bg-base-900/70 p-2.5 text-ink-100 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && currentUser && (
        <div className="animate-fade-in border-t border-white/[0.06] bg-base-900/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-base-700 bg-base-850 p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-accent-400 text-sm font-extrabold text-white">
              {initials(currentUser.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-50">{currentUser.name}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">
                {ROLE_LABELS[currentUser.role]} · {currentUser.area}
              </p>
            </div>
          </div>
          <div className="space-y-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => go(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${
                  page === id ? 'bg-brand-500/15 text-brand-200' : 'text-ink-100 hover:bg-base-800'
                }`}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
            {onboardingPending && (
              <button
                onClick={() => go('onboarding')}
                className="flex w-full items-center gap-3 rounded-xl bg-teal-400/10 px-3 py-2.5 text-sm font-bold text-teal-200"
              >
                <UserPlus size={17} /> Complete registration
              </button>
            )}
          </div>
          <button
            onClick={() => {
              setOpen(false);
              logout();
            }}
            className="btn-ghost mt-3 w-full"
          >
            <LogOut size={15} /> Log out
          </button>
        </div>
      )}
    </header>
  );
}

export function ExitDialog() {
  const open = useApp((s) => s.exitPromptOpen);
  const account = useApp((s) => s.account);
  const closeExitPrompt = useApp((s) => s.closeExitPrompt);
  const deleteAccount = useApp((s) => s.deleteAccount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBusy(false);
      setError(null);
    }
  }, [open]);

  const handleClose = () => {
    if (busy) return;
    setError(null);
    closeExitPrompt();
  };

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await deleteAccount();
    if (!result.ok) {
      setBusy(false);
      setError(result.error ?? 'Could not delete your account. Please try again.');
    }
    // On success the store clears the account, so the app returns to the auth page.
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <div className="p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-coral-400/30 bg-coral-500/15 text-coral-300">
            <AlertTriangle size={24} />
          </span>
          <div className="min-w-0">
            <p className="eyebrow text-coral-300">Delete account permanently</p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink-50">
              Are you sure you really want to exit?
            </h2>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-ink-300">
          <strong className="font-bold text-ink-100">Yes</strong> will permanently delete the
          registered account
          {account ? (
            <>
              {' '}
              for <strong className="font-bold text-ink-100">{account.name}</strong> (
              {account.phone})
            </>
          ) : null}{' '}
          from the database, including the linked vendor or influencer profile. This cannot be
          undone.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-400">
          <strong className="font-bold text-ink-200">No</strong> will close this dialog and keep
          your account exactly as it is — you stay logged in on this page.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-coral-500/30 bg-coral-500/10 px-4 py-3 text-sm text-coral-300">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row">
          <button type="button" onClick={handleClose} disabled={busy} className="btn-ghost flex-1">
            No, stay as it is
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-coral-500 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-coral-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Trash2 size={16} />
            {busy ? 'Deleting account…' : 'Yes, delete account'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function Footer() {
  const setPage = useApp((s) => s.setPage);
  const resetDemo = useApp((s) => s.resetDemo);
  const backend = useApp((s) => s.backend);
  const currentUser = useApp((s) => s.currentUser());
  const logout = useApp((s) => s.logout);

  const exploreItems = navItemsForRole(currentUser?.role);

  return (
    <footer className="relative mt-8 border-t border-white/[0.06] bg-base-900/70">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/45 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo size={40} showTagline />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-400">
              The OTP-verified hyperlocal network for Vadodara. Customers find trusted neighbourhood help, vendors
              get discovered with a Google Maps address, and local influencers collaborate directly — with zero
              commission.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="chip border border-teal-300/25 bg-teal-400/10 text-teal-200">
                <Users size={11} /> 3 verified roles
              </span>
              <span className="chip border border-brand-500/25 bg-brand-500/10 text-brand-200">
                <Sparkles size={11} /> 0% commission
              </span>
            </div>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-300">Your workspace</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-400">
              {exploreItems.map(({ id, label }) => (
                <li key={id}>
                  <button onClick={() => setPage(id)} className="inline-flex items-center gap-1 transition-colors hover:text-brand-300">
                    {label}
                    <ArrowUpRight size={12} />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-300">Your account</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-400">
              <li>
                <button onClick={() => setPage('profile')} className="transition-colors hover:text-brand-300">
                  Profile &amp; photo
                </button>
              </li>
              <li>
                <button onClick={() => setPage('dashboard')} className="transition-colors hover:text-brand-300">
                  Role dashboard
                </button>
              </li>
              <li>
                <button onClick={logout} className="transition-colors hover:text-brand-300">
                  Log out
                </button>
              </li>
              <li>
                <button onClick={() => setPage('profile')} className="transition-colors hover:text-brand-300">
                  Delete account (in Profile)
                </button>
              </li>
              {backend === 'local' && (
                <li>
                  <button onClick={resetDemo} className="transition-colors hover:text-coral-300">
                    Reset local demo data
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-300">Built for trust</p>
            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-ink-400">
                <ShieldIcon />
                <span>Mobile OTP is mandatory. No registration, no login.</span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-ink-400">
                <Store size={15} className="mt-0.5 shrink-0 text-brand-300" />
                <span>One mobile number holds one role — Customer, Vendor or Influencer.</span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-ink-400">
                {backend === 'supabase' ? (
                  <Cloud size={15} className="mt-0.5 shrink-0 text-teal-300" />
                ) : (
                  <HardDrive size={15} className="mt-0.5 shrink-0 text-ink-400" />
                )}
                <span>
                  {backend === 'supabase'
                    ? 'Supabase connected — accounts, vendors and collabs sync to the cloud.'
                    : 'Local demo storage active. Run the Supabase migration to switch on cloud sync.'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-base-700/60 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center">
          <p>© 2026 CollabLocal · Made for the neighbourhoods of Vadodara.</p>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-base-700 bg-base-850 px-2.5 py-1 text-[11px] font-semibold">
              {backend === 'supabase' ? (
                <>
                  <Cloud size={11} className="text-teal-300" /> Supabase cloud
                </>
              ) : (
                <>
                  <HardDrive size={11} className="text-brand-300" /> Local demo mode
                </>
              )}
            </span>
            {currentUser && <span>Signed in · {ROLE_LABELS[currentUser.role]}</span>}
            <span>PU Digital Hackathon 2.0 · PS-15</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function ShieldIcon() {
  return <LogoMark size={16} className="mt-0.5 !drop-shadow-none" />;
}
