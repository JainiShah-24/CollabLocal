import { ArrowRight, Check, Crown, Sparkles, Store, Users } from 'lucide-react';
import { useApp } from '@/lib/store';
import type { CreatorPlan, VendorPlan } from '@/lib/types';

interface PlanCard {
  id: string;
  name: string;
  price: string;
  cadence: string;
  blurb: string;
  features: string[];
  cta: string;
  active: boolean;
  recommended?: boolean;
  tone: 'brand' | 'accent' | 'coral' | 'teal';
  icon: typeof Store;
  onSelect: () => void;
}

function PlanGrid({ plans }: { plans: PlanCard[] }) {
  // Customer has exactly two plans: centre them as a balanced 2-column row.
  // Three-plan role grids keep three columns.
  const gridClass =
    plans.length === 2
      ? 'mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2'
      : 'mt-10 grid gap-6 lg:grid-cols-3';

  return (
    <div className={gridClass}>
      {plans.map((plan) => {
        const Icon = plan.icon;
        const toneText =
          plan.tone === 'accent'
            ? 'text-accent-300'
            : plan.tone === 'coral'
              ? 'text-coral-300'
              : plan.tone === 'teal'
                ? 'text-teal-300'
                : 'text-brand-300';
        const checkTone =
          plan.tone === 'accent'
            ? 'text-accent-400'
            : plan.tone === 'coral'
              ? 'text-coral-300'
              : plan.tone === 'teal'
                ? 'text-teal-300'
                : 'text-brand-400';
        return (
          <div
            key={plan.id}
            className={`card flex flex-col p-7 ${
              plan.recommended
                ? 'border-accent-400/50 bg-gradient-to-b from-accent-500/10 to-base-850'
                : ''
            }`}
          >
            {/* Badges sit in normal flow so "Active"/"Recommended" can never overlap the plan title. */}
            <div className="flex min-h-7 items-start justify-between gap-3">
              <div className={`flex items-center gap-2 ${toneText}`}>
                <Icon size={18} />
                <span className="text-xs font-bold uppercase tracking-wider">{plan.name}</span>
              </div>
              {plan.recommended ? (
                <span className="chip shrink-0 bg-accent-400 font-bold text-base-950">Recommended</span>
              ) : plan.active ? (
                <span className="chip shrink-0 border border-teal-300/30 bg-teal-400/15 font-bold text-teal-200">
                  Active
                </span>
              ) : null}
            </div>
            <p className="mt-4 font-display text-4xl font-semibold text-ink-50">
              {plan.price} <span className="text-sm font-normal text-ink-500">{plan.cadence}</span>
            </p>
            <p className={`mt-2 text-sm ${plan.recommended ? 'text-ink-300' : 'text-ink-500'}`}>{plan.blurb}</p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink-300">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check size={15} className={`mt-0.5 shrink-0 ${checkTone}`} /> {feature}
                </li>
              ))}
            </ul>
            <button
              onClick={plan.onSelect}
              disabled={plan.active}
              className={`${plan.recommended ? 'btn-primary' : 'btn-ghost'} mt-6 w-full disabled:cursor-default disabled:opacity-70`}
            >
              {plan.active ? (
                <>
                  <Check size={15} /> Current plan
                </>
              ) : (
                <>
                  {plan.cta} <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function PricingPage() {
  const currentUser = useApp((s) => s.currentUser());
  const vendors = useApp((s) => s.vendors);
  const creators = useApp((s) => s.creators);
  const upgradeVendorPlan = useApp((s) => s.upgradeVendorPlan);
  const upgradeCreatorPlan = useApp((s) => s.upgradeCreatorPlan);
  const setConsumerPass = useApp((s) => s.setConsumerPass);
  const setPage = useApp((s) => s.setPage);

  const role = currentUser?.role ?? 'consumer';
  const myVendor =
    vendors.find((v) => v.id === currentUser?.vendorId) ??
    vendors.find((v) => v.ownerUserId === currentUser?.id);
  const myCreator =
    creators.find((c) => c.id === currentUser?.creatorId) ??
    creators.find((c) => c.ownerUserId === currentUser?.id);

  /* ---------------------------- Customer ---------------------------- */
  if (role === 'consumer') {
    const passActive = Boolean(currentUser?.consumerPass);
    const customerPlans: PlanCard[] = [
      {
        id: 'free-browse',
        name: 'Free Browse · Pay per unlock',
        price: '₹0',
        cadence: '/ month',
        blurb: 'Browse every local vendor, landmark, photo, review and offer for free. Your 1st contact unlock is free, then ₹9 per additional contact.',
        features: [
          'Full Local Vendor listing access',
          'Photos, reviews, offers & map locations',
          '1st direct contact unlock free',
          'Then ₹9 per contact unlock — no subscription',
        ],
        cta: 'Switch to Pay-per-unlock',
        active: !passActive,
        tone: 'brand',
        icon: Users,
        onSelect: () => setConsumerPass(false),
      },
      {
        id: 'customer-pass',
        name: 'Customer Direct Contact Pass',
        price: '₹29',
        cadence: '/ month',
        blurb: 'Unlimited direct phone & WhatsApp access to every local vendor in Vadodara — zero commission on what you buy.',
        features: [
          'Unlimited direct contact unlocks',
          'One-tap call & WhatsApp to any vendor',
          'Save favourites and revisit anytime',
          'Cancel or switch back anytime (simulated)',
        ],
        cta: 'Activate Customer Pass · ₹29/mo',
        active: passActive,
        recommended: true,
        tone: 'accent',
        icon: Crown,
        onSelect: () => {
          setConsumerPass(true);
          setPage('discover');
        },
      },
    ];

    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 animate-fade-in">
        <div className="mx-auto max-w-2xl text-center">
          <p className="section-label">Customer Plans</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50 sm:text-4xl">
            Browse free. Unlock direct contacts only when you need them.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">
            Switch between pay-per-unlock and the unlimited Customer Pass anytime. Plan activations are simulated in
            this build — no real payment is collected.
          </p>
        </div>
        <PlanGrid plans={customerPlans} />
        <p className="mt-6 text-center text-xs text-ink-500">
          Customer plans only — vendor and influencer plans are not shown for your role.
        </p>
      </div>
    );
  }

  /* ---------------------------- Influencer --------------------------- */
  if (role === 'creator') {
    if (!myCreator) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <div className="card p-8 text-center">
            <Sparkles size={26} className="mx-auto text-coral-300" />
            <h1 className="mt-3 font-display text-2xl font-bold text-ink-50">Publish your influencer profile first</h1>
            <p className="mt-2 text-sm text-ink-500">Influencer plans unlock after your creator profile is live.</p>
            <button onClick={() => setPage('onboarding')} className="btn-primary mt-5">
              Complete registration
            </button>
          </div>
        </div>
      );
    }

    const currentPlan: CreatorPlan = myCreator.plan ?? 'starter';
    const creatorPlans: PlanCard[] = [
      {
        id: 'starter',
        name: 'Rising Creator',
        price: '₹0',
        cadence: '/ forever',
        blurb: 'Everything a new Vadodara creator needs to get discovered by local vendors and start collaborating.',
        features: [
          'Public influencer profile on the vendor directory',
          'Receive collaboration requests from Local Vendors',
          'Accept requests, complete collabs & collect mutual reviews',
          'Instagram handle + optional Facebook / YouTube links',
        ],
        cta: 'Switch to Rising Creator',
        active: currentPlan === 'starter',
        tone: 'coral',
        icon: Sparkles,
        onSelect: () => upgradeCreatorPlan(myCreator.id, 'starter'),
      },
      {
        id: 'creator_pro',
        name: 'Creator Pro',
        price: '₹149',
        cadence: '/ month',
        blurb: 'For active local creators who want priority matching and richer profile insights.',
        features: [
          'Everything in Rising Creator',
          'Priority in vendor niche-match suggestions',
          'Verified Pro badge and analytics on profile views',
          'Custom niche highlight & unlimited social links',
          'Always 0% commission on brand deals',
        ],
        cta: 'Activate Creator Pro · ₹149/mo',
        active: currentPlan === 'creator_pro',
        recommended: true,
        tone: 'accent',
        icon: Crown,
        onSelect: () => upgradeCreatorPlan(myCreator.id, 'creator_pro'),
      },
      {
        id: 'campaign',
        name: 'Campaign Studio',
        price: '₹599',
        cadence: '/ month',
        blurb: 'Portfolio analytics and campaign tools for creators running multi-vendor series.',
        features: [
          'Everything in Creator Pro',
          'Multi-vendor campaign briefs & tracking',
          'Pinned locality spotlight placement',
          'Advanced reach & engagement insights',
          'Dedicated creator support',
        ],
        cta: 'Activate Campaign Studio · ₹599/mo',
        active: currentPlan === 'campaign',
        tone: 'brand',
        icon: Store,
        onSelect: () => upgradeCreatorPlan(myCreator.id, 'campaign'),
      },
    ];

    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 animate-fade-in">
        <div className="mx-auto max-w-2xl text-center">
          <p className="section-label text-coral-300">Influencer Plans</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50 sm:text-4xl">
            Grow your local reach. Keep 100% of your collab deals.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">
            Plans made only for influencers — CollabLocal never takes commission on vendor collaborations. Activations
            are simulated in this build; no real payment is collected.
          </p>
        </div>
        <PlanGrid plans={creatorPlans} />
        <p className="mt-6 text-center text-xs text-ink-500">
          Influencer plans only — customer and vendor plans are not shown for your role.
        </p>
      </div>
    );
  }

  /* ---------------------------- Vendor ------------------------------- */
  if (!myVendor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="card p-8 text-center">
          <Store size={26} className="mx-auto text-brand-300" />
          <h1 className="mt-3 font-display text-2xl font-bold text-ink-50">Publish your vendor listing first</h1>
          <p className="mt-2 text-sm text-ink-500">Vendor plans unlock after your business profile is live.</p>
          <button onClick={() => setPage('onboarding')} className="btn-primary mt-5">
            Complete registration
          </button>
        </div>
      </div>
    );
  }

  const currentVendorPlan: VendorPlan = myVendor.plan ?? 'free';
  const vendorPlans: PlanCard[] = [
    {
      id: 'free',
      name: 'Community Basic',
      price: '₹0',
      cadence: '/ forever',
      blurb: 'Designed so every informal cart, cobbler, tailor and home artist enters the digital economy.',
      features: [
        'Digital profile without a formal shop name',
        'Discoverable by locality & category',
        'Receive consumer enquiries & creator requests',
        'Collect verified customer & creator reviews',
      ],
      cta: 'Switch to Community Basic',
      active: currentVendorPlan === 'free',
      tone: 'brand',
      icon: Store,
      onSelect: () => upgradeVendorPlan(myVendor.id, 'free'),
    },
    {
      id: 'plus',
      name: 'Vendor Plus',
      price: '₹99',
      cadence: '/ month',
      blurb: 'For established shops & ambitious local vendors wanting higher reach and insights.',
      features: [
        'Everything in Community Basic',
        'Unlimited special local offers & deal tags',
        'Weekly view, unlock & enquiry analytics',
        'Priority creator-matching recommendations',
        '★ Plus badge on search cards',
      ],
      cta: 'Activate Vendor Plus · ₹99/mo',
      active: currentVendorPlan === 'plus',
      recommended: true,
      tone: 'accent',
      icon: Crown,
      onSelect: () => upgradeVendorPlan(myVendor.id, 'plus'),
    },
    {
      id: 'growth',
      name: 'Business Growth',
      price: '₹499',
      cadence: '/ month',
      blurb: 'For multi-staff boutiques, jewellers and regional brands running creator campaigns.',
      features: [
        'Clearly labelled Sponsored Locality Placement',
        'Bulk creator brief & campaign tracking tools',
        'Multi-photo storefront & catalog showcase',
        'Dedicated Vadodara onboarding support',
      ],
      cta: 'Activate Growth Plan · ₹499/mo',
      active: currentVendorPlan === 'growth',
      tone: 'coral',
      icon: Sparkles,
      onSelect: () => upgradeVendorPlan(myVendor.id, 'growth'),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 animate-fade-in">
      <div className="mx-auto max-w-2xl text-center">
        <p className="section-label">Vendor Plans</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50 sm:text-4xl">
          Free discovery for street vendors. Optional tools for growth.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          CollabLocal never charges a roadside flower or vegetable seller just to appear online, and takes{' '}
          <strong className="text-ink-300">0% commission</strong> on sales or creator collaborations. Plan activations
          are simulated in this build — no real payment is collected.
        </p>
      </div>
      <PlanGrid plans={vendorPlans} />
      <p className="mt-6 text-center text-xs text-ink-500">
        Vendor plans only — customer and influencer plans are not shown for your role.
      </p>
    </div>
  );
}
