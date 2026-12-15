'use client';

import { Button } from '@joseph0926/ui/components/button';
import Image from 'next/image';
import { useState } from 'react';
import type { AppLocale } from '@/i18n/routing';

const labels = {
  ko: {
    preview: '저장된 미리보기',
    live: '실제 사진 목록',
    detail: '사진 상세 화면',
    remove: '미리보기 제거',
    reset: '처음부터 다시',
    tryPreview: '미리보기의 첫 사진 클릭',
    open: '첫 사진 크게 보기',
    hint: '사진을 한 번 눌러 보세요.',
    blocked: '미리보기가 클릭을 받았습니다. 사진은 열리지 않았습니다.',
    retry: '실제 목록이 보입니다. 같은 곳을 다시 눌러 보세요.',
    opened: '실제 목록이 클릭을 받아 사진이 열렸습니다.',
    clicks: '미리보기가 받은 클릭',
  },
  en: {
    preview: 'Saved preview',
    live: 'Live gallery',
    detail: 'Photo detail',
    remove: 'Remove preview',
    reset: 'Start over',
    tryPreview: 'Click the first photo in the preview',
    open: 'Open the first photo',
    hint: 'Click the photo once.',
    blocked: 'The preview received the click. The photo didn’t open.',
    retry: 'The gallery is ready. Click the same spot again.',
    opened: 'The gallery received the click and opened the photo.',
    clicks: 'Clicks on the preview',
  },
};

function Photo() {
  return (
    <Image
      src="/studio.webp"
      alt=""
      fill
      unoptimized
      className="object-cover"
    />
  );
}

export function LastframeClickDemo({ locale }: { locale: AppLocale }) {
  const t = labels[locale];
  const [stage, setStage] = useState<'preview' | 'live' | 'detail'>('preview');
  const [blocked, setBlocked] = useState(0);
  const covered = stage === 'preview';
  const feedback = {
    preview: blocked ? t.blocked : t.hint,
    live: t.retry,
    detail: t.opened,
  };

  return (
    <section className="not-prose border-border bg-card text-card-foreground my-8 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-sm">{t[stage]}</strong>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (covered) {
              setStage('live');
            } else {
              setBlocked(0);
              setStage('preview');
            }
          }}
        >
          {covered ? t.remove : t.reset}
        </Button>
      </div>
      <div className="bg-muted mt-3 grid h-64 place-items-center rounded-lg">
        {stage === 'detail' ? (
          <div className="relative aspect-square w-60 max-w-full overflow-hidden rounded-lg">
            <Photo />
          </div>
        ) : (
          <div className="relative size-36">
            <button
              type="button"
              className="absolute inset-0 cursor-zoom-in overflow-hidden rounded-lg"
              aria-label={t.open}
              inert={covered}
              onClick={() => setStage('detail')}
            >
              <Photo />
            </button>
            {covered && (
              <button
                type="button"
                className="absolute inset-0 cursor-pointer overflow-hidden rounded-lg"
                aria-label={t.tryPreview}
                onClick={() => setBlocked((count) => count + 1)}
              >
                <Photo />
              </button>
            )}
          </div>
        )}
      </div>
      <p role="status" className="mt-3 min-h-10 text-sm">
        {feedback[stage]}
      </p>
      <div className="mt-3 flex justify-between text-sm tabular-nums">
        <span>{t.clicks}</span>
        <output>{blocked}</output>
      </div>
    </section>
  );
}
