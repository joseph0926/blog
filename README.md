# 김영훈 기술 블로그

React와 TypeScript로 제품 문제를 해결하며 배운 내용을 기록하고, 고민과 해결 과정을 구체적인 사례로 남기는 개인 기술 블로그입니다.

[블로그 바로가기](https://www.joseph0926.com) · [English](https://www.joseph0926.com/en)

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-12-f69220)](https://pnpm.io/)

![김영훈 기술 블로그 홈 화면](./docs/readme-preview.png)

## 주요 기능

- 한국어·영어 라우팅과 콘텐츠 제공, 영어 번역이 없을 때 한국어 원문으로 대체
- 저장소의 MDX 파일을 기반으로 한 글 목록, 상세 페이지, 읽기 시간 계산
- 제목·설명 검색과 주제·연도 필터를 URL에 동기화해 공유 가능한 탐색 상태 제공
- React 예제와 시뮬레이터 같은 인터랙티브 컴포넌트를 MDX에서 지연 로드
- 글별 메타데이터, 언어 대체 링크, JSON-LD, sitemap, robots 설정 제공
- 반응형 레이아웃, 다크 모드, 본문 바로가기 링크 지원

## 기술 구성

| 영역         | 기술                                                                    |
| ------------ | ----------------------------------------------------------------------- |
| 애플리케이션 | Next.js 16 App Router, React 19, TypeScript 6                           |
| 콘텐츠       | MDX, `next-mdx-remote`, `gray-matter`, `remark-gfm`, `rehype-highlight` |
| 데이터       | tRPC, TanStack Query, Zod                                               |
| UI           | Tailwind CSS 4, Radix UI, Motion                                        |
| 다국어       | `next-intl`, `date-fns`                                                 |
| 품질         | Vitest, Playwright, ESLint, Prettier, GitHub Actions                    |
| 워크스페이스 | pnpm 12, Turborepo 2                                                    |

## 프로젝트 구조

```text
.
├── apps/blog
│   ├── messages/          # 한국어·영어 UI 문구
│   ├── public/            # 로고와 글 이미지
│   └── src
│       ├── app/           # App Router, API, SEO 엔드포인트
│       ├── components/    # 페이지·도메인 컴포넌트
│       ├── mdx/           # 글과 인터랙티브 MDX 컴포넌트
│       ├── server/trpc/   # tRPC 서버
│       └── services/      # MDX 조회와 콘텐츠 변환
├── packages/ui/           # 공유 UI 컴포넌트
├── e2e/                   # Playwright 브라우저 테스트
└── scripts/verify.sh      # 전체 검증 스크립트
```

## 로컬 실행

Node.js 24.22.3과 pnpm 12.21.0이 필요합니다. 저장소 루트에서 실행합니다.

```sh
fnm use
corepack enable
pnpm install
pnpm dev
```

개발 서버는 [http://localhost:3000](http://localhost:3000)에서 열립니다. 기본 로컬 실행에 필수 환경 변수는 없습니다.

## 명령어

| 명령어                                                        | 설명                                |
| ------------------------------------------------------------- | ----------------------------------- |
| `pnpm dev`                                                    | Turborepo 개발 서버 실행            |
| `pnpm build`                                                  | 전체 워크스페이스 빌드              |
| `pnpm type-check`                                             | TypeScript 타입 검사                |
| `pnpm --filter @joseph0926/blog lint`                         | 블로그 ESLint 검사                  |
| `pnpm --filter @joseph0926/blog format:check`                 | 블로그 JS/TS 소스 Prettier 검사     |
| `pnpm --filter @joseph0926/blog test:ci`                      | Vitest 단위·통합 테스트 실행        |
| `pnpm exec playwright test --config=e2e/playwright.config.ts` | Playwright E2E 테스트 실행          |
| `pnpm lint:fix`                                               | 전체 워크스페이스 ESLint 자동 수정  |
| `./scripts/verify.sh --profile content --stage quick`         | MDX와 번역의 빠른 검증              |
| `./scripts/verify.sh --profile product --stage final`         | 제품 코드와 build 최종 검증         |
| `./scripts/verify.sh --profile integrated --stage final`      | 콘텐츠와 제품 경계의 통합 최종 검증 |

글이나 번역을 수정하면 콘텐츠 검사를 실행하고, 앱 코드를 수정하면 해당 동작의 테스트를 실행합니다. 전체 빌드와 브라우저 테스트가 필요하면 GitHub의 **Actions → 전체 검증 → Run workflow**에서 브랜치를 선택해 실행합니다.

브라우저 테스트는 Chrome for Testing 156.0.8078.80을 사용하며, 버전은 `e2e/browser.cjs`에서 고정합니다. 브라우저는 저장소의 `.cache/browsers/`에 설치합니다.

```sh
corepack pnpm browser:install
```

Linux에서 시스템 라이브러리도 필요하면 먼저 `corepack pnpm exec playwright install-deps chromium`을 실행합니다. 일반 Chrome이나 Edge로 자동 대체하지 않습니다. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`로 다른 실행 파일을 지정해도 고정 버전과 일치해야 검사를 시작합니다. 브라우저 샌드박스를 켜며, 새 보안 공지가 나오면 고정 버전을 갱신하고 E2E를 확인합니다.

## 검색과 AI 인용 성과 비교

저장소 루트에서 마지막 집계일을 지정하면 [비교 도구](scripts/search-report.mjs)가 그날까지 28일과 직전 28일을 비교합니다. 아래 날짜를 넣으면 10월 24일부터 11월 20일까지와 11월 21일부터 12월 18일까지를 비교합니다.

```sh
node scripts/search-report.mjs 2026-12-18
```

자료는 버전 관리에서 제외된 `artifacts/search/`에 둡니다. 도구는 로컬 파일만 읽고 표를 출력합니다. 방문자에게 새 추적 코드를 보내지 않습니다.

1. Google 검색 실적 도구인 Search Console에서 같은 사이트와 필터로 비교할 56일을 모두 포함한 날짜별 차트를 내려받습니다. 전체 검색은 `google.csv`, [생성형 AI 실적](https://support.google.com/webmasters/answer/16984139)은 `googleAi.csv`로 저장합니다. 첫 세 열은 `날짜,클릭수,노출수` 또는 `Date,Clicks,Impressions` 순서입니다. 날짜가 빠지거나 중복되면 검사가 중단됩니다.
2. [Bing AI 실적](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/)의 총 인용 수(Total Citations)와 [Vercel 방문 통계](https://vercel.com/docs/analytics/filtering)에서 유입 출처(Referrers)를 각각 ChatGPT와 Perplexity로 좁힌 방문자 수(Visitors)를 같은 두 기간으로 조회합니다.
3. 각 기간의 합계를 종료일 이름으로 저장합니다. 위 예시에서는 `2026-11-20.json`과 `2026-12-18.json`입니다. 아래 양식에서 아는 값만 정수로 바꿉니다. Google 합계를 직접 입력할 때는 해당 차트 파일을 함께 두지 않습니다.

```json
{
  "googleClicks": null,
  "googleImpressions": null,
  "googleAiClicks": null,
  "googleAiImpressions": null,
  "bingCitations": null,
  "chatgptVisitors": null,
  "perplexityVisitors": null
}
```

보고서가 없거나 지표가 표시되지 않으면 `null`로 두거나 생략합니다. 도구는 이를 미확인으로 표시합니다. 확인된 0만 `0`으로 적습니다. 클릭률은 기간 전체 클릭 수를 노출 수로 나눈 비율이며 증감은 퍼센트포인트(%p)입니다. Google 전체 검색과 AI 실적을 합산하지 않습니다. Bing의 인용 수와 다른 서비스에서 링크를 따라온 방문자 수도 별도로 봅니다.

## 새 글의 검색 정보 검사

- `./scripts/verify.sh --profile content --stage quick`은 언어별로 제목과 설명의 중복을 찾습니다. 대소문자와 연속 공백만 다르면 같은 값으로 봅니다.
- `./scripts/verify.sh --profile integrated --stage final`은 빌드 후 [검색 검사](apps/blog/scripts/validate-search.mjs)를 실행합니다. 글 파일 목록에서 검사 대상을 만들고 본문과 검색용 글 정보, 대표 주소, 번역본 연결, 내부 글 링크, 사이트맵을 확인합니다. 검색엔진 접근 규칙은 운영 환경에서 주요 검색 서비스 허용을, 나머지 환경에서 전체 차단을 확인합니다.
- 요청할 때마다 만드는 한국어와 영어 글 목록은 [브라우저 검사](e2e/blog.spec.ts)에서 스크립트를 끄고 대표 주소, 번역본 연결과 전체 글 링크를 확인합니다. 기존 전체 검증 워크플로에서 함께 실행합니다.

## 글 작성

글은 `apps/blog/src/mdx`에 추가합니다. 한국어 원문은 `YYYY-MM-DD-{slug}.mdx`, 영어 번역은 같은 이름의 `YYYY-MM-DD-{slug}.en.mdx`를 사용합니다.

```mdx
---
slug: '2026-07-10-example-post'
title: '글 제목'
description: '목록과 검색 결과에 표시할 설명'
date: '2026-07-10'
tags: ['react', 'typescript']
thumbnail: '/post/example.webp'
---

# 글 제목
```

- `thumbnail`과 `updatedAt`은 선택 항목입니다.
- 썸네일은 `apps/blog/public/post`에 저장하고 `/post/{파일명}`으로 참조합니다.
- 새 인터랙티브 컴포넌트는 `apps/blog/src/mdx/components`에 만들고 `component-registry.ts`에 등록합니다.

### 본문 인용과 관련 글

한국어 글 본문에서 `[이전 실험](/post/2025-10-12-csr-prepaint)`처럼 다른 글에 링크하면, 다음 빌드부터 대상 글 아래에 **이 글을 인용한 글**이 표시됩니다. 한국어 원문에서 연결 관계를 읽고 각 언어에 맞는 제목, 날짜와 링크를 보여줍니다. 이전 글과 번역본에 링크를 따로 추가할 필요가 없습니다.

코드 예시, 이미지, 외부 사이트와 자기 자신을 가리키는 링크는 제외합니다. 한 글에서 같은 글을 여러 번 인용해도 한 번만 표시합니다. 본문에서 마지막 링크를 지우면 다음 빌드에서 자동 연결도 사라집니다.

#### 관련 글을 직접 고르려면

[관련 글 목록](apps/blog/src/mdx/related-posts.json)에 글 파일 이름에서 `.mdx`와 언어 표시 `.en`을 뺀 값을 사용합니다. 아래 예시에서 첫 번째 글을 열면 본문 아래에 두 번째 글과 세 번째 글이 순서대로 표시됩니다.

```json
{
  "2026-07-10-example-post": ["2026-07-01-second-post", "2026-06-01-third-post"]
}
```

직접 고른 글은 지정한 순서대로 모두 표시합니다. 세 편보다 적으면 나머지 자리에 인용한 글을 최신순으로 채웁니다. 직접 지정한 관계는 인용으로 계산하지 않습니다. 설정에서 글을 생략하면 자동 연결만 표시하고, 빈 배열(`[]`)을 지정하면 해당 글 아래의 두 목록을 모두 숨깁니다. 콘텐츠 검사는 직접 지정한 대상 중 없는 글, 자기 자신과 중복된 글을 거부합니다.

## 선택 환경 변수

| 변수                 | 용도                                                 |
| -------------------- | ---------------------------------------------------- |
| `ANALYZE=true`       | 빌드 시 번들 분석기 활성화                           |
| `BLOG_PERF_DEBUG=1`  | 서버의 MDX 조회 성능 로그 활성화                     |
| `BLOG_PERF_LOG_PATH` | 성능 로그 경로 변경. 기본값은 `.perf/perf-log.jsonl` |

배포 환경 판별에는 Vercel이 제공하는 `VERCEL_ENV`를 사용합니다.

## 연락

- [GitHub](https://github.com/joseph0926)
- [LinkedIn](https://www.linkedin.com/in/joseph0926)
- [Email](mailto:joseph0926.dev@gmail.com)
