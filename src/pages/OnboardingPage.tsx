import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Facebook,
  Image as ImageIcon,
  IndianRupee,
  Instagram,
  MapPin,
  PartyPopper,
  Phone,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UserRound,
  Youtube,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import {
  AREAS,
  CATEGORIES,
  CREATOR_NICHES,
  DEFAULT_VENDOR_SLOT,
  VENDOR_TYPE_LABELS,
  formatVendorHours,
  type AddressValue,
  type CollabType,
  type UserAccount,
  type VendorTimeSlot,
  type VendorType,
} from '@/lib/types';
import { buildGoogleMapsEmbedUrl, buildGoogleMapsUrl, getVendorAddress } from '@/lib/address';
import { formatPhone, isValidIndianMobile, normalizePhone } from '@/lib/phone';
import { AddressPicker } from '@/components/AddressPicker';
import { BusinessHoursEditor } from '@/components/BusinessHoursEditor';
import { ErrorBanner, Modal, PhotoOrFallback, formatFollowers } from '@/components/ui';

const VENDOR_STEPS = ['Business basics', 'Google address & contact', 'Photos, offer & publish'] as const;

const SAMPLE_VENDOR_IMAGES = [
  'https://images.pexels.com/photos/41387009/pexels-photo-41387009.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/17161099/pexels-photo-17161099.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/39325276/pexels-photo-39325276.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/8887011/pexels-photo-8887011.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
];

const SAMPLE_CREATOR_IMAGES = [
  'https://images.pexels.com/photos/6593779/pexels-photo-6593779.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/6333757/pexels-photo-6333757.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/7481393/pexels-photo-7481393.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
];

const VENDOR_TYPE_HINTS: Record<VendorType, string> = {
  street_cart: 'Thela, stall or roadside counter',
  home_based: 'Home kitchen, tiffin, crafts or boutique',
  service_provider: 'Plumber, electrician, tailor, beautician',
  local_shop: 'Established store with a regular shopfront',
};

function SuccessModal({
  title,
  subtitle,
  detail,
  ctaLabel,
  onClose,
  onGo,
}: {
  title: string;
  subtitle: string;
  detail?: string;
  ctaLabel: string;
  onClose: () => void;
  onGo: () => void;
}) {
  return (
    <Modal open onClose={onClose}>
      <div className="relative overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-300 to-coral-400 text-base-950">
            <PartyPopper size={30} />
          </span>
          <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-brand-300">Registration complete</p>
          <h3 className="mt-2 font-display text-2xl font-bold text-ink-50">{title}</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-500">{subtitle}</p>
          {detail && (
            <p className="mx-auto mt-4 flex max-w-sm items-start justify-center gap-2 rounded-xl border border-teal-300/20 bg-teal-400/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-teal-100">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-teal-300" />
              {detail}
            </p>
          )}
          <button onClick={onGo} className="btn-primary mt-6 w-full !py-3.5">
            {ctaLabel} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function OnboardingPage() {
  const currentUser = useApp((s) => s.currentUser());

  if (!currentUser) return null;

  if (currentUser.role === 'vendor') {
    return currentUser.vendorId ? <VendorLive account={currentUser} /> : <VendorOnboarding account={currentUser} />;
  }
  if (currentUser.role === 'creator') {
    return currentUser.creatorId ? <CreatorLive account={currentUser} /> : <CreatorOnboarding account={currentUser} />;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Vendor onboarding                                                  */
/* ------------------------------------------------------------------ */

function VendorOnboarding({ account }: { account: UserAccount }) {
  const addVendor = useApp((s) => s.addVendor);
  const setPage = useApp((s) => s.setPage);

  const [step, setStep] = useState(0);
  const [vendorType, setVendorType] = useState<VendorType>('street_cart');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState<string>(account.area || AREAS[0]);
  const [address, setAddress] = useState<AddressValue>({ address: '' });
  const [landmark, setLandmark] = useState('');
  const [phone, setPhone] = useState(normalizePhone(account.phone));
  const [whatsapp, setWhatsapp] = useState(true);
  const [instagram, setInstagram] = useState('');
  const [hours, setHours] = useState<VendorTimeSlot[]>([{ ...DEFAULT_VENDOR_SLOT }]);
  const [gallery, setGallery] = useState<string[]>([SAMPLE_VENDOR_IMAGES[0]]);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDetail, setOfferDetail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const resolvedCategory = category === 'Other' ? customCategory.trim() : category;
  const basicsValid =
    name.trim().length >= 2 && description.trim().length >= 10 && resolvedCategory.length >= 2;
  const contactValid = address.address.trim().length >= 8 && isValidIndianMobile(phone);

  const goNext = () => {
    setError(null);
    if (step === 0 && !basicsValid) {
      setError(
        category === 'Other' && customCategory.trim().length < 2
          ? 'Enter your custom business category (at least 2 characters).'
          : 'Add your business name, category and a short description (at least 10 characters).',
      );
      return;
    }
    if (step === 1 && !contactValid) {
      setError('Add your Google Maps address and a valid 10-digit mobile number to continue.');
      return;
    }
    setStep((value) => Math.min(2, value + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, 4);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setGallery((previous) => [reader.result as string, ...previous].slice(0, 4));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const submitVendor = () => {
    setError(null);
    if (!basicsValid) {
      setStep(0);
      setError('Please complete your business name and description.');
      return;
    }
    if (!contactValid) {
      setStep(1);
      setError('Please add your Google Maps address and a valid mobile number.');
      return;
    }

    const fullAddress = address.address.trim();
    const mapsUrl = address.mapsUrl || buildGoogleMapsUrl(fullAddress, address.placeId, address.latitude, address.longitude);
    const finalGallery = gallery;
    const openTime = formatVendorHours(hours);

    addVendor({
      name: name.trim(),
      category: resolvedCategory,
      description: description.trim(),
      area,
      landmark: landmark.trim() || fullAddress,
      googleAddress: fullAddress,
      googlePlaceId: address.placeId,
      latitude: address.latitude,
      longitude: address.longitude,
      googleMapsUrl: mapsUrl,
      addressSource: address.source ?? 'manual',
      city: 'Vadodara',
      phone: formatPhone(phone),
      whatsapp,
      instagram: instagram.trim().replace(/^@/, '') || undefined,
      priceLevel: 1,
      image: finalGallery[0] ?? '',
      gallery: finalGallery,
      verified: true,
      verificationLevel: address.source === 'google_places' || address.source === 'osm' ? 'location_checked' : 'phone_verified',
      plus: false,
      plan: 'free',
      tags: ['New on CollabLocal', VENDOR_TYPE_LABELS[vendorType]],
      openTime,
      hours,
      informal: vendorType !== 'local_shop',
      vendorType,
      offers: offerTitle.trim()
        ? [
            {
              id: `off-${Date.now()}`,
              title: offerTitle.trim(),
              detail: offerDetail.trim() || 'Direct walk-in / call offer',
            },
          ]
        : [],
    });
    setDone(true);
  };

  const previewMapsUrl =
    address.mapsUrl || (address.address.trim() ? buildGoogleMapsUrl(address.address, address.placeId) : '');

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <Store size={12} /> Step 2 of 2 · Local Vendor registration
          </p>
          <h1 className="mt-4 font-display text-3xl font-bold leading-[1.1] text-ink-50 sm:text-[2.6rem]">
            Put your business on the <span className="text-gradient">CollabLocal map.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-500">
            Your mobile number is OTP-verified. Add your Google Maps address, timings and photos — your listing goes
            live the moment you publish.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-teal-300/20 bg-teal-400/[0.06] px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/15 text-teal-200">
            <ShieldCheck size={18} />
          </span>
          <div>
            <p className="text-xs font-bold text-ink-50">{formatPhone(account.phone)}</p>
            <p className="text-[11px] font-semibold text-teal-200">OTP verified · {account.name}</p>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="mt-8 flex items-center">
        {VENDOR_STEPS.map((label, index) => (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold transition-colors ${
                  index < step
                    ? 'border-teal-300 bg-teal-400 text-base-950'
                    : index === step
                      ? 'border-brand-400 bg-brand-500/10 text-brand-200'
                      : 'border-base-600 text-ink-500'
                }`}
              >
                {index < step ? <CheckCircle2 size={17} /> : index + 1}
              </span>
              <span className={`hidden text-xs font-bold sm:block ${index === step ? 'text-brand-200' : index < step ? 'text-teal-200' : 'text-ink-500'}`}>
                {label}
              </span>
            </div>
            {index < VENDOR_STEPS.length - 1 && (
              <div className={`mx-3 h-0.5 flex-1 rounded-full ${index < step ? 'bg-teal-400/70' : 'bg-base-700'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="card mt-6 p-6 sm:p-8">
        {step === 0 && (
          <div className="animate-fade-in space-y-6">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-500">What kind of vendor are you?</p>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {(Object.keys(VENDOR_TYPE_LABELS) as VendorType[]).map((type) => {
                  const active = vendorType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setVendorType(type)}
                      className={`rounded-2xl border px-4 py-3.5 text-left transition-all ${
                        active
                          ? 'border-brand-400/70 bg-brand-500/[0.09] shadow-[0_14px_36px_-24px_rgba(247,154,31,0.7)]'
                          : 'border-base-700 bg-base-900/40 hover:border-base-600'
                      }`}
                    >
                      <p className={`text-sm font-bold ${active ? 'text-brand-200' : 'text-ink-100'}`}>
                        {VENDOR_TYPE_LABELS[type]}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-ink-500">{VENDOR_TYPE_HINTS[type]}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="vendor-name" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                <Store size={12} /> Business or descriptive name <span className="text-coral-300">*</span>
              </label>
              <input
                id="vendor-name"
                className="input mt-2"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
                placeholder="e.g. Ramesh Flower Cart, or Plumber near Akota Gate"
              />
              <p className="mt-1.5 text-[11px] text-ink-500">
                No formal shop name or website needed — describe what you do and where.
              </p>
            </div>

            <div>
              <label htmlFor="vendor-category" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                Category <span className="text-coral-300">*</span>
              </label>
              <select
                id="vendor-category"
                className="input mt-2"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setError(null);
                }}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
                <option value="Other">Other (add my own category)</option>
              </select>
              {category === 'Other' && (
                <div className="mt-2.5">
                  <label htmlFor="vendor-category-other" className="text-[11px] font-semibold text-ink-500">
                    Type your custom category
                  </label>
                  <input
                    id="vendor-category-other"
                    className="input mt-1.5"
                    value={customCategory}
                    onChange={(event) => {
                      setCustomCategory(event.target.value);
                      setError(null);
                    }}
                    placeholder="e.g. Pet Grooming, Handmade Candles, Tiffin Service"
                  />
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="vendor-description" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  What do you sell or repair? <span className="text-coral-300">*</span>
                </label>
                <span className="text-[11px] font-semibold text-ink-500">{description.trim().length}/10 min</span>
              </div>
              <textarea
                id="vendor-description"
                className="input mt-2"
                rows={3}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setError(null);
                }}
                placeholder="e.g. Fresh marigold garlands every morning, wedding varmala & temple orders"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in space-y-6">
            <AddressPicker value={address} onChange={setAddress} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="vendor-area" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  <MapPin size={12} /> Locality
                </label>
                <select id="vendor-area" className="input mt-2" value={area} onChange={(event) => setArea(event.target.value)}>
                  {AREAS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="vendor-landmark" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  Nearest landmark (optional)
                </label>
                <input
                  id="vendor-landmark"
                  className="input mt-2"
                  value={landmark}
                  onChange={(event) => setLandmark(event.target.value)}
                  placeholder="e.g. Outside Sursagar East Gate"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  <Clock size={12} /> Business hours — flexible AM/PM slots
                </p>
                <span className="text-[11px] font-semibold text-ink-500">
                  {hours.length === 1 ? 'Add more slots for morning + evening hours' : `${hours.length} time slots`}
                </span>
              </div>
              <div className="mt-2.5">
                <BusinessHoursEditor slots={hours} onChange={setHours} idPrefix="vendor-hours" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="vendor-phone" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  <Phone size={12} /> Contact number <span className="text-coral-300">*</span>
                </label>
                <div className="mt-2 flex items-stretch overflow-hidden rounded-xl border border-base-600 bg-base-800/80 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/20">
                  <span className="flex items-center border-r border-base-700 px-3.5 text-sm font-bold text-ink-300">+91</span>
                  <input
                    id="vendor-phone"
                    className="w-full bg-transparent px-3.5 py-3 text-sm text-ink-50 placeholder:text-ink-500 focus:outline-none"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value.replace(/\D/g, '').slice(0, 10));
                      setError(null);
                    }}
                    placeholder="98250 12345"
                    inputMode="numeric"
                  />
                </div>
                <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-ink-300">
                  <input
                    type="checkbox"
                    checked={whatsapp}
                    onChange={(event) => setWhatsapp(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-brand-500"
                  />
                  Customers &amp; influencers can WhatsApp me on this number
                </label>
              </div>
              <div>
                <label htmlFor="vendor-instagram" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  <Instagram size={12} /> Instagram handle (optional)
                </label>
                <div className="relative mt-2">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-500">@</span>
                  <input
                    id="vendor-instagram"
                    className="input !pl-8"
                    value={instagram}
                    onChange={(event) => setInstagram(event.target.value.replace(/^@/, ''))}
                    placeholder="yourname.vadodara (leave blank if you don't use Instagram)"
                  />
                </div>
              </div>
            </div>

          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                  <ImageIcon size={12} /> Photos of your stall, shop or work ({gallery.length}/4)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-500/40 bg-brand-500/10 px-3 py-1.5 text-xs font-bold text-brand-300 transition-colors hover:bg-brand-500/20">
                  <Upload size={13} /> Upload photos
                  <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {SAMPLE_VENDOR_IMAGES.map((image) => {
                  const active = gallery.includes(image);
                  return (
                    <button
                      key={image}
                      type="button"
                      onClick={() =>
                        setGallery((previous) =>
                          previous.includes(image)
                            ? previous.filter((item) => item !== image)
                            : [image, ...previous].slice(0, 4),
                        )
                      }
                      className={`relative h-24 overflow-hidden rounded-xl border-2 transition-all ${
                        active ? 'border-brand-400 ring-2 ring-brand-500/25' : 'border-base-600 hover:border-brand-500/50'
                      }`}
                    >
                      <img src={image} alt="Vendor option" className="h-full w-full object-cover" />
                      {active && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-400 text-base-950">
                          <CheckCircle2 size={12} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {gallery.some((item) => item.startsWith('data:')) && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {gallery
                    .filter((item) => item.startsWith('data:'))
                    .map((item, index) => (
                      <div key={index} className="relative shrink-0">
                        <img
                          src={item}
                          alt="Uploaded preview"
                          className="h-20 w-24 rounded-xl border border-brand-400/50 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setGallery((previous) => previous.filter((photo) => photo !== item))}
                          className="absolute right-1 top-1 rounded-full bg-base-950/80 p-1 text-white hover:bg-coral-500"
                          aria-label="Remove uploaded photo"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-accent-400/20 bg-accent-500/[0.04] p-4">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-accent-300">
                <Tag size={12} /> Add a local offer (optional — beats delivery apps)
              </p>
              <input
                className="input"
                value={offerTitle}
                onChange={(event) => setOfferTitle(event.target.value)}
                placeholder="e.g. 10% off walk-in orders, or ₹30 morning garland pack"
              />
              <input
                className="input"
                value={offerDetail}
                onChange={(event) => setOfferDetail(event.target.value)}
                placeholder="Short offer details (e.g. Zero delivery fee on direct pickup)"
              />
            </div>

            <div className="rounded-2xl border border-base-700 bg-base-900/60 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-500">Live card preview</p>
                <span className="chip border border-teal-300/25 bg-teal-400/10 text-teal-200">
                  <CheckCircle2 size={11} /> OTP verified
                </span>
              </div>
              <div className="mt-4 flex flex-col gap-4 sm:flex-row">
                <PhotoOrFallback
                  src={gallery[0]}
                  name={name || 'Your business'}
                  variant="store"
                  className="h-32 w-full rounded-xl text-2xl sm:h-28 sm:w-36"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold text-ink-50">{name || 'Your business name'}</p>
                  <p className="mt-0.5 text-xs font-semibold text-ink-300">
                    {resolvedCategory || 'Category'} · {area}, Vadodara
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-500">
                    {description || 'Your description will appear here.'}
                  </p>
                  <div className="mt-3 flex items-start gap-1.5 rounded-xl bg-base-800/70 px-3 py-2 text-[11px] leading-relaxed text-ink-300">
                    <MapPin size={12} className="mt-0.5 shrink-0 text-brand-300" />
                    <span className="min-w-0 flex-1 break-words">
                      {address.address || 'Add your Google Maps address in step 2'}
                    </span>
                    {previewMapsUrl && address.address.trim() && (
                      <a
                        href={previewMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 text-brand-300 hover:text-brand-200"
                        aria-label="Open preview address in Google Maps"
                      >
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              {address.address.trim().length >= 8 && (
                <div className="mt-4 overflow-hidden rounded-xl border border-base-700">
                  <iframe
                    title="Business location preview"
                    src={buildGoogleMapsEmbedUrl(address.address, address.latitude, address.longitude)}
                    className="h-40 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>

            {error && <ErrorBanner message={error} />}
          </div>
        )}

        {step !== 2 && error && <div className="mt-5"><ErrorBanner message={error} /></div>}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-base-700/60 pt-6">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep((value) => Math.max(0, value - 1));
            }}
            className={`btn-ghost ${step === 0 ? 'invisible' : ''}`}
          >
            <ArrowLeft size={16} /> Back
          </button>
          {step < 2 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={step === 0 ? !basicsValid : !contactValid}
              className="btn-primary"
            >
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" onClick={submitVendor} className="btn-primary !px-6">
              Publish my listing <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>

      {done && (
        <SuccessModal
          title={`You're live on CollabLocal, ${name.trim()}!`}
          subtitle="Your local business is now discoverable by customers and influencers across Vadodara."
          detail={`Google Maps address saved: ${address.address.trim()}`}
          ctaLabel="Open Vendor Dashboard"
          onClose={() => setDone(false)}
          onGo={() => {
            setDone(false);
            setPage('dashboard');
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Influencer / creator onboarding                                    */
/* ------------------------------------------------------------------ */

function CreatorOnboarding({ account }: { account: UserAccount }) {
  const addCreator = useApp((s) => s.addCreator);
  const setPage = useApp((s) => s.setPage);

  const [name, setName] = useState(account.name);
  const [instagram, setInstagram] = useState('');
  const [niche, setNiche] = useState<string>(CREATOR_NICHES[0]);
  const [customNiche, setCustomNiche] = useState('');
  const [facebookOn, setFacebookOn] = useState(false);
  const [facebook, setFacebook] = useState('');
  const [youtubeOn, setYoutubeOn] = useState(false);
  const [youtube, setYoutube] = useState('');
  const [area, setArea] = useState<string>(account.area || AREAS[0]);
  const [phone, setPhone] = useState(normalizePhone(account.phone));
  const [followers, setFollowers] = useState('25000');
  const [engagement, setEngagement] = useState('6.2');
  const [avgViews, setAvgViews] = useState('35k–60k / reel');
  const [bio, setBio] = useState('');
  const [pitch, setPitch] = useState('');
  const [charges, setCharges] = useState('Barter for carts · ₹1,500/reel for shops');
  const [collabTypes, setCollabTypes] = useState<CollabType[]>(['Barter', 'Paid']);
  const [categories, setCategories] = useState<string[]>(['Street Food', 'Florist']);
  const [image, setImage] = useState(SAMPLE_CREATOR_IMAGES[0]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const resolvedNiche = niche === 'Other' ? customNiche.trim() : niche;

  const toggleCollabType = (type: CollabType) => {
    setCollabTypes((previous) => (previous.includes(type) ? previous.filter((item) => item !== type) : [...previous, type]));
  };

  const toggleCategory = (category: string) => {
    setCategories((previous) => (previous.includes(category) ? previous.filter((item) => item !== category) : [...previous, category]));
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const submitCreator = () => {
    setError(null);
    const handle = instagram.trim().replace(/^@/, '');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (resolvedNiche.length < 2) {
      setError('Choose your creator niche, or type a custom niche when "Other" is selected.');
      return;
    }
    if (handle.length < 2 || !/^[A-Za-z0-9._]+$/.test(handle)) {
      setError('Enter a valid Instagram profile ID (letters, numbers, dots and underscores only).');
      return;
    }
    if (pitch.trim().length < 10) {
      setError('Tell vendors how you will grow their business (at least 10 characters).');
      return;
    }
    const followerCount = Number(followers);
    if (!Number.isFinite(followerCount) || followerCount < 100) {
      setError('Enter your follower count (at least 100).');
      return;
    }

    addCreator({
      name: name.trim(),
      niche: resolvedNiche,
      followers: Math.max(100, Math.round(followerCount)),
      engagement: Math.max(0.1, Number(engagement) || 5),
      avgViews: avgViews.trim() || undefined,
      area,
      instagram: handle,
      facebook: facebookOn ? facebook.trim() || 'Available on request' : undefined,
      youtube: youtubeOn ? youtube.trim() || 'Available on request' : undefined,
      phone: formatPhone(phone),
      image,
      bio: bio.trim() || `${resolvedNiche} based in ${area}, Vadodara.`,
      growthPitch: pitch.trim(),
      charges: charges.trim() || 'Open to Barter or Paid',
      collabTypes: collabTypes.length ? collabTypes : ['Barter'],
      categories: categories.length ? categories : ['Street Food'],
      plan: 'starter',
    });
    setDone(true);
  };

  const followerPreview = Number(followers);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="eyebrow !border-coral-400/25 !bg-coral-500/[0.08] !text-coral-300">
            <Sparkles size={12} /> Step 2 of 2 · Influencer registration
          </p>
          <h1 className="mt-4 font-display text-3xl font-bold leading-[1.1] text-ink-50 sm:text-[2.6rem]">
            Turn your local reach into <span className="text-gradient">real impact.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-500">
            Show vendors your Instagram ID, niche and how you&apos;ll grow their business. Your creator profile goes
            live as soon as you publish it.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-teal-300/20 bg-teal-400/[0.06] px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/15 text-teal-200">
            <ShieldCheck size={18} />
          </span>
          <div>
            <p className="text-xs font-bold text-ink-50">{formatPhone(account.phone)}</p>
            <p className="text-[11px] font-semibold text-teal-200">OTP verified · {account.name}</p>
          </div>
        </div>
      </div>

      <div className="card mt-8 p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-coral-500/15 text-coral-300">
            <UserRound size={16} />
          </span>
          <h2 className="font-display text-xl font-bold text-ink-50">Your creator identity</h2>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="creator-name" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              Full name <span className="text-coral-300">*</span>
            </label>
            <input id="creator-name" className="input mt-2" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Priya Sharma" />
          </div>
          <div>
            <label htmlFor="creator-instagram" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              <Instagram size={12} /> Instagram profile ID <span className="text-coral-300">*</span>
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-500">@</span>
              <input
                id="creator-instagram"
                className="input !pl-8"
                value={instagram}
                onChange={(event) => setInstagram(event.target.value.replace(/^@/, ''))}
                placeholder="priya.vadodara"
                autoCapitalize="none"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="creator-niche" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              Creator niche
            </label>
            <select
              id="creator-niche"
              className="input mt-2"
              value={niche}
              onChange={(event) => {
                setNiche(event.target.value);
                setError(null);
              }}
            >
              {CREATOR_NICHES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
              <option value="Other">Other (write my own niche)</option>
            </select>
            {niche === 'Other' && (
              <div className="mt-2">
                <label htmlFor="creator-niche-other" className="text-[11px] font-semibold text-ink-500">
                  Your custom niche
                </label>
                <input
                  id="creator-niche-other"
                  className="input mt-1.5"
                  value={customNiche}
                  onChange={(event) => {
                    setCustomNiche(event.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. Travel & Food Vlogger, Gaming Creator, Pet Influencer"
                />
              </div>
            )}
          </div>
          <div>
            <label htmlFor="creator-area" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              Base locality
            </label>
            <select id="creator-area" className="input mt-2" value={area} onChange={(event) => setArea(event.target.value)}>
              {AREAS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="creator-phone" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              WhatsApp / Phone
            </label>
            <input
              id="creator-phone"
              className="input mt-2"
              value={phone}
              onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="98250 12345"
              inputMode="numeric"
            />
          </div>
        </div>

        <div className="mt-7 rounded-2xl border border-base-700 bg-base-900/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-300">
              <TrendingUp size={13} className="text-coral-300" /> Audience reach
            </p>
            <span className="chip border border-base-600 bg-base-800 text-[10px] text-ink-500">Self-reported · shown honestly</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="creator-followers" className="text-[11px] font-semibold text-ink-500">Followers</label>
              <input
                id="creator-followers"
                type="number"
                min={100}
                className="input mt-1.5"
                value={followers}
                onChange={(event) => setFollowers(event.target.value)}
              />
              <p className="mt-1.5 text-[11px] font-bold text-coral-300">
                {Number.isFinite(followerPreview) && followerPreview > 0 ? `${formatFollowers(followerPreview)} reach` : 'Add your reach'}
              </p>
            </div>
            <div>
              <label htmlFor="creator-engagement" className="text-[11px] font-semibold text-ink-500">Engagement %</label>
              <input
                id="creator-engagement"
                className="input mt-1.5"
                value={engagement}
                onChange={(event) => setEngagement(event.target.value)}
                placeholder="6.2"
              />
            </div>
            <div>
              <label htmlFor="creator-views" className="text-[11px] font-semibold text-ink-500">Avg. views / reel</label>
              <input
                id="creator-views"
                className="input mt-1.5"
                value={avgViews}
                onChange={(event) => setAvgViews(event.target.value)}
                placeholder="35k–60k / reel"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="creator-pitch" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
            How will you increase a local vendor&apos;s business? <span className="text-coral-300">*</span>
          </label>
          <textarea
            id="creator-pitch"
            className="input mt-2"
            rows={2}
            value={pitch}
            onChange={(event) => {
              setPitch(event.target.value);
              setError(null);
            }}
            placeholder="e.g. 60-second location reel + landmark pin + story with their phone number for 48 hours"
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="creator-charges" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              <IndianRupee size={12} /> Charges &amp; terms
            </label>
            <input
              id="creator-charges"
              className="input mt-2"
              value={charges}
              onChange={(event) => setCharges(event.target.value)}
              placeholder="e.g. Barter for stalls · ₹1,500/reel"
            />
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">Preferred collab types</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {(['Barter', 'Paid', 'Hybrid'] as CollabType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleCollabType(type)}
                  className={`chip border px-3 py-1.5 transition-colors ${
                    collabTypes.includes(type)
                      ? 'border-coral-400 bg-coral-500/15 text-coral-300'
                      : 'border-base-600 bg-base-900/50 text-ink-300'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-base-700 bg-base-900/50 p-4 sm:p-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">Other social channels (optional)</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-base-700 bg-base-900/60 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink-100">
                <input
                  type="checkbox"
                  id="creator-facebook-enabled"
                  checked={facebookOn}
                  onChange={(event) => setFacebookOn(event.target.checked)}
                  className="h-4 w-4 accent-coral-400"
                />
                <Facebook size={15} className="text-[#6ea8ff]" /> Facebook page
              </label>
              {facebookOn && (
                <input
                  id="creator-facebook"
                  className="input mt-2.5 !py-2.5 text-xs"
                  value={facebook}
                  onChange={(event) => setFacebook(event.target.value)}
                  placeholder="Page name or https://facebook.com/yourpage"
                />
              )}
            </div>
            <div className="rounded-xl border border-base-700 bg-base-900/60 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink-100">
                <input
                  type="checkbox"
                  id="creator-youtube-enabled"
                  checked={youtubeOn}
                  onChange={(event) => setYoutubeOn(event.target.checked)}
                  className="h-4 w-4 accent-coral-400"
                />
                <Youtube size={15} className="text-[#ff6b6b]" /> YouTube channel
              </label>
              {youtubeOn && (
                <input
                  id="creator-youtube"
                  className="input mt-2.5 !py-2.5 text-xs"
                  value={youtube}
                  onChange={(event) => setYoutube(event.target.value)}
                  placeholder="Channel handle or https://youtube.com/@yourchannel"
                />
              )}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">Categories you cover</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => toggleCategory(category)}
                className={`chip border transition-colors ${
                  categories.includes(category)
                    ? 'border-coral-400 bg-coral-500/15 text-coral-300'
                    : 'border-base-600 bg-base-800/70 text-ink-300'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="creator-bio" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
            Short bio
          </label>
          <textarea
            id="creator-bio"
            className="input mt-2"
            rows={2}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="Tell vendors about your local audience and past features..."
          />
        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              Profile photo <span className="font-semibold normal-case tracking-normal text-ink-500">(add, replace or remove)</span>
            </p>
            {image && (
              <button
                type="button"
                id="creator-remove-photo"
                onClick={() => setImage('')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-coral-500/35 bg-coral-500/10 px-3 py-1.5 text-xs font-bold text-coral-300 transition-colors hover:bg-coral-500/20"
              >
                <Trash2 size={13} /> Remove photo
              </button>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            {image ? (
              <PhotoOrFallback
                src={image}
                name={name || 'Influencer'}
                className="h-20 w-20 rounded-2xl border-2 border-coral-400 text-xl"
              />
            ) : (
              <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-base-600 bg-base-900/60 text-center text-[10px] font-semibold text-ink-500">
                <UserRound size={20} className="mb-1" />
                No photo
              </div>
            )}
            {SAMPLE_CREATOR_IMAGES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setImage(sample)}
                title="Use this sample photo"
                className={`h-16 w-16 overflow-hidden rounded-2xl border-2 transition-all ${
                  image === sample ? 'border-coral-400 ring-2 ring-coral-500/25' : 'border-base-600 hover:border-coral-400/50'
                }`}
              >
                <img src={sample} alt="Creator avatar option" className="h-full w-full object-cover" />
              </button>
            ))}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-base-600 bg-base-900/60 px-3.5 py-2.5 text-xs font-bold text-ink-300 transition-colors hover:border-coral-400/50 hover:text-ink-50">
              <Upload size={13} /> {image ? 'Replace with upload' : 'Upload photo'}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {error && <div className="mt-5"><ErrorBanner message={error} /></div>}

        <button type="button" onClick={submitCreator} className="btn-primary mt-6 w-full !bg-none !py-3.5" style={{ backgroundImage: 'linear-gradient(135deg,#ffb39a,#ff7a6b 55%,#ee5d51)' }}>
          Publish my influencer profile <ArrowRight size={16} />
        </button>
        <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-500">
          By publishing you confirm the reach numbers are self-reported and agree to keep collaborations transparent.
        </p>
      </div>

      {done && (
        <SuccessModal
          title={`Creator profile live, ${name.trim()}!`}
          subtitle="Local vendors can now inspect your Instagram reach, growth plan and charges, and send collaboration requests."
          detail={`@${instagram.trim().replace(/^@/, '')} · ${formatFollowers(Math.max(100, Number(followers) || 0))} followers · ${resolvedNiche}`}
          ctaLabel="Open Influencer Dashboard"
          onClose={() => setDone(false)}
          onGo={() => {
            setDone(false);
            setPage('dashboard');
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Already-registered states                                          */
/* ------------------------------------------------------------------ */

function VendorLive({ account }: { account: UserAccount }) {
  const vendors = useApp((s) => s.vendors);
  const setPage = useApp((s) => s.setPage);
  const vendor = vendors.find((item) => item.id === account.vendorId);
  const address = vendor ? getVendorAddress(vendor) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 animate-fade-in">
      <div className="card p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-400/15 text-teal-200">
          <CheckCircle2 size={28} />
        </span>
        <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-teal-200">Registration complete</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink-50">{vendor?.name ?? 'Your business is live'}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
          Your vendor registration is already submitted. Customers can discover you on Discover and reach you directly.
        </p>
        {vendor && (
          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-base-700 bg-base-900/60 p-4 text-left">
            <p className="text-xs font-bold text-ink-100">{vendor.category} · {vendor.area}, Vadodara</p>
            {address && (
              <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-500">
                <MapPin size={13} className="mt-0.5 shrink-0 text-brand-300" /> {address.address}
              </p>
            )}
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => setPage('dashboard')} className="btn-primary">
            Open Vendor Dashboard <ArrowRight size={16} />
          </button>
          <button onClick={() => setPage('profile')} className="btn-ghost">
            Edit business profile
          </button>
        </div>
      </div>
    </div>
  );
}

function CreatorLive({ account }: { account: UserAccount }) {
  const creators = useApp((s) => s.creators);
  const setPage = useApp((s) => s.setPage);
  const creator = useMemo(() => creators.find((item) => item.id === account.creatorId), [creators, account.creatorId]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 animate-fade-in">
      <div className="card p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-500/15 text-coral-300">
          <Sparkles size={28} />
        </span>
        <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-coral-300">Influencer registration complete</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink-50">{creator?.name ?? account.name}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
          Your influencer profile is already live. Local Vendors can find you on their Influencers page and send you collaboration requests.
        </p>
        {creator && (
          <div className="mx-auto mt-6 flex max-w-md items-center gap-4 rounded-2xl border border-base-700 bg-base-900/60 p-4 text-left">
            <PhotoOrFallback src={creator.image} name={creator.name} className="h-16 w-16 rounded-2xl text-base" />
            <div>
              <p className="text-sm font-bold text-ink-50">@{creator.instagram}</p>
              <p className="mt-0.5 text-xs text-ink-500">
                {creator.niche} · {formatFollowers(creator.followers)} followers
              </p>
              <p className="mt-0.5 text-xs font-semibold text-accent-300">{creator.charges}</p>
            </div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => setPage('dashboard')} className="btn-primary">
            Open Influencer Dashboard <ArrowRight size={16} />
          </button>
          <button onClick={() => setPage('profile')} className="btn-ghost">
            Edit creator profile
          </button>
        </div>
      </div>
    </div>
  );
}
