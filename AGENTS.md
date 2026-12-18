# Blog repository guide

이 저장소는 MDX 기술 글과 이를 제공하는 Next.js 애플리케이션을 함께 운영한다. 가까운 `AGENTS.md`가 더 구체적인 경계를 소유한다.

## Source of truth

- 제품 구조와 명령: `README.md`, `package.json`, `apps/blog/package.json`
- 저장소 고유 용어: `CONTEXT.md`
- 되돌리기 어려운 결정과 이유: `docs/adr/*.md`
- 실제 동작: 코드, schema와 test
- 완료 판정: 변경한 동작을 확인하는 검사

`AGENTS.md`에는 routing과 작업 경계만 둔다. 동작을 설명하는 산문이 코드나 test와 충돌하면 실행 계약을 먼저 확인하고 충돌을 보고한다.

## 작업 시작 계약

편집 전에 다음을 짧게 고정한다.

- Goal과 관찰 가능한 acceptance
- 변경 가능한 owner와 예상 경로
- non-goal과 이번 작업에서 하지 않을 정리
- 사용할 검증 profile과 필요한 사람 확인

기존 변경을 보존한다. `.env`, `.env.local`, `.env.*`는 읽거나 수정하지 않는다.

## 검증 profile

- `content`: MDX 본문, frontmatter, 번역과 정적 자산만 변경한다.
- `product`: 애플리케이션, 공유 UI, server API와 빌드 기반만 변경한다.
- `integrated`: 두 경계를 함께 변경하거나 교육 데모를 변경한다.

Profile은 작업 의미가 아니라 검증 preset이다. 편집 뒤 실제 경로와 대조하고 불확실하면 `integrated`로만 승격한다.

```sh
./scripts/verify.sh --profile content --stage quick
./scripts/verify.sh --profile product --stage final
./scripts/verify.sh --profile integrated --stage final
```

- 글과 번역은 콘텐츠 검사로, 앱 변경은 영향을 받는 동작의 검사로 확인한다. 관련 검사가 통과하면 마친다.
- 빌드 확인이 필요한 변경에는 `final`을 사용한다. 브라우저 테스트까지 필요할 때는 GitHub Actions의 전체 검증을 수동으로 실행한다.
- 모든 검증은 Git에 보이는 작업 파일을 수정하지 않아야 한다.
- 기존 설치본으로 pnpm 검증을 실행하려고 자동 설치를 `warn`으로 바꾸면, Turbo 하위 명령에도 해당 옵션이 전달되는지 확인한다.
- 한국어 경로를 로컬에서 직접 확인할 때는 개발 서버(`next dev`)의 호스트와 브라우저 접속 주소의 호스트를 모두 `localhost`로 맞춘다.
- 홈 목록은 진입 직후 스크롤 탐색으로 바뀐다. 전환 전후로 첫 글의 위치를 유지하고, 390픽셀에서 진입 직후 첫 글 클릭과 복귀를 반복 확인한다.

## 작업 흐름

1. 가까운 지침, 관련 코드, test와 prior decision을 읽는다.
2. 가장 작은 owner 경계에서 변경한다.
3. 변경 범위에 맞는 검사를 실행하고 실패 원인을 고쳐 재시도한다.
4. 검사 결과와 필요한 사람 확인으로 acceptance를 닫는다.
5. 실제 변경이 시작 계약에 속하는지 확인하고 completion receipt를 남긴다.

같은 오류에 같은 방법을 반복하지 않는다. 새 근거나 다른 접근이 있으면 관련 검사만 다시 시도하고 독립적인 검사는 계속한다. 해결하지 못한 경우 마지막 증거와 미완료 조건을 보고한다.

## 권한 경계

요청 범위의 로컬 코드와 문서 변경, 관련 검증은 수행할 수 있다. 새 의존성, Git 쓰기, 배포, 외부 게시와 파괴적 변경은 사용자의 명시적 요청 없이는 수행하지 않는다.

## Completion receipt

최종 응답에는 다음을 포함한다.

- 시작 계약과 선택한 검증 profile
- 실제 변경 파일과 acceptance의 대응
- 번역 작업의 `sourceHash`와 영어 최종 검수 방법과 결과
- 실행한 검사와 결과
- 미완료 항목, 남은 위험과 사람 확인 항목
