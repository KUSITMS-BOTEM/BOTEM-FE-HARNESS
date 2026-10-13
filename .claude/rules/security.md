---
description: 보안 규칙 (API 통신·환경변수 취급 시)
paths:
  - 'src/api/**'
  - '.env*'
---

# Security

## .env 파일 처리

- `.env.example` 외 `.env.*` 직접 수정 절대 금지.
- 변경이 필요하면 변경값과 키 이름만 사용자에게 알리고, 사용자가 직접 편집한다.
- `.env*` 파일을 커밋에 포함시키지 말 것 (`/commit` 스킬이 차단하지만 수동 작업에서도 확인).

## API Key 노출

이 레포는 Next.js다. `.env*`에 넣은 값은 기본적으로 **서버에서만 읽을 수 있다** — Server Component·Route Handler·Server Action·middleware에서만 접근되고 클라이언트 번들에는 포함되지 않는다. `NEXT_PUBLIC_` 접두사를 붙인 값만 클라이언트 번들에 노출된다.

- 시크릿 키(백엔드 API 키 등)는 **접두사 없이** 저장하고 서버 쪽 코드에서만 사용한다.
- `NEXT_PUBLIC_` 접두사는 클라이언트에 노출돼도 되는 값에만 붙인다 (예: API base URL — 백엔드 계약 확정 후 정리, 그 외 값은 **[미정]**).
- 시크릿 키가 필요한 외부 API 호출은 클라이언트 컴포넌트에서 직접 하지 않는다. 그런 기능이 필요하면 구현 전에 사용자에게 먼저 확인한다.

<!-- plan_spec의 인증 모델이 확정되면 아래 「인증 토큰」 섹션 갱신 필요 -->

## 인증 토큰

- JWT는 자동 로그인 여부에 따라 저장소를 나눈다 (plan_spec §4): 자동 로그인 체크 시 **localStorage**(브라우저 재시작에도 유지), 미체크 시 **sessionStorage**(새로고침엔 유지, 탭 종료 시 소멸). 둘 다 XSS에 노출되는 위치지만 **시연용 테스트 계정 전제** 위에서 감수한 선택이다.
- sessionStorage도 브라우저의 세션 복원·탭 복제 기능으로 인해 "탭 종료 시 완전 소멸"을 100% 보장하지는 못한다. 실계정·실데이터를 다루게 되면 서버 측 refreshToken 무효화부터 우선 도입할 것 — 클라이언트 저장소 전략만으로는 근본 해결이 안 된다.
- 실계정·실데이터를 다루게 되면 이 결정부터 다시 검토할 것 — 새 저장 방식을 임의로 도입하지 말 것.
- 미인증 상태에서는 `/login`만 접근 가능하다. 라우트 가드를 우회하는 예외 경로를 만들지 말 것.

## 참고

- 인증/세션 모델 · 환경변수 → [docs/plan_spec.md](../../docs/plan_spec.md) §4
- 그렇게 정한 근거 → [docs/decisions/README.md](../../docs/decisions/README.md)
- 구현 패턴 → [docs/learnings/README.md](../../docs/learnings/README.md)
