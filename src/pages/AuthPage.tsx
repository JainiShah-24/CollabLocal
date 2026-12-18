import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Cloud,
  HardDrive,
  KeyRound,
  LockKeyhole,
  MapPin,
  MessageSquareText,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { AREAS, ROLE_LABELS, type UserRole } from '@/lib/types';
import { maskPhone, normalizePhone, routeForAccount } from '@/lib/phone';
import { Logo } from '@/components/Logo';

interface RoleOption {
  id: UserRole;
  title: string;
  subtitle: string;
  bullets: string[];
  icon: LucideIcon;
  active: string;
  iconWrap: string;
  dot: string;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'consumer',
    title: 'Customer',
    subtitle: 'Find trusted local help & offers',
    bullets: ['Discover vendors near you', 'Unlock direct contacts', 'Save your favourites'],
    icon: UserRound,
    active: 'border-[#f9601c] bg-[#fff3ea] shadow-[0_16px_30px_-22px_rgba(249,96,28,0.8)]',
    iconWrap: 'bg-[#ffe1cf] text-[#c4440a]',
    dot: 'bg-[#f9601c]',
  },
  {
    id: 'vendor',
    title: 'Local Vendor',
    subtitle: 'Put your cart, shop or skill on the map',
    bullets: ['Add your Google Maps address', 'Publish offers & timings', 'Invite local influencers'],
    icon: Store,
    active: 'border-[#16b68f] bg-[#e9fbf5] shadow-[0_16px_30px_-22px_rgba(22,182,143,0.8)]',
    iconWrap: 'bg-[#c9f7e8] text-[#0b7a5e]',
    dot: 'bg-[#16b68f]',
  },
  {
    id: 'creator',
    title: 'Influencer',
    subtitle: 'Collaborate with neighbourhood brands',
    bullets: ['Show your Instagram reach', 'Receive collab requests', 'Build mutual ratings'],
    icon: Sparkles,
    active: 'border-[#f43f6d] bg-[#fff0f4] shadow-[0_16px_30px_-22px_rgba(244,63,109,0.75)]',
    iconWrap: 'bg-[#ffd7e1] text-[#c11f4b]',
    dot: 'bg-[#f43f6d]',
  },
];

function OtpBoxes({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!disabled) refs.current[Math.min(value.length, 5)]?.focus();
  }, [value.length, disabled]);

  const setDigit = (index: number, digit: string) => {
    const next = value.padEnd(6, ' ').split('');
    next[index] = digit || ' ';
    onChange(next.join('').replace(/\s/g, '').slice(0, 6));
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
      {Array.from({ length: 6 }).map((_, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          aria-label={`OTP digit ${index + 1}`}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          disabled={disabled}
          value={value[index] ?? ''}
          onChange={(event) => {
            const raw = event.target.value.replace(/\D/g, '');
            if (!raw) {
              setDigit(index, '');
              return;
            }
            if (raw.length > 1) {
              onChange((value.slice(0, index) + raw).slice(0, 6));
              return;
            }
            setDigit(index, raw);
            if (index < 5) refs.current[index + 1]?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !value[index] && index > 0) {
              onChange(value.slice(0, index - 1));
              refs.current[index - 1]?.focus();
            }
            if (event.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
            if (event.key === 'ArrowRight' && index < 5) refs.current[index + 1]?.focus();
          }}
          onPaste={(event) => {
            event.preventDefault();
            const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
            if (pasted) onChange(pasted);
          }}
          className="h-14 w-full rounded-2xl border-2 border-[#0a1f1a]/10 bg-white text-center font-mono text-2xl font-bold text-[#0a1f1a] shadow-[0_8px_20px_-16px_rgba(5,19,15,0.4)] transition-all placeholder:text-[#9ba8a2] focus:border-[#f9601c] focus:outline-none focus:ring-4 focus:ring-[#f9601c]/15 sm:h-16"
          placeholder="•"
        />
      ))}
    </div>
  );
}

export function AuthPage() {
  const authModal = useApp((s) => s.authModal);
  const requestOtp = useApp((s) => s.requestOtp);
  const verifyOtp = useApp((s) => s.verifyOtp);
  const setPage = useApp((s) => s.setPage);
  const backend = useApp((s) => s.backend);
  const vendors = useApp((s) => s.vendors);
  const creators = useApp((s) => s.creators);

  const [mode, setMode] = useState<'login' | 'signup'>(authModal.mode);
  const [role, setRole] = useState<UserRole>(authModal.role);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState<string>(AREAS[0]);
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [challengeId, setChallengeId] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (authModal.open) {
      setMode(authModal.mode);
      setRole(authModal.role);
      setStep('details');
      setChallengeId('');
      setDevOtp('');
      setOtp('');
      setError(null);
      setNotice(null);
      setBusy(false);
      setResendIn(0);
    }
  }, [authModal.open, authModal.mode, authModal.role]);

  useEffect(() => {
    if (step !== 'otp' || resendIn <= 0) return;
    const timer = window.setInterval(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [step, resendIn]);

  const selectedRole = useMemo(() => ROLE_OPTIONS.find((option) => option.id === role) ?? ROLE_OPTIONS[0], [role]);
  const SelectedRoleIcon = selectedRole.icon;

  const profileImages = useMemo(
    () => [...vendors.slice(0, 2), ...creators.slice(0, 2)].map((item) => item.image).filter(Boolean),
    [vendors, creators],
  );

  const switchMode = (next: 'signup' | 'login') => {
    setMode(next);
    setStep('details');
    setError(null);
    setNotice(null);
    setOtp('');
  };

  const sendCode = async () => {
    setError(null);
    setNotice(null);
    const normalised = normalizePhone(phone);
    if (normalised.length !== 10) {
      setError('Enter your 10-digit mobile number (without +91).');
      return;
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    setBusy(true);
    const result = await requestOtp({
      mode,
      phone: normalised,
      name: mode === 'signup' ? name.trim() : undefined,
      role: mode === 'signup' ? role : undefined,
      area: mode === 'signup' ? area : undefined,
    });
    setBusy(false);
    if (!result.ok || !result.challengeId) {
      setError(result.error ?? 'Could not send the OTP. Please try again.');
      return;
    }
    setChallengeId(result.challengeId);
    setDevOtp(result.devOtp ?? '');
    setOtp('');
    setStep('otp');
    setResendIn(30);
  };

  const resendCode = async () => {
    if (resendIn > 0 || busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await requestOtp({
      mode,
      phone: normalizePhone(phone),
      name: mode === 'signup' ? name.trim() : undefined,
      role: mode === 'signup' ? role : undefined,
      area: mode === 'signup' ? area : undefined,
    });
    setBusy(false);
    if (!result.ok || !result.challengeId) {
      setError(result.error ?? 'Could not resend the OTP. Please try again.');
      return;
    }
    setChallengeId(result.challengeId);
    setDevOtp(result.devOtp ?? '');
    setOtp('');
    setResendIn(30);
    setNotice('A fresh OTP has been generated.');
  };

  const confirmOtp = async () => {
    setError(null);
    if (otp.length !== 6) {
      setError('Enter the complete 6-digit OTP.');
      return;
    }
    setBusy(true);
    const result = await verifyOtp(challengeId, otp);
    setBusy(false);
    if (!result.ok || !result.account) {
      setError(result.error ?? 'Could not verify the OTP. Please try again.');
      return;
    }
    setPage(routeForAccount(result.account));
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#f7f2e6] text-[#0a1f1a] lg:grid lg:grid-cols-[1.04fr_0.96fr]">
      {/* ------------------------------------------------------------ */}
      {/* Brand story panel                                             */}
      {/* ------------------------------------------------------------ */}
      <aside className="relative isolate flex flex-col justify-between overflow-hidden bg-[#061611] px-6 pb-8 pt-7 text-ink-50 sm:px-10 lg:min-h-screen lg:px-14 lg:pb-10 lg:pt-10 xl:px-20">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="absolute -left-28 -top-28 h-[28rem] w-[28rem] rounded-full bg-brand-500/25 blur-[110px]" />
          <div className="absolute -right-24 top-1/4 h-[24rem] w-[24rem] rounded-full bg-[#f43f6d]/15 blur-[110px]" />
          <div className="absolute bottom-[-10rem] left-1/4 h-[26rem] w-[26rem] rounded-full bg-teal-400/15 blur-[110px]" />
          <div className="dot-grid absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />
          <div className="absolute right-[-7rem] top-24 hidden h-72 w-72 rounded-full border border-white/[0.07] lg:block" />
          <div className="absolute right-[-3rem] top-40 hidden h-72 w-72 rounded-full border border-white/[0.05] lg:block" />
        </div>

        <div className="flex items-center justify-between gap-4">
          <Logo size={42} />
          <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-300 backdrop-blur-md sm:inline-flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-300 opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal-300" />
            </span>
            Vadodara · Gujarat
          </span>
        </div>

        <div className="mt-10 max-w-2xl lg:mt-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-brand-500/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-brand-200">
            <ShieldCheck size={13} /> Your neighbourhood, verified
          </p>
          <h1 className="mt-6 font-display text-[2.65rem] font-extrabold leading-[0.98] tracking-[-0.045em] text-ink-50 sm:text-6xl xl:text-[4.4rem]">
            Your whole neighbourhood, gathered in{' '}
            <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.01em] text-accent-300">
              one place.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-ink-300 sm:text-base">
            Find the florist everyone trusts, the plumber who actually turns up, and the chai stall worth crossing
            town for. Or introduce your own shop to the people right next door.
          </p>

          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {[
              { value: '3', label: 'verified member roles', tone: 'text-brand-300' },
              { value: '0%', label: 'commission on local deals', tone: 'text-teal-300' },
              { value: '100%', label: 'OTP-registered access', tone: 'text-accent-300' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3.5 py-4 backdrop-blur-md sm:px-4"
              >
                <p className={`font-display text-2xl font-extrabold tracking-tight sm:text-3xl ${stat.tone}`}>
                  {stat.value}
                </p>
                <p className="mt-1 text-[10px] font-semibold leading-snug text-ink-400 sm:text-[11px]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 hidden max-w-xl lg:block">
          <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-4 backdrop-blur-md">
            <div className="flex -space-x-2.5">
              {profileImages.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt=""
                  className="h-10 w-10 rounded-full border-2 border-[#0a211b] object-cover"
                  loading="lazy"
                />
              ))}
              <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0a211b] bg-brand-400 text-[11px] font-extrabold text-white">
                +9
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink-50">Real people. Real shops. Real streets.</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-400">
                Every account is tied to a verified mobile number — one person, one role, zero throwaway logins.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------------------ */}
      {/* Auth panel                                                    */}
      {/* ------------------------------------------------------------ */}
      <main className="relative flex min-h-[60vh] items-center justify-center overflow-hidden px-4 py-10 sm:px-8 lg:min-h-screen lg:px-10 xl:px-16">
        <div className="dot-grid-dark pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />
        <div className="pointer-events-none absolute -right-24 bottom-[-6rem] h-80 w-80 rounded-full bg-[#ffce3d]/25 blur-[100px]" />
        <div className="pointer-events-none absolute -left-24 top-[-4rem] h-72 w-72 rounded-full bg-[#f9601c]/10 blur-[100px]" />

        <div className="relative w-full max-w-[540px] animate-fade-up">
          <div className="mb-6 flex items-center justify-between gap-3 lg:hidden">
            <Logo size={36} className="[&_span]:!text-[#0a1f1a]" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0a1f1a]/10 bg-white/70 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#3d534b]">
              {backend === 'supabase' ? <Cloud size={11} /> : <HardDrive size={11} />}
              {backend === 'supabase' ? 'Cloud synced' : 'Local demo'}
            </span>
          </div>

          <div className="rounded-[2rem] border border-[#0a1f1a]/[0.08] bg-white/85 p-6 shadow-[0_36px_90px_-48px_rgba(5,19,15,0.55)] backdrop-blur-xl sm:p-8">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#c4440a]">
                  <LockKeyhole size={12} /> Registration-first access
                </p>
                <h2 className="mt-2 font-display text-[1.85rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-[#0a1f1a] sm:text-[2.15rem]">
                  {step === 'otp' ? (
                    'Check your messages.'
                  ) : mode === 'signup' ? (
                    <>
                      Join your <span className="text-[#f9601c]">neighbourhood.</span>
                    </>
                  ) : (
                    'Welcome back.'
                  )}
                </h2>
                <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-[#53665f]">
                  {step === 'otp'
                    ? 'Enter the 6-digit code to verify your mobile number and finish signing in.'
                    : mode === 'signup'
                      ? 'Create your verified account in under two minutes. Pick your role, add your details, verify your mobile.'
                      : 'Only numbers that have completed registration can log in. No registration? Create an account first.'}
                </p>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-[#0a1f1a]/10 bg-[#f7f2e6] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#3d534b] sm:inline-flex">
                <ShieldCheck size={12} className="text-[#0b8a6b]" /> OTP secured
              </span>
            </div>

            {/* Step rail */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-extrabold ${
                    step === 'details'
                      ? 'border-transparent bg-[#0a1f1a] text-white'
                      : 'border-[#16b68f] bg-[#e9fbf5] text-[#0b7a5e]'
                  }`}
                >
                  {step === 'otp' ? <CheckCircle2 size={14} /> : '1'}
                </span>
                <span className={step === 'details' ? 'text-[#0a1f1a]' : 'text-[#7b8c85]'}>
                  {mode === 'signup' ? 'Your details' : 'Mobile number'}
                </span>
              </div>
              <div className="h-px flex-1 bg-[#0a1f1a]/10" />
              <div className="flex items-center gap-2 text-xs font-bold">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-extrabold ${
                    step === 'otp'
                      ? 'border-transparent bg-[#0a1f1a] text-white'
                      : 'border-[#0a1f1a]/15 text-[#7b8c85]'
                  }`}
                >
                  2
                </span>
                <span className={step === 'otp' ? 'text-[#0a1f1a]' : 'text-[#7b8c85]'}>Verify OTP</span>
              </div>
            </div>

            {step === 'details' ? (
              <div className="mt-6">
                {/* Register / Login switch */}
                <div className="grid grid-cols-2 rounded-2xl border border-[#0a1f1a]/10 bg-[#f1ebdd] p-1.5">
                  {(['signup', 'login'] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => switchMode(item)}
                      className={`rounded-xl py-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] transition-all ${
                        mode === item
                          ? 'bg-[#0a1f1a] text-white shadow-[0_10px_24px_-14px_rgba(5,19,15,0.8)]'
                          : 'text-[#53665f] hover:text-[#0a1f1a]'
                      }`}
                    >
                      {item === 'signup' ? 'Register' : 'Log in'}
                    </button>
                  ))}
                </div>

                {mode === 'signup' ? (
                  <>
                    <div className="mt-5 flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#53665f]">
                        Register as
                      </p>
                      <span className="text-[11px] font-semibold text-[#7b8c85]">Pick one role</span>
                    </div>
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Choose registration type">
                      {ROLE_OPTIONS.map((option) => {
                        const Icon = option.icon;
                        const active = role === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              setRole(option.id);
                              setError(null);
                            }}
                            className={`group relative rounded-2xl border-2 p-3 text-left transition-all duration-200 ${
                              active
                                ? option.active
                                : 'border-[#0a1f1a]/[0.08] bg-white/70 hover:border-[#0a1f1a]/20 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${option.iconWrap}`}>
                                <Icon size={18} />
                              </span>
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors ${
                                  active ? 'border-transparent bg-[#0a1f1a]' : 'border-[#0a1f1a]/15'
                                }`}
                              >
                                {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                              </span>
                            </div>
                            <p className="mt-2.5 text-[13px] font-extrabold text-[#0a1f1a]">{option.title}</p>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#5f726b]">{option.subtitle}</p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected role summary */}
                    <div className="mt-3.5 flex items-start gap-3 rounded-2xl border border-[#0a1f1a]/[0.07] bg-[#f7f2e6]/80 px-3.5 py-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0a1f1a] shadow-sm">
                        <SelectedRoleIcon size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-extrabold text-[#0a1f1a]">
                          Joining as {ROLE_LABELS[role]}
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#53665f]">
                            <span className={`h-1.5 w-1.5 rounded-full ${selectedRole.dot}`} />
                            One role per number
                          </span>
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#53665f]">
                          {selectedRole.bullets.join(' · ')}
                        </p>
                        {role !== 'consumer' && (
                          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#9a430f]">
                            <MessageSquareText size={13} className="mt-0.5 shrink-0" />
                            <span>
                              After OTP you&apos;ll complete the{' '}
                              <strong className="font-bold">
                                {role === 'vendor'
                                  ? 'Local Vendor form with your Google Maps address'
                                  : 'Influencer profile form'}
                              </strong>
                              . Your workspace unlocks once it&apos;s published.
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#0a1f1a]/[0.07] bg-[#f7f2e6]/80 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0a1f1a] shadow-sm">
                      <KeyRound size={18} />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#0a1f1a]">Only registered members can log in</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#53665f]">
                        Enter the mobile number you registered with. We&apos;ll detect your role automatically — and
                        if the number isn&apos;t registered yet, we&apos;ll ask you to create an account first.
                      </p>
                    </div>
                  </div>
                )}

                {/* Fields */}
                {mode === 'signup' && (
                  <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#53665f]"
                      >
                        <UserRound size={12} /> Full name
                      </label>
                      <input
                        id="auth-name"
                        className="mt-2 w-full rounded-xl border-2 border-[#0a1f1a]/10 bg-white px-4 py-3 text-sm text-[#0a1f1a] placeholder:text-[#93a29c] transition-all focus:border-[#f9601c] focus:outline-none focus:ring-4 focus:ring-[#f9601c]/12"
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);
                          setError(null);
                        }}
                        placeholder={
                          role === 'vendor'
                            ? 'e.g. Rameshbhai Patel'
                            : role === 'creator'
                              ? 'e.g. Ishita Trivedi'
                              : 'e.g. Priya Mehta'
                        }
                        autoComplete="name"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-area"
                        className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#53665f]"
                      >
                        <MapPin size={12} /> Your locality
                      </label>
                      <select
                        id="auth-area"
                        className="mt-2 w-full rounded-xl border-2 border-[#0a1f1a]/10 bg-white px-4 py-3 text-sm text-[#0a1f1a] transition-all focus:border-[#f9601c] focus:outline-none focus:ring-4 focus:ring-[#f9601c]/12"
                        value={area}
                        onChange={(event) => setArea(event.target.value)}
                      >
                        {AREAS.map((item) => (
                          <option key={item} value={item}>
                            {item}, Vadodara
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <label
                    htmlFor="auth-phone"
                    className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#53665f]"
                  >
                    <Phone size={12} /> Mobile number for OTP
                  </label>
                  <div className="mt-2 flex items-stretch overflow-hidden rounded-xl border-2 border-[#0a1f1a]/10 bg-white transition-all focus-within:border-[#f9601c] focus-within:ring-4 focus-within:ring-[#f9601c]/12">
                    <span className="flex items-center border-r border-[#0a1f1a]/10 bg-[#f7f2e6] px-4 text-sm font-extrabold text-[#0a1f1a]">
                      +91
                    </span>
                    <input
                      id="auth-phone"
                      className="w-full bg-transparent px-4 py-3 text-sm tracking-wide text-[#0a1f1a] placeholder:text-[#93a29c] focus:outline-none"
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value.replace(/\D/g, '').slice(0, 10));
                        setError(null);
                      }}
                      placeholder="98250 12345"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !busy) void sendCode();
                      }}
                    />
                    <span className="hidden items-center pr-4 text-[11px] font-semibold text-[#7b8c85] sm:flex">
                      10 digits
                    </span>
                  </div>
                </div>

                {error && (
                  <div className="mt-4 rounded-2xl border border-[#f43f6d]/25 bg-[#fff0f4] px-4 py-3 text-xs leading-relaxed text-[#b3234a]">
                    <p className="font-semibold">{error}</p>
                    {mode === 'login' && error.toLowerCase().includes('register') && (
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="mt-2 font-extrabold text-[#9a430f] underline-offset-2 hover:underline"
                      >
                        Create your free registration instead →
                      </button>
                    )}
                    {mode === 'signup' && error.toLowerCase().includes('already registered') && (
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="mt-2 font-extrabold text-[#9a430f] underline-offset-2 hover:underline"
                      >
                        Go to log in instead →
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void sendCode()}
                  disabled={busy}
                  className="btn-primary mt-5 w-full !rounded-2xl !py-3.5 !text-[15px]"
                >
                  {busy ? (
                    'Generating secure OTP…'
                  ) : (
                    <>
                      {mode === 'signup' ? `Send OTP & register as ${ROLE_LABELS[role]}` : 'Send login OTP'}
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

                <p className="mt-3 text-center text-[11px] leading-relaxed text-[#7b8c85]">
                  By continuing you agree to CollabLocal&apos;s fair-use policy. We only use your number for verification
                  and account recovery.
                </p>
              </div>
            ) : (
              <div className="mt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0a1f1a]/10 bg-[#f7f2e6] px-3 py-1.5 text-xs font-bold text-[#0a1f1a]">
                    <Phone size={12} /> {maskPhone(phone)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                      mode === 'signup'
                        ? 'border-[#f9601c]/25 bg-[#fff3ea] text-[#9a430f]'
                        : 'border-[#16b68f]/25 bg-[#e9fbf5] text-[#0b7a5e]'
                    }`}
                  >
                    {mode === 'signup' ? `New ${ROLE_LABELS[role]} registration` : 'Existing member login'}
                  </span>
                  {mode === 'signup' && name.trim() && (
                    <span className="rounded-full border border-[#0a1f1a]/10 bg-white px-3 py-1.5 text-xs font-bold text-[#3d534b]">
                      {name.trim()}
                    </span>
                  )}
                </div>

                {/* Demo SMS — dark card on cream */}
                <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#061611] p-4 text-ink-50 sm:p-5">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-brand-500/25 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-teal-400/15 blur-3xl" />
                  <div className="relative flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300">
                        <MessageSquareText size={19} />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink-50">Demo SMS · your one-time password</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-300">
                          {backend === 'supabase'
                            ? 'SMS delivery is in demo mode, so the code is shown here instead of being texted.'
                            : 'Local verification is active. In production this code is delivered by SMS.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOtp(devOtp);
                        setError(null);
                      }}
                      className="rounded-lg border border-accent-300/40 bg-accent-400/10 px-3 py-1.5 text-xs font-extrabold text-accent-200 transition-colors hover:bg-accent-400/20"
                    >
                      Autofill code
                    </button>
                  </div>
                  <div className="relative mt-4 flex flex-wrap items-center gap-2 sm:gap-2.5">
                    {devOtp.split('').map((digit, index) => (
                      <span
                        key={`${digit}-${index}`}
                        className="flex h-11 w-9 items-center justify-center rounded-xl border border-accent-300/25 bg-white/[0.06] font-mono text-lg font-bold text-accent-200 sm:h-12 sm:w-11 sm:text-xl"
                      >
                        {digit}
                      </span>
                    ))}
                    <span className="ml-1 text-[11px] font-semibold text-ink-400">Expires in 5 minutes</span>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#53665f]">
                      <KeyRound size={12} /> Enter 6-digit OTP
                    </label>
                    <span className="text-[11px] font-semibold text-[#7b8c85]">{otp.length}/6 entered</span>
                  </div>
                  <OtpBoxes
                    value={otp}
                    onChange={(next) => {
                      setOtp(next.replace(/\D/g, '').slice(0, 6));
                      setError(null);
                    }}
                    disabled={busy}
                  />
                </div>

                {error && (
                  <div className="mt-4 rounded-2xl border border-[#f43f6d]/25 bg-[#fff0f4] px-4 py-3 text-xs font-semibold leading-relaxed text-[#b3234a]">
                    {error}
                  </div>
                )}
                {notice && !error && (
                  <div className="mt-4 rounded-2xl border border-[#16b68f]/25 bg-[#e9fbf5] px-4 py-3 text-xs font-semibold text-[#0b7a5e]">
                    {notice}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void confirmOtp()}
                  disabled={busy || otp.length !== 6}
                  className="btn-primary mt-5 w-full !rounded-2xl !py-3.5 !text-[15px]"
                >
                  {busy ? 'Verifying…' : mode === 'signup' ? 'Verify & create my account' : 'Verify & log me in'}
                  <CheckCircle2 size={17} />
                </button>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setOtp('');
                      setError(null);
                      setNotice(null);
                    }}
                    className="inline-flex items-center gap-1.5 font-bold text-[#53665f] transition-colors hover:text-[#0a1f1a]"
                  >
                    <ArrowLeft size={13} /> Change number
                  </button>
                  <button
                    type="button"
                    onClick={() => void resendCode()}
                    disabled={resendIn > 0 || busy}
                    className="inline-flex items-center gap-1.5 font-extrabold text-[#c4440a] transition-colors hover:text-[#9a430f] disabled:cursor-not-allowed disabled:text-[#93a29c]"
                  >
                    <RefreshCw size={13} />
                    {resendIn > 0 ? `Resend OTP in 0:${String(resendIn).padStart(2, '0')}` : 'Resend OTP'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Trust strip below the card */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-bold text-[#53665f]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#0b8a6b]" /> OTP-verified entry
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck size={13} className="text-[#c4440a]" /> One number · one role
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole size={13} className="text-[#b3234a]" /> No guest login
            </span>
          </div>
          <p className="mt-3 text-center text-[11px] text-[#7b8c85]">
            Local businesses, creators and neighbours across Vadodara&apos;s 11 localities.
          </p>
        </div>
      </main>
    </div>
  );
}
