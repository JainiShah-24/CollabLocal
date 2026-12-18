import { useMemo, useState } from 'react';
import {
  Phone,
  Instagram,
  Search,
  SlidersHorizontal,
  X,
  Clock,
  BadgeIndianRupee,
  MessageCircle,
  Star,
  MapPin,
  Tag,
  Lock,
  Unlock,
  Bookmark,
  Handshake,
  Send,
  CheckCircle2,
  Crown,
  ExternalLink,
  Navigation,
  ShieldCheck,
  ArrowLeft,
  LockKeyhole,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { hasActiveCollabWith } from '@/lib/collabs';
import { AREAS, CATEGORIES, CATEGORY_EMOJI, VENDOR_TYPE_LABELS, type CollabType, type Vendor } from '@/lib/types';
import {
  CategoryPill,
  LocationLine,
  Modal,
  PhotoOrFallback,
  StarRating,
  VerificationPill,
  VerifiedBadge,
  ErrorBanner,
  maskPhone,
} from '@/components/ui';
import { buildGoogleMapsEmbedUrl, getVendorAddress, hasVerifiedGoogleAddress } from '@/lib/address';

function PriceTag({ level }: { level: number }) {
  return (
    <span className="text-xs font-bold text-accent-400 tracking-wide">
      {'₹'.repeat(level)}
      <span className="text-base-600">{'₹'.repeat(3 - level)}</span>
    </span>
  );
}

function VendorCard({ vendor, onOpen }: { vendor: Vendor; onOpen: () => void }) {
  const hasOffer = Boolean(vendor.offers && vendor.offers.length > 0);
  const address = getVendorAddress(vendor);
  return (
    <button
      onClick={onOpen}
      className="card group overflow-hidden text-left transition-all duration-200 hover:border-brand-500/50 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-950/40"
    >
      <div className="relative h-44 overflow-hidden">
        <PhotoOrFallback
          src={vendor.image}
          name={vendor.name}
          variant="store"
          className="h-full w-full text-4xl transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-base-950/90 via-base-950/20 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {vendor.informal && (
            <span className="chip bg-teal-400/15 text-teal-200 border border-teal-300/30 backdrop-blur-sm">
              {vendor.vendorType === 'service_provider' ? 'Service Pro' : 'Informal / Cart'}
            </span>
          )}
          {vendor.plus && (
            <span className="chip bg-accent-500/20 text-accent-200 border border-accent-400/30 backdrop-blur-sm">
              ★ Plus
            </span>
          )}
          {hasOffer && (
            <span className="chip bg-brand-500/20 text-brand-200 border border-brand-400/40 backdrop-blur-sm">
              <Tag size={10} /> Offer
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <div>
            <p className="flex items-center gap-1.5 font-bold text-white">
              {vendor.name}
              {vendor.verified && <VerifiedBadge plus={false} />}
            </p>
            <p className="text-xs text-ink-300">{vendor.category}</p>
          </div>
          <span className="chip bg-base-950/75 text-accent-300 backdrop-blur-sm">
            <Star size={11} className="fill-accent-300 text-accent-300" />
            {vendor.rating > 0 ? vendor.rating.toFixed(1) : 'New'}
          </span>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <LocationLine area={vendor.area} city={vendor.city} />
          <PriceTag level={vendor.priceLevel} />
        </div>
        <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-500">
          <MapPin size={13} className="mt-0.5 shrink-0 text-brand-300" />
          <span className="line-clamp-1">{address.address}</span>
        </p>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-400">{vendor.description}</p>
        {hasOffer && vendor.offers?.[0] && (
          <p className="mt-2.5 truncate rounded-lg border border-brand-500/20 bg-brand-500/5 px-2.5 py-1.5 text-xs font-semibold text-brand-300">
            🏷️ {vendor.offers[0].title}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {vendor.tags.slice(0, 3).map((t) => (
            <span key={t} className="chip bg-base-800 text-ink-300">{t}</span>
          ))}
        </div>
      </div>
    </button>
  );
}

function VendorDetail({
  vendor,
  onClose,
}: {
  vendor: Vendor;
  onClose: () => void;
}) {
  const currentUser = useApp((s) => s.currentUser());
  const vendors = useApp((s) => s.vendors);
  const creators = useApp((s) => s.creators);
  const reviews = useApp((s) => s.reviews);
  const requests = useApp((s) => s.requests);
  const unlockVendorContact = useApp((s) => s.unlockVendorContact);
  const activateConsumerPass = useApp((s) => s.activateConsumerPass);
  const toggleSaveVendor = useApp((s) => s.toggleSaveVendor);
  const addReview = useApp((s) => s.addReview);
  const addRequest = useApp((s) => s.addRequest);

  const [myRating, setMyRating] = useState(5);
  const [myText, setMyText] = useState('');
  const [showCollabBox, setShowCollabBox] = useState(false);
  const [collabType, setCollabType] = useState<CollabType>('Hybrid');
  const [collabOffer, setCollabOffer] = useState('');
  const [collabMessage, setCollabMessage] = useState(
    `Hi ${vendor.name}, I'd love to feature your business in a local reel and tag your contact details.`,
  );
  const [collabSent, setCollabSent] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);

  const myReviews = reviews.filter((r) => (r.targetId ?? r.vendorId) === vendor.id && (r.targetType ?? 'vendor') === 'vendor');
  const isSaved = Boolean(currentUser?.savedVendorIds.includes(vendor.id));
  const isOwner = Boolean(currentUser && currentUser.vendorId === vendor.id);
  const isConsumer = currentUser?.role === 'consumer';
  const isCreator = currentUser?.role === 'creator';
  const activeVendor = vendors.find((v) => v.id === vendor.id) ?? vendor;
  const myCreator = isCreator
    ? creators.find((c) => c.id === currentUser?.creatorId) ??
      creators.find((c) => c.ownerUserId === currentUser?.id)
    : undefined;
  // Local Vendor contact details are unlocked for customers (pass / free unlock)
  // and for influencers ONLY after a collaboration with this vendor is accepted.
  const creatorCollabUnlocked = Boolean(
    isCreator &&
      myCreator &&
      hasActiveCollabWith(
        requests,
        'creator',
        myCreator.id,
        myCreator.name,
        'vendor',
        activeVendor.id,
        activeVendor.name,
      ),
  );
  const isUnlocked = isConsumer
    ? Boolean(currentUser?.consumerPass) ||
      Boolean(currentUser?.unlockedVendorIds.includes(vendor.id))
    : isOwner || creatorCollabUnlocked;

  const freeUnlocksLeft =
    currentUser && isConsumer ? Math.max(0, 1 - currentUser.unlockedVendorIds.length) : 0;
  const address = getVendorAddress(activeVendor);

  const sendCollabToVendor = () => {
    setCollabError(null);
    if (!currentUser || currentUser.role !== 'creator' || !currentUser.creatorId) {
      setCollabError('Only registered influencers can send collaboration requests. Register as an influencer first.');
      return;
    }
    if (collabMessage.trim().length < 10) {
      setCollabError('Add a short proposal message so the vendor knows what you offer.');
      return;
    }
    const activeCreator =
      creators.find((c) => c.id === currentUser.creatorId) ??
      creators.find((c) => c.ownerUserId === currentUser.id);
    if (!activeCreator) {
      setCollabError('Complete your influencer registration before sending a request.');
      return;
    }

    addRequest({
      postId: 'direct',
      direction: 'creator_to_vendor',
      fromId: activeCreator.id,
      fromName: activeCreator.name,
      fromRole: 'creator',
      toId: activeVendor.id,
      toName: activeVendor.name,
      toRole: 'vendor',
      collabType,
      budgetOrOffer: collabOffer.trim() || undefined,
      message: collabMessage.trim(),
    });
    setCollabSent(true);
  };

  return (
    <Modal open onClose={onClose} wide>
      <div className="relative h-60 sm:h-72">
        <PhotoOrFallback
          src={activeVendor.image}
          name={activeVendor.name}
          variant="store"
          className="h-full w-full text-5xl"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-base-850 via-base-950/35 to-base-950/20" />
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-base-950/70 p-2 text-white backdrop-blur-sm hover:bg-base-950"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        {currentUser && (
          <button
            onClick={() => toggleSaveVendor(activeVendor.id)}
            className={`absolute right-16 top-4 rounded-full p-2 backdrop-blur-sm transition-colors ${
              isSaved ? 'bg-brand-500 text-base-950' : 'bg-base-950/70 text-white hover:bg-base-950'
            }`}
            title={isSaved ? 'Saved' : 'Save vendor'}
          >
            <Bookmark size={18} className={isSaved ? 'fill-current' : ''} />
          </button>
        )}
        <div className="absolute bottom-5 left-6 right-6">
          <div className="flex flex-wrap items-center gap-2">
            {activeVendor.vendorType && (
              <span className="chip bg-teal-400/15 text-teal-200 border border-teal-300/30">
                {VENDOR_TYPE_LABELS[activeVendor.vendorType]}
              </span>
            )}
            {activeVendor.plus && (
              <span className="chip bg-accent-500/20 text-accent-200 border border-accent-400/30">★ Plus listing</span>
            )}
            <VerificationPill level={activeVendor.verificationLevel ?? (activeVendor.verified ? 'phone_verified' : 'unverified')} />
          </div>
          <h2 className="mt-2 flex items-center gap-2 font-display text-2xl sm:text-3xl font-semibold text-white">
            {activeVendor.name}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-300">
            <CategoryPill category={activeVendor.category} />
            <LocationLine area={activeVendor.area} city={activeVendor.city} />
            <StarRating rating={activeVendor.rating || 0} />
            <span className="text-xs text-ink-500">{activeVendor.reviews} reviews</span>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-7">
        {/* Photo gallery strip if multiple */}
        {activeVendor.gallery && activeVendor.gallery.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {activeVendor.gallery.map((g, idx) => (
              <img key={idx} src={g} alt={`${activeVendor.name} ${idx + 1}`} className="h-20 w-28 shrink-0 rounded-xl object-cover border border-base-600" />
            ))}
          </div>
        )}

        <p className="text-sm leading-relaxed text-ink-100">{activeVendor.description}</p>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-base-800 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-500"><Clock size={12} /> Open hours</p>
            <p className="mt-1 text-sm font-bold text-ink-50">{activeVendor.openTime}</p>
          </div>
          <div className="rounded-xl bg-base-800 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-500"><BadgeIndianRupee size={12} /> Price level</p>
            <p className="mt-1 text-sm font-bold text-ink-50">{'₹'.repeat(activeVendor.priceLevel)} · Local rates</p>
          </div>
          <div className="rounded-xl bg-base-800 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-500"><MapPin size={12} /> Landmark</p>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-ink-100">
              {activeVendor.landmark || `${activeVendor.area}, ${activeVendor.city}`}
            </p>
          </div>
        </div>

        {/* Google Maps address + live map */}
        <div className="overflow-hidden rounded-2xl border border-base-700 bg-base-900/60">
          <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-300">
                <Navigation size={18} />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  Google Maps address
                  {hasVerifiedGoogleAddress(activeVendor) ? (
                    <span className="chip border border-teal-300/25 bg-teal-400/10 text-[10px] text-teal-200">
                      <ShieldCheck size={10} /> Pin saved
                    </span>
                  ) : (
                    <span className="chip border border-base-600 bg-base-800 text-[10px] text-ink-300">
                      Locality level
                    </span>
                  )}
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-relaxed text-ink-50">{address.address}</p>
              </div>
            </div>
            <a
              href={address.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary shrink-0 !px-4 !py-2.5 !text-xs"
            >
              <MapPin size={14} /> Open in Google Maps <ExternalLink size={12} />
            </a>
          </div>
          <div className="h-48 w-full border-t border-base-700 sm:h-56">
            <iframe
              title={`Google Maps location of ${activeVendor.name}`}
              src={buildGoogleMapsEmbedUrl(address.address, address.latitude, address.longitude)}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Local Offers */}
        {activeVendor.offers && activeVendor.offers.length > 0 && (
          <div className="rounded-2xl border border-brand-500/25 bg-brand-500/5 p-5">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-300">
              <Tag size={13} /> Special Local Offers (Direct Walk-in / Call)
            </p>
            <div className="mt-3 space-y-2.5">
              {activeVendor.offers.map((o) => (
                <div key={o.id} className="rounded-xl bg-base-900/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink-50">{o.title}</p>
                    {o.validUntil && <span className="text-[11px] font-semibold text-accent-300">{o.validUntil}</span>}
                  </div>
                  <p className="mt-1 text-xs text-ink-300">{o.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Direct Contact + Consumer Revenue Model */}
        <div className="rounded-2xl border border-base-600 bg-base-800/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Direct contact</p>
            {isUnlocked ? (
              <span className="chip bg-brand-500/15 text-brand-300 border border-brand-500/30">
                <Unlock size={11} /> Contact unlocked
              </span>
            ) : isConsumer ? (
              <span className="chip bg-accent-500/15 text-accent-300 border border-accent-400/30">
                <Lock size={11} /> Revenue Model · Micro-unlock
              </span>
            ) : (
              <span className="chip bg-base-800 text-ink-300 border border-base-600">
                <Lock size={11} /> Locked until collab accepted
              </span>
            )}
          </div>

          {isUnlocked ? (
            <div className="mt-3 flex flex-wrap gap-3">
              <a href={`tel:${activeVendor.phone.replace(/\s/g, '')}`} className="btn-primary flex-1 sm:flex-none">
                <Phone size={16} /> Call {activeVendor.phone}
              </a>
              {activeVendor.whatsapp && (
                <a
                  href={`https://wa.me/${activeVendor.phone.replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost"
                >
                  <MessageCircle size={16} /> WhatsApp
                </a>
              )}
              {activeVendor.instagram && (
                <a
                  href={`https://instagram.com/${activeVendor.instagram}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost"
                >
                  <Instagram size={16} /> @{activeVendor.instagram}
                </a>
              )}
            </div>
          ) : isConsumer ? (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-base-900 p-3.5">
                <div>
                  <p className="font-mono text-base font-bold text-ink-100">{maskPhone(activeVendor.phone)}</p>
                  <p className="text-xs text-ink-500">
                    {freeUnlocksLeft > 0
                      ? '1st contact unlock is FREE — afterwards ₹9/contact or ₹29/mo unlimited pass'
                      : 'Unlock direct phone & WhatsApp for ₹9, or get Consumer Pass (₹29/mo)'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => unlockVendorContact(activeVendor.id)}
                    className="btn-primary !px-4 !py-2.5 !text-xs"
                  >
                    <Unlock size={14} /> {freeUnlocksLeft > 0 ? 'Unlock 1st contact free' : 'Unlock contact · ₹9'}
                  </button>
                  {!currentUser?.consumerPass && (
                    <button
                      onClick={activateConsumerPass}
                      className="btn-ghost !border-accent-400/40 !px-4 !py-2.5 !text-xs !text-accent-200"
                    >
                      <Crown size={14} /> ₹29/mo Unlimited Pass
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-ink-500">
                Payments are simulated in this build — unlocking updates your account instantly.
              </p>
            </div>
          ) : (
            <div className="mt-3 rounded-xl bg-base-900 p-3.5">
              <p className="font-mono text-base font-bold text-ink-100">{maskPhone(activeVendor.phone)}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-400">
                Influencer accounts do not get vendor contact details upfront. The phone number unlocks
                automatically as soon as your collaboration request is accepted by this vendor.
              </p>
            </div>
          )}

          <p className="mt-2.5 text-xs text-ink-500">
            CollabLocal is a discovery bridge, not a delivery or agency service — 0% commission on your purchase.
          </p>
        </div>

        {/* Creator -> Vendor Collaboration CTA (influencers only — hidden for customers) */}
        {isCreator && (
        <div className="rounded-2xl border border-coral-400/25 bg-coral-500/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-coral-200">
                <Handshake size={15} /> Creator collaboration
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-300">
                Send a direct collaboration proposal to {activeVendor.name} (wedding, food reel, or local feature).
              </p>
            </div>
            {!showCollabBox && (
              <button
                onClick={() => setShowCollabBox(true)}
                className="btn-primary !px-4 !py-2.5 !text-xs"
                style={{ backgroundImage: 'linear-gradient(135deg,#ffb39a,#ff7a6b 55%,#ee5d51)' }}
              >
                <Handshake size={14} /> Propose Collaboration
              </button>
            )}
          </div>

          {isCreator && showCollabBox && (
            <div className="mt-4 space-y-3 border-t border-coral-400/20 pt-4">
              {collabSent ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-brand-300">
                  <CheckCircle2 size={18} /> Request sent! Track status (Pending / Accepted / Collab Done) in your Dashboard.
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      className="input !py-2.5"
                      value={collabType}
                      onChange={(e) => setCollabType(e.target.value as CollabType)}
                    >
                      <option value="Barter">Barter (Product/Service exchange)</option>
                      <option value="Hybrid">Hybrid (Discount + Reel feature)</option>
                      <option value="Paid">Paid collaboration</option>
                    </select>
                    <input
                      className="input !py-2.5"
                      value={collabOffer}
                      onChange={(e) => setCollabOffer(e.target.value)}
                      placeholder="Offer / budget (e.g. 2 reels + ₹3,000)"
                    />
                  </div>
                  <textarea
                    className="input"
                    rows={2}
                    value={collabMessage}
                    onChange={(e) => setCollabMessage(e.target.value)}
                  />
                  {collabError && <ErrorBanner message={collabError} />}
                  <div className="flex gap-2">
                    <button onClick={sendCollabToVendor} className="btn-primary !py-2 !text-xs">
                      <Send size={13} /> Send Collab Request
                    </button>
                    <button onClick={() => setShowCollabBox(false)} className="btn-ghost !py-2 !text-xs">
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        )}

        {/* Reviews */}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Reviews ({myReviews.length})
          </p>
          <div className="mt-3 space-y-3">
            {myReviews.length === 0 && (
              <p className="text-sm text-ink-500">No reviews yet — be the first to share your experience.</p>
            )}
            {myReviews.map((r) => (
              <div key={r.id} className="rounded-xl bg-base-800/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-ink-50">{r.author}</p>
                    {r.authorRole === 'creator' && (
                      <span className="chip bg-coral-500/15 text-coral-300 text-[10px]">Creator Collab</span>
                    )}
                  </div>
                  <StarRating rating={r.rating} size={12} />
                </div>
                <p className="mt-1.5 text-sm text-ink-300">{r.text}</p>
                <p className="mt-1 text-xs text-ink-500">{r.date}</p>
              </div>
            ))}
          </div>

          {isConsumer ? (
          <div id="vendor-write-review" className="mt-4 rounded-xl border border-base-600 p-4">
            <p className="text-sm font-bold text-ink-50">Write a review</p>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} onClick={() => setMyRating(i)} aria-label={`${i} stars`}>
                  <Star size={22} className={i <= myRating ? 'fill-accent-400 text-accent-400' : 'text-base-600'} />
                </button>
              ))}
            </div>
            <textarea
              value={myText}
              onChange={(e) => setMyText(e.target.value)}
              placeholder="Share your experience to help your neighbours..."
              className="input mt-3 min-h-20"
              rows={2}
            />
            <button
              className="btn-primary mt-3 !py-2.5"
              disabled={!myText.trim() || !currentUser}
              onClick={() => {
                if (!currentUser) return;
                addReview({
                  vendorId: activeVendor.id,
                  targetId: activeVendor.id,
                  targetType: 'vendor',
                  author: currentUser.name,
                  authorRole: currentUser.role,
                  rating: myRating,
                  text: myText.trim(),
                });
                setMyText('');
              }}
            >
              <MessageCircle size={15} /> Post review
            </button>
            <p className="mt-2 text-[11px] text-ink-500">
              Reviews are posted publicly as {currentUser?.name ?? 'a registered member'} (Customer).
            </p>
          </div>
          ) : (
            <div className="mt-4 rounded-xl border border-base-700 bg-base-900/50 p-4 text-xs leading-relaxed text-ink-400">
              Ratings &amp; reviews from influencers unlock only after a collaboration with this vendor has been accepted
              and then ended. Open <strong className="font-bold text-ink-200">Dashboard → End collaboration</strong> to
              leave a review once the work is done.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function DiscoverPage() {
  const vendors = useApp((s) => s.vendors);
  const loading = useApp((s) => s.loading);
  const dataError = useApp((s) => s.dataError);
  const query = useApp((s) => s.discoverQuery);
  const setQuery = useApp((s) => s.setDiscoverQuery);
  const currentUser = useApp((s) => s.currentUser());
  const setPage = useApp((s) => s.setPage);

  const [category, setCategory] = useState('All');
  const [area, setArea] = useState('All areas');
  const [offersOnly, setOffersOnly] = useState(false);
  const [informalOnly, setInformalOnly] = useState(false);
  const [selected, setSelected] = useState<Vendor | null>(null);

  const categoryOptions = useMemo(() => {
    const extras = vendors
      .map((vendor) => vendor.category)
      .filter((value) => value && !(CATEGORIES as readonly string[]).includes(value));
    return ['All', ...CATEGORIES, ...Array.from(new Set(extras))];
  }, [vendors]);

  const filtered = useMemo(() => {
    const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return vendors.filter((v) => {
      if (category !== 'All' && v.category !== category) return false;
      if (area !== 'All areas' && v.area !== area) return false;
      if (offersOnly && (!v.offers || v.offers.length === 0)) return false;
      if (informalOnly && !v.informal) return false;
      if (tokens.length > 0) {
        const hay = `${v.name} ${v.category} ${v.area} ${v.landmark ?? ''} ${v.description} ${v.tags.join(' ')}`.toLowerCase();
        // Match all meaningful search words (ignoring stop words like near/in/for)
        const meaningful = tokens.filter((t) => !['near', 'in', 'for', 'and', 'the', 'a'].includes(t));
        if (meaningful.some((t) => !hay.includes(t))) return false;
      }
      return true;
    });
  }, [vendors, query, category, area, offersOnly, informalOnly]);

  // Strict role window: Local Vendors manage their own listing and browse influencers;
  // the customer/influencer Local Vendor listing is not part of their navigation.
  if (currentUser?.role === 'vendor') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 animate-fade-in">
        <div className="card p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-500/15 text-coral-300">
            <LockKeyhole size={22} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink-50">Local Vendor listing is not part of your window</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
            As a Local Vendor you have your own Dashboard, Profile, Influencers directory, Collabs and Plans. Customer
            and influencer discovery of local vendors is hidden for your role.
          </p>
          <button onClick={() => setPage('dashboard')} className="btn-primary mt-6">
            <ArrowLeft size={15} /> Back to my dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Hyperlocal Discovery</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50 sm:text-4xl">
            Local vendors, street carts & urgent services
          </h1>
          <p className="mt-2 text-sm text-ink-500">
            {vendors.length} businesses across {new Set(vendors.map((v) => v.area)).size} Vadodara localities · find plumbers, florists, wedding vendors & local offers
          </p>
        </div>
      </div>

      {dataError && <div className="mt-6"><ErrorBanner message={`Live data unavailable, showing demo listings. (${dataError})`} /></div>}

      {/* Search & filters */}
      <div className="card mt-6 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
            <input
              className="input pl-10"
              placeholder="Try 'plumber akota', 'flower old city', 'wedding mehendi', 'tailor'..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            onClick={() => {
              setCategory('All');
              setArea('All areas');
              setQuery('');
              setOffersOnly(false);
              setInformalOnly(false);
            }}
            className="btn-ghost !px-3.5"
            title="Clear filters"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {categoryOptions.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`chip shrink-0 border transition-colors ${
                category === c
                  ? 'border-brand-400 bg-brand-500/15 text-brand-300'
                  : 'border-base-600 bg-base-800 text-ink-300 hover:border-brand-500/40'
              }`}
            >
              {c !== 'All' && <span>{CATEGORY_EMOJI[c]}</span>}
              {c === 'All' ? 'All categories' : c}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4">
          <select className="input !w-auto !py-2.5 !pr-8 text-sm" value={area} onChange={(e) => setArea(e.target.value)}>
            {['All areas', ...AREAS].map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-300">
            <input
              type="checkbox"
              checked={offersOnly}
              onChange={(e) => setOffersOnly(e.target.checked)}
              className="h-4 w-4 rounded border-base-600 bg-base-800 accent-brand-500"
            />
            Special local offers
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-300">
            <input
              type="checkbox"
              checked={informalOnly}
              onChange={(e) => setInformalOnly(e.target.checked)}
              className="h-4 w-4 rounded border-base-600 bg-base-800 accent-teal-400"
            />
            Informal / street / home vendors
          </label>
          <span className="ml-auto text-xs font-semibold text-ink-500">
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-80" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <Search size={28} className="mx-auto text-ink-500" />
          <p className="mt-4 font-semibold text-ink-50">No businesses match your filters</p>
          <p className="mt-1 text-sm text-ink-500">Try a different category or clear the search.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <VendorCard key={v.id} vendor={v} onOpen={() => setSelected(v)} />
          ))}
        </div>
      )}

      {selected && <VendorDetail vendor={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
