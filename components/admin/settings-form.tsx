/**
 * @file settings-form.tsx
 * @description Implements validated administrator editing and reset of operational settings.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SETTINGS_FORM } from '@/lib/admin';
import { api } from '@/lib/api';
import type { AdminSettingsDto } from '@/lib/types';

/**
 * تنظیمات سیستم. Every field writes a real Setting row, and the generator
 * reads those rows at the start of each stage — so «حداکثر کار هم‌زمان» bites
 * on the next job, not the next deploy.
 *
 * Prices are deliberately absent: they are fixed server-side by video length,
 * so neither this form nor another frontend can create an unsupported amount.
 */
export function SettingsForm({
  initial,
  canEdit = true,
}: {
  initial: AdminSettingsDto;
  canEdit?: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState<AdminSettingsDto>(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (key: string, value: string) => {
    if (!canEdit) return;
    setValues((prev) => ({ ...prev, [key]: value }));
    setSaved(null);
  };

  /** Submits changed settings and refreshes server data. */
  async function save() {
    if (!canEdit) return;
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const res = await api.patch<{
        settings: AdminSettingsDto;
        changed: { key: string }[];
      }>('/admin/settings', values);

      setValues(res.settings);
      setSaved(
        res.changed.length === 0
          ? 'چیزی تغییر نکرده بود.'
          : `${res.changed.length} تنظیم ذخیره و در گزارش رخدادها ثبت شد.`,
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره نشد.');
    } finally {
      setBusy(false);
    }
  }

  /** Restores backend defaults after explicit administrator confirmation. */
  async function reset() {
    if (!canEdit) return;
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const res = await api.post<{ settings: AdminSettingsDto }>(
        '/admin/settings/reset',
      );
      setValues(res.settings);
      setSaved('مقادیر پیش‌فرض بازگردانده شد.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'انجام نشد.');
    } finally {
      setBusy(false);
    }
  }

  const input =
    'rounded-lg border border-border bg-elev px-2.75 py-2.25 text-[12.5px] text-ink disabled:cursor-not-allowed disabled:opacity-65';

  return (
    <div className="flex max-w-205 flex-col gap-3.5">
      {!canEdit ? (
        <p
          role="note"
          className="rounded-[10px] border border-border bg-elev px-3.5 py-3 text-[12.5px] leading-[1.9] text-muted"
        >
          شما با نقش «مدیر» وارد شده‌اید و می‌توانید تنظیمات فعلی را مشاهده کنید؛
          تغییر یا بازگردانی تنظیمات ایمنی و نگهداری داده فقط برای «مدیر ارشد»
          مجاز است.
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-[10px] border border-error bg-[color-mix(in_srgb,var(--sh-error)_10%,var(--sh-surface))] px-3.5 py-3 text-[12.5px] text-error"
        >
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-[12.5px] font-semibold text-success">
          ✓ {saved}
        </p>
      ) : null}

      {SETTINGS_FORM.map((group) => (
        <section
          key={group.title}
          className="rounded-xl border border-border bg-surface p-4.5 shadow-card"
        >
          <strong className="mb-3.5 block text-[13px]">{group.title}</strong>

          {group.fields[0].kind === 'switch' ? (
            <div>
              {group.fields.map((field, index) => (
                <label
                  key={field.key}
                  className={
                    index < group.fields.length - 1
                      ? 'flex items-center gap-3 border-b border-border py-2.75'
                      : 'flex items-center gap-3 py-2.75'
                  }
                >
                  <span className="flex-1">
                    <strong className="block text-[12.5px]">
                      {field.label}
                    </strong>
                    {field.hint ? (
                      <span className="block text-[11.5px] leading-[1.8] text-muted">
                        {field.hint}
                      </span>
                    ) : null}
                  </span>
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={values[field.key] === 'true'}
                    onChange={(event) =>
                      set(field.key, String(event.target.checked))
                    }
                    className="size-4.75 accent-brand disabled:cursor-not-allowed disabled:opacity-65"
                  />
                </label>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
              {group.fields.map((field) => (
                <label key={field.key} className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-bold">{field.label}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    disabled={!canEdit}
                    min={field.min}
                    max={field.max}
                    value={values[field.key] ?? ''}
                    onChange={(event) => set(field.key, event.target.value)}
                    className={input}
                  />
                  {field.hint ? (
                    <span className="text-[11.5px] leading-[1.8] text-muted">
                      {field.hint}
                    </span>
                  ) : null}
                </label>
              ))}
            </div>
          )}

          {group.note ? (
            <p className="mt-3.5 text-[11.5px] leading-[1.9] text-muted">
              {group.note}
            </p>
          ) : null}
        </section>
      ))}

      {canEdit ? (
        <div className="flex flex-wrap gap-2.25">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="rounded-[9px] bg-brand px-5 py-2.75 text-[13px] font-bold text-brand-fg disabled:opacity-60"
          >
            {busy ? 'در حال ذخیره…' : 'ذخیرهٔ تنظیمات'}
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={busy}
            className="rounded-[9px] border border-border bg-elev px-4.5 py-2.75 text-[13px] font-semibold disabled:opacity-60"
          >
            بازگردانی مقادیر پیش‌فرض
          </button>
        </div>
      ) : null}
    </div>
  );
}
