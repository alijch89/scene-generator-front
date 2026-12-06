import { render, screen } from '@testing-library/react';
import { auditEventLabel } from '@/lib/admin';
import type { AdminSettingsDto } from '@/lib/types';
import { SettingsForm } from './settings-form';

const refresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

const INITIAL: AdminSettingsDto = {
  'generation.maxConcurrentJobs': '12',
  'generation.illustrationQueueCap': '40',
  'generation.retryOnError': '2',
  'generation.stageTimeoutSec': '120',
  'safety.autoFlagSensitiveWords': 'true',
  'safety.adultFaceCheck': 'true',
  'safety.humanReviewUnderFive': 'true',
  'retention.photoDeleteDeadlineHours': '72',
  'retention.auditLogDays': '365',
};

describe('SettingsForm (SEC-2026-011)', () => {
  it('renders read-only controls and hides mutation actions for ordinary Admin accounts', () => {
    render(<SettingsForm initial={INITIAL} canEdit={false} />);

    expect(screen.getByRole('note')).toHaveTextContent('مدیر ارشد');
    for (const input of screen.getAllByRole('spinbutton')) {
      expect(input).toBeDisabled();
    }
    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).toBeDisabled();
    }
    expect(
      screen.queryByRole('button', { name: 'ذخیرهٔ تنظیمات' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'بازگردانی مقادیر پیش‌فرض' }),
    ).not.toBeInTheDocument();
  });

  it('enables editing for SuperAdmin and enforces min=90 on retention.auditLogDays', () => {
    render(<SettingsForm initial={INITIAL} canEdit />);

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    const retentionInput = screen.getByLabelText(/نگهداری گزارش رخدادها/);
    expect(retentionInput).toBeEnabled();
    expect(retentionInput).toHaveAttribute('min', '90');
    expect(
      screen.getByRole('button', { name: 'ذخیرهٔ تنظیمات' }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'بازگردانی مقادیر پیش‌فرض' }),
    ).toBeEnabled();
  });

  it('exposes Persian labels for the SEC-2026-011 audit read and export events', () => {
    expect(auditEventLabel('admin.audit.exported')).toBe(
      'دریافت خروجی گزارش رخدادها',
    );
    expect(auditEventLabel('admin.story.api_calls_viewed')).toBe(
      'مشاهدهٔ ارتباط‌های سرویس تولید قصه',
    );
    expect(auditEventLabel('admin.story.inspected')).toBe(
      'مشاهدهٔ جزئیات و ورودی قصه',
    );
  });
});
