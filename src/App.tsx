import { useEffect } from 'react';
import { Header, Footer, ExitDialog } from '@/components/Shell';
import { AuthPage } from '@/pages/AuthPage';
import { DiscoverPage } from '@/pages/DiscoverPage';
import { CreatorsPage } from '@/pages/CreatorsPage';
import { CollabsPage } from '@/pages/CollabsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { PricingPage } from '@/pages/PricingPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { useApp, hydrateFromSupabase, resolvePageForAccount } from '@/lib/store';

export default function App() {
  const page = useApp((s) => s.page);
  const currentUser = useApp((s) => s.currentUser());

  useEffect(() => {
    void hydrateFromSupabase();
  }, []);

  // Auth layer: nothing inside CollabLocal is reachable before registration + OTP.
  // The very first screen is always the registration / login page, and logging out
  // returns straight here — there is no authenticated Home page.
  if (!currentUser) {
    return <AuthPage />;
  }

  // Role window enforcement (also protects against stale persisted pages):
  // incomplete vendor/creator -> onboarding; otherwise only role-allowed pages.
  const effectivePage = resolvePageForAccount(page, currentUser);

  return (
    <>
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-base-950">
        {/* Ambient background */}
        <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-brand-500/[0.09] blur-[110px]" />
          <div className="absolute -right-40 top-24 h-[30rem] w-[30rem] rounded-full bg-coral-500/[0.07] blur-[110px]" />
          <div className="absolute bottom-[-12rem] left-1/3 h-[30rem] w-[30rem] rounded-full bg-teal-400/[0.06] blur-[110px]" />
          <div className="dot-grid absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        </div>

        <div className="relative z-10 flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            {effectivePage === 'discover' && <DiscoverPage />}
            {effectivePage === 'creators' && <CreatorsPage />}
            {effectivePage === 'collabs' && <CollabsPage />}
            {effectivePage === 'dashboard' && <DashboardPage />}
            {effectivePage === 'onboarding' && <OnboardingPage />}
            {effectivePage === 'pricing' && <PricingPage />}
            {effectivePage === 'profile' && <ProfilePage />}
          </main>
          <Footer />
        </div>
      </div>
      <ExitDialog />
    </>
  );
}
