import { Button } from '@joseph0926/ui/components/button';
import Link from 'next/link';
import { SiteDocument } from '@/app/site-document';
import { Constellation } from '@/components/studio/constellation';
import { studio } from '@/components/studio/enabled';

export default function GlobalNotFound() {
  return (
    <SiteDocument locale="ko">
      <NotFound />
    </SiteDocument>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      {studio && (
        <div className="studio-lost">
          <Constellation shape="lost" />
        </div>
      )}
      <div className="text-center">
        <h1 className="text-foreground mb-2 text-8xl font-bold">404</h1>
        <h2 className="text-foreground mb-4 text-2xl font-semibold">
          페이지를 찾을 수 없습니다
        </h2>
        <p className="text-muted-foreground mb-6 text-lg">
          요청한 페이지가 없거나 주소가 바뀌었을 수 있습니다.
        </p>
      </div>
      <div className="flex gap-4">
        <Button asChild>
          <Link href="/">홈으로 이동</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/blog">블로그 보기</Link>
        </Button>
      </div>
    </div>
  );
}
