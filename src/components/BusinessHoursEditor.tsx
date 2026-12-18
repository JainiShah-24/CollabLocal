import { Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_VENDOR_SLOT,
  HOUR_OPTIONS,
  MINUTE_OPTIONS,
  formatVendorHours,
  type Meridiem,
  type VendorTimeSlot,
} from '@/lib/types';

/** Reusable flexible AM/PM business-hours editor (onboarding + profile). */
export function BusinessHoursEditor({
  slots,
  onChange,
  idPrefix = 'hours',
}: {
  slots: VendorTimeSlot[];
  onChange: (slots: VendorTimeSlot[]) => void;
  idPrefix?: string;
}) {
  const updateSlot = (index: number, patch: Partial<VendorTimeSlot>) => {
    onChange(slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));
  };
  const addSlot = () =>
    onChange([
      ...slots,
      { ...DEFAULT_VENDOR_SLOT, fromHour: '5', fromPeriod: 'PM', toHour: '9', toPeriod: 'PM' },
    ]);
  const removeSlot = (index: number) => {
    if (slots.length <= 1) return;
    onChange(slots.filter((_, i) => i !== index));
  };

  const renderSide = (slot: VendorTimeSlot, index: number, side: 'from' | 'to') => {
    const hourKey = `${side}Hour` as const;
    const minuteKey = `${side}Minute` as const;
    const periodKey = `${side}Period` as const;
    const label = side === 'from' ? 'From' : 'To';
    return (
      <div className="flex items-center gap-1.5">
        <span className="sr-only">{label}</span>
        <select
          id={`${idPrefix}-${index}-${side}-hour`}
          aria-label={`${label} hour slot ${index + 1}`}
          className="input !w-[4.6rem] !px-2 !py-2 text-xs"
          value={slot[hourKey]}
          onChange={(event) => updateSlot(index, { [hourKey]: event.target.value } as Partial<VendorTimeSlot>)}
        >
          {HOUR_OPTIONS.map((hour) => (
            <option key={hour} value={hour}>
              {hour}
            </option>
          ))}
        </select>
        <span className="text-xs font-bold text-ink-500">:</span>
        <select
          id={`${idPrefix}-${index}-${side}-minute`}
          aria-label={`${label} minute slot ${index + 1}`}
          className="input !w-[4.1rem] !px-2 !py-2 text-xs"
          value={slot[minuteKey]}
          onChange={(event) => updateSlot(index, { [minuteKey]: event.target.value } as Partial<VendorTimeSlot>)}
        >
          {MINUTE_OPTIONS.map((minute) => (
            <option key={minute} value={minute}>
              {minute}
            </option>
          ))}
        </select>
        <select
          id={`${idPrefix}-${index}-${side}-period`}
          aria-label={`${label} AM/PM slot ${index + 1}`}
          className="input !w-[4.4rem] !px-2 !py-2 text-xs"
          value={slot[periodKey]}
          onChange={(event) =>
            updateSlot(index, { [periodKey]: event.target.value as Meridiem } as Partial<VendorTimeSlot>)
          }
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      {slots.map((slot, index) => (
        <div
          key={index}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-base-700 bg-base-900/50 p-2.5"
        >
          <span className="chip bg-base-800 text-[10px] font-bold uppercase tracking-wider text-ink-500">
            Slot {index + 1}
          </span>
          {renderSide(slot, index, 'from')}
          <span className="text-xs font-bold text-ink-500">to</span>
          {renderSide(slot, index, 'to')}
          {slots.length > 1 && (
            <button
              type="button"
              onClick={() => removeSlot(index)}
              className="ml-auto rounded-lg p-1.5 text-ink-500 transition-colors hover:bg-coral-500/10 hover:text-coral-300"
              aria-label={`Remove time slot ${index + 1}`}
              title="Remove slot"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          id={`${idPrefix}-add-slot`}
          onClick={addSlot}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-500/40 bg-brand-500/10 px-3 py-1.5 text-xs font-bold text-brand-300 transition-colors hover:bg-brand-500/20"
        >
          <Plus size={13} /> Add another time slot
        </button>
        <p className="text-[11px] font-semibold text-ink-500">{formatVendorHours(slots)}</p>
      </div>
    </div>
  );
}
