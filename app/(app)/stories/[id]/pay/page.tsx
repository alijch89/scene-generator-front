import type { Metadata } from 'next';
import { notFound, redirect, unstable_rethrow } from 'next/navigation';
import { PayStoryButton } from '@/components/app/story-actions';
import { SecondaryLink } from '@/components/app/ui';
import { ApiError } from '@/lib/api';
import { STORY_PRICE_RIAL_BY_LENGTH } from '@/lib/config';
import { requireParent, sapi } from '@/lib/dal';
import { faPrice } from '@/lib/fa';
import { LENGTH_LABEL, THEME_LABEL } from '@/lib/story-art';
import type { OrderDto, StoryDto, StoryProgressDto } from '@/lib/types';

export const metadata: Metadata = { title: 'پرداخت قصه' };

/**
 * Read-only confirmation screen for `/stories/[id]/pay` (SEC-2026-016).
 *
 * Never mutates orders or rotates payment gateway authorities on GET/prefetch:
 * only an explicit click on {@link PayStoryButton} sends `POST /stories/:id/order`.
 */
export default async function PayPage({
  params,
}: PageProps<'/stories/[id]/pay'>) {
  await requireParent();
  const { id } = await params;

  const story = await sapi.get<StoryDto>(`/stories/${id}`).catch((err) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });

  if (story.status === 'READY') redirect(`/stories/${id}/ready`);
  if (story.status === 'GENERATING' || story.status === 'FAILED') {
    redirect(`/stories/${id}/generating`);
  }

  const progress = await sapi
    .get<StoryProgressDto>(`/stories/${id}/progress`)
    .catch((err) => {
      unstable_rethrow(err);
      return null;
    });

  const order = progress?.orderId
    ? await sapi.get<OrderDto>(`/orders/${progress.orderId}`).catch((err) => {
        unstable_rethrow(err);
        return null;
      })
    : null;

  if (order?.status === 'PAID') redirect(`/stories/${id}/generating`);
  if (order?.status === 'REFUNDED') redirect(`/checkout/${order.id}`);

  const amount = order?.amount ?? STORY_PRICE_RIAL_BY_LENGTH[story.length];
  const summaryRows = [
    ['قصه', story.title ?? 'قصهٔ بی‌نام'],
    story.childName ? ['قهرمان', story.childName] : null,
    ['موضوع', THEME_LABEL[story.theme]],
    ['طول قصه', LENGTH_LABEL[story.length]],
    ['مبلغ قابل پرداخت', faPrice(amount)],
  ].filter(Boolean) as [string, string][];

  return (
    <section className="mx-auto max-w-130 animate-[pageIn_.5s_ease_both] py-[5vh] text-center">
      <span
        aria-hidden
        className="mx-auto mb-5.5 grid size-16.5 place-items-center rounded-[20px] border border-border bg-elev text-[26px] text-brand"
      >
        ✦
      </span>
      <h1 className="mb-2.5 font-display text-[clamp(23px,4vw,28px)]">
        تأیید و پرداخت قصه
      </h1>
      <p className="mb-5.5 text-[15px] leading-[1.95] text-muted">
        برای انتقال به درگاه امن بانکی دکمهٔ زیر را بزنید. ساخت قصه بلافاصله پس
        از تأیید پرداخت آغاز می‌شود.
      </p>

      <div className="mb-5.5 rounded-[20px] border border-border bg-surface p-4.5 text-right shadow-card">
        {summaryRows.map(([label, value]) => (
          <div key={label} className="flex gap-4 py-1.75 text-[13.5px]">
            <span className="text-muted">{label}</span>
            <span className="ms-auto text-left font-semibold">{value}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-center gap-2.75">
        <PayStoryButton storyId={story.id} variant="primary">
          ادامه به درگاه پرداخت
        </PayStoryButton>
        <SecondaryLink href="/library">بازگشت به قصه‌های من</SecondaryLink>
      </div>
    </section>
  );
}
/**
 * @file page.tsx
 * @description Renders a read-only story payment confirmation page with an explicit client POST payment action.
 */
