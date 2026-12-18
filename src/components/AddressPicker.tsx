import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import type { AddressValue } from '@/lib/types';
import { buildGoogleMapsEmbedUrl, buildGoogleMapsUrl } from '@/lib/address';

const GOOGLE_MAPS_KEY = ((import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '') as string).trim();

interface GoogleLatLng {
  lat: () => number;
  lng: () => number;
}

interface GooglePlaceResult {
  formatted_address?: string;
  name?: string;
  place_id?: string;
  geometry?: { location?: GoogleLatLng };
}

interface GoogleAutocompleteHandle {
  addListener: (event: 'place_changed', callback: () => void) => { remove: () => void };
  getPlace: () => GooglePlaceResult;
}

interface GoogleNamespace {
  maps: {
    places: {
      Autocomplete: new (
        input: HTMLInputElement,
        options: Record<string, unknown>,
      ) => GoogleAutocompleteHandle;
    };
  };
}

let googleMapsPromise: Promise<GoogleNamespace | null> | null = null;

function loadGoogleMaps(apiKey: string): Promise<GoogleNamespace | null> {
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve) => {
    const existing = (window as unknown as { google?: GoogleNamespace }).google;
    if (existing?.maps?.places) {
      resolve(existing);
      return;
    }

    const callbackName = '__collablocalGoogleMapsReady';
    const globalWindow = window as unknown as Record<string, unknown>;
    let settled = false;
    const finish = (value: GoogleNamespace | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    globalWindow[callbackName] = () => {
      finish((window as unknown as { google?: GoogleNamespace }).google ?? null);
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&loading=async&callback=${callbackName}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => finish(null);
    document.head.appendChild(script);
    window.setTimeout(() => finish((window as unknown as { google?: GoogleNamespace }).google ?? null), 9000);
  });

  return googleMapsPromise;
}

interface OsmSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface AddressPickerProps {
  value: AddressValue;
  onChange: (next: AddressValue) => void;
  error?: string | null;
}

export function AddressPicker({ value, onChange, error }: AddressPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const onChangeRef = useRef(onChange);
  const [googleReady, setGoogleReady] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(Boolean(GOOGLE_MAPS_KEY));
  const [googleKeyConfigured] = useState(Boolean(GOOGLE_MAPS_KEY));
  const [suggestions, setSuggestions] = useState<OsmSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!GOOGLE_MAPS_KEY) return;
    let cancelled = false;
    let listener: { remove: () => void } | undefined;

    void loadGoogleMaps(GOOGLE_MAPS_KEY).then((google) => {
      if (cancelled) return;
      setGoogleLoading(false);
      if (!google?.maps?.places || !inputRef.current) return;

      try {
        const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: 'in' },
          fields: ['formatted_address', 'geometry', 'place_id', 'name'],
        });
        listener = autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          const address = (place.formatted_address ?? place.name ?? '').trim();
          if (!address) return;
          const latitude = place.geometry?.location?.lat();
          const longitude = place.geometry?.location?.lng();
          onChangeRef.current({
            address,
            placeId: place.place_id,
            latitude,
            longitude,
            mapsUrl: buildGoogleMapsUrl(address, place.place_id, latitude, longitude),
            source: 'google_places',
          });
          setSuggestions([]);
          setLookupError(null);
        });
        setGoogleReady(true);
      } catch {
        setGoogleReady(false);
      }
    });

    return () => {
      cancelled = true;
      listener?.remove();
    };
  }, []);

  const handleManualChange = (address: string) => {
    setLookupError(null);
    setSuggestions([]);
    setSearched(false);
    onChange({
      address,
      mapsUrl: address.trim() ? buildGoogleMapsUrl(address) : undefined,
      source: address.trim() ? 'manual' : undefined,
    });
  };

  const searchAddress = async () => {
    const query = value.address.trim();
    if (query.length < 4) {
      setLookupError('Type at least 4 characters of your shop, street or landmark first.');
      return;
    }
    setSearching(true);
    setLookupError(null);
    setSearched(false);
    try {
      const fullQuery = /vadodara/i.test(query) ? query : `${query}, Vadodara, Gujarat`;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(fullQuery)}`,
        { headers: { Accept: 'application/json' } },
      );
      if (!response.ok) throw new Error('lookup failed');
      const data = (await response.json()) as OsmSuggestion[];
      setSuggestions(Array.isArray(data) ? data : []);
      setSearched(true);
      if (!Array.isArray(data) || data.length === 0) {
        setLookupError('No exact match found. Add your lane / landmark and try again, or keep the address you typed.');
      }
    } catch {
      setLookupError('Address lookup is unavailable right now. Type your full address manually — we will still create a Google Maps link.');
    } finally {
      setSearching(false);
    }
  };

  const chooseSuggestion = (suggestion: OsmSuggestion) => {
    const latitude = Number(suggestion.lat);
    const longitude = Number(suggestion.lon);
    const address = suggestion.display_name;
    onChange({
      address,
      latitude: Number.isFinite(latitude) ? latitude : undefined,
      longitude: Number.isFinite(longitude) ? longitude : undefined,
      mapsUrl: buildGoogleMapsUrl(address, undefined, latitude, longitude),
      source: 'osm',
    });
    setSuggestions([]);
    setLookupError(null);
    setSearched(false);
  };

  const hasAddress = value.address.trim().length >= 8;
  const mapsUrl = value.mapsUrl || (value.address.trim() ? buildGoogleMapsUrl(value.address) : '');
  const previewUrl = hasAddress ? buildGoogleMapsEmbedUrl(value.address, value.latitude, value.longitude) : '';

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label
          htmlFor="vendor-google-address"
          className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500"
        >
          <MapPin size={12} className="text-brand-300" /> Google Maps business address
          <span className="text-coral-300">*</span>
        </label>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-500">
          {googleKeyConfigured ? (
            <>
              <Sparkles size={11} className="text-teal-300" />
              {googleReady ? 'Google Places autocomplete is active' : googleLoading ? 'Connecting Google Places…' : 'Google Maps link enabled'}
            </>
          ) : (
            <>
              <Sparkles size={11} className="text-brand-300" /> Google Maps link + map preview included
            </>
          )}
        </span>
      </div>

      <div className="relative mt-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
            <input
              ref={inputRef}
              id="vendor-google-address"
              className="input !pl-10"
              value={value.address}
              onChange={(event) => handleManualChange(event.target.value)}
              placeholder="e.g. Shop 4, R.C. Dutt Road, Alkapuri, Vadodara"
              autoComplete="off"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !googleReady) {
                  event.preventDefault();
                  void searchAddress();
                }
              }}
            />
          </div>
          {!googleReady && (
            <button
              type="button"
              onClick={() => void searchAddress()}
              disabled={searching}
              className="btn-ghost shrink-0 !border-brand-500/30 !bg-brand-500/[0.07] !px-4 !py-2.5 !text-xs !text-brand-200"
            >
              {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              {searching ? 'Searching…' : 'Find address'}
            </button>
          )}
        </div>

        {suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-base-600 bg-base-900 shadow-2xl shadow-black/60">
            <p className="border-b border-base-700 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-500">
              Pick your exact address
            </p>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.place_id}
                type="button"
                onClick={() => chooseSuggestion(suggestion)}
                className="flex w-full items-start gap-3 border-b border-base-800 px-4 py-3 text-left transition-colors last:border-0 hover:bg-base-800"
              >
                <MapPin size={15} className="mt-0.5 shrink-0 text-brand-300" />
                <span className="text-xs leading-relaxed text-ink-100">{suggestion.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] leading-relaxed text-ink-500">
          {googleReady
            ? 'Start typing and choose a suggestion from Google. You can also edit the full address manually.'
            : googleKeyConfigured && googleLoading
              ? 'Loading Google Places suggestions — you can keep typing in the meantime.'
              : 'Type your full address and press “Find address” to pin it, or simply enter it manually.'}
        </p>
        {value.source && (
          <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/25 bg-teal-400/10 px-2.5 py-1 text-[10px] font-bold text-teal-200">
            <CheckCircle2 size={11} />
            {value.source === 'google_places'
              ? 'Google Places selected'
              : value.source === 'osm'
                ? 'Location pinned'
                : 'Google Maps link ready'}
          </span>
        )}
      </div>

      {lookupError && (
        <p className="mt-2 rounded-xl border border-accent-400/25 bg-accent-500/10 px-3 py-2 text-[11px] leading-relaxed text-accent-200">
          {lookupError}
        </p>
      )}
      {searched && suggestions.length > 0 && (
        <p className="mt-2 text-[11px] font-semibold text-ink-500">Select the closest match, or refine your search.</p>
      )}
      {error && (
        <p className="mt-2 rounded-xl border border-coral-500/30 bg-coral-500/10 px-3 py-2 text-xs text-coral-300">{error}</p>
      )}

      {hasAddress && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-base-700 bg-base-900">
          <div className="relative h-44 w-full sm:h-48">
            <iframe
              title="Google Maps preview of your business address"
              src={previewUrl}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-base-950/80 to-transparent" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-base-700 bg-base-850 px-3.5 py-2.5">
            <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink-300">{value.address}</p>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-brand-300 transition-colors hover:text-brand-200"
              >
                Open in Google Maps <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
