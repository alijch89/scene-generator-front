import type { Metadata } from 'next';
import { AdminHeader } from '@/components/admin/ui';
import { SettingsForm } from '@/components/admin/settings-form';
import { requireAdmin, sapi } from '@/lib/dal';
import type { AdminSettingsDto } from '@/lib/types';

export const metadata: Metadata = { title: 'تنظیمات سیستم' };

/** Server page that retrieves all effective system settings. */
export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  const canEdit = admin.roles.includes('SuperAdmin');

  const settings = await sapi.get<AdminSettingsDto>('/admin/settings');

  return (
    <section className="animate-[pageIn_.35s_ease_both]">
      <AdminHeader
        title="تنظیمات سیستم"
        count={
          canEdit
            ? 'هر تغییر در گزارش رخدادها ثبت می‌شود'
            : 'فقط خواندنی — ویرایش ویژهٔ مدیر ارشد است'
        }
      />
      <SettingsForm initial={settings} canEdit={canEdit} />
    </section>
  );
}
/**
 * @file page.tsx
 * @description Loads effective operational settings and delegates editing to the client settings form.
 */
