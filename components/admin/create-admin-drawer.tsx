/**
 * @file create-admin-drawer.tsx
 * @description SuperAdmin-only drawer for provisioning a new Admin account with a forced-change bootstrap password.
 */

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Modal, ModalHeader } from '@/components/app/dialog';
import { Alert, Input, PasswordInput } from '@/components/form';
import { ApiError, api } from '@/lib/api';
import type { AdminUserRow } from '@/lib/types';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

/**
 * Allows a SuperAdmin to create an Admin account from `/admin/users`
 * (`POST /admin/users/admins`, SEC-2026-020).
 */
export function CreateAdminDrawer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<AdminUserRow | null>(null);

  const trimmedName = fullName.trim();
  const trimmedPhone = phone.trim();
  const validPhone = /^09[0-9]{9}$/.test(trimmedPhone);
  const validName = trimmedName.length >= 2 && trimmedName.length <= 60;
  const validPassword =
    password.length >= MIN_PASSWORD_LENGTH &&
    password.length <= MAX_PASSWORD_LENGTH;
  const canSubmit = !busy && validName && validPhone && validPassword;

  function close() {
    if (busy) return;
    setOpen(false);
    setFullName('');
    setPhone('');
    setPassword('');
    setError(null);
    setCreated(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const row = await api.post<AdminUserRow>('/admin/users/admins', {
        fullName: trimmedName,
        phone: trimmedPhone,
        password,
      });
      setCreated(row);
      setFullName('');
      setPhone('');
      setPassword('');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'ساخت حساب مدیر انجام نشد. دوباره تلاش کنید.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setCreated(null);
          setOpen(true);
        }}
        className="cursor-pointer rounded-lg bg-brand px-3.25 py-2 text-[12.5px] font-bold text-brand-fg"
      >
        + افزودن مدیر
      </button>

      <Modal
        open={open}
        onClose={close}
        label="افزودن مدیر جدید"
        variant="drawer"
      >
        <ModalHeader title="افزودن مدیر جدید" onClose={close} />

        <p className="mb-4 text-[12.5px] leading-[1.9] text-muted">
          حساب مدیر جدید با نقش «مدیر» ساخته می‌شود و در اولین ورود ملزم به
          تغییر این گذرواژهٔ موقت خواهد بود.
        </p>

        {created ? (
          <div className="mb-4 rounded-xl border border-success bg-elev px-4 py-3.5 text-[12.5px]">
            <strong className="flex items-center gap-2 font-bold">
              <span aria-hidden className="text-success">
                ✓
              </span>
              حساب مدیر ساخته شد
            </strong>
            <p className="mt-1 text-muted">
              {created.fullName} ({created.phone})
            </p>
            <Link
              href={`/admin/users/${created.id}`}
              onClick={close}
              className="mt-2 inline-block font-bold"
            >
              مشاهدهٔ پروندهٔ مدیر ←
            </Link>
          </div>
        ) : null}

        {error ? (
          <Alert tone="error" icon="✕">
            {error}
          </Alert>
        ) : null}

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5 text-[12.5px] font-semibold">
            <span>نام و نام خانوادگی</span>
            <Input
              name="fullName"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              minLength={2}
              maxLength={60}
              placeholder="سارا احمدی"
              invalid={trimmedName.length > 0 && !validName}
              required
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[12.5px] font-semibold">
            <span>شمارهٔ موبایل</span>
            <Input
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="09[0-9]{9}"
              dir="ltr"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="09123456789"
              invalid={trimmedPhone.length > 0 && !validPhone}
              required
            />
            {trimmedPhone.length > 0 && !validPhone ? (
              <span className="text-[11.5px] font-normal text-muted">
                شمارهٔ موبایل باید ۱۱ رقم و با 09 شروع شود.
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5 text-[12.5px] font-semibold">
            <span>گذرواژهٔ موقت</span>
            <PasswordInput
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              placeholder="حداقل ۸ نویسه"
              invalid={password.length > 0 && !validPassword}
              required
            />
            {password.length > 0 && password.length < MIN_PASSWORD_LENGTH ? (
              <span className="text-[11.5px] font-normal text-muted">
                گذرواژه باید حداقل ۸ نویسه باشد.
              </span>
            ) : null}
          </label>

          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!canSubmit}
              className="cursor-pointer rounded-lg bg-brand px-4 py-2.25 text-[12.5px] font-bold text-brand-fg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'در حال ساخت…' : 'ساخت حساب مدیر'}
            </button>
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className="cursor-pointer rounded-lg border border-border bg-surface px-4 py-2.25 text-[12.5px] font-semibold disabled:opacity-60"
            >
              بستن
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
