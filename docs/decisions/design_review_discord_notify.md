# Storybook 디자인 리뷰 공유를 Discord 웹훅 자동 알림으로

> 작성일: 2026-10-26

## 맥락

디자인팀에게 컴포넌트 문서화(Storybook) 리뷰를 요청하는 흐름에 두 가지 문제가 있었다.

- dev에 머지해야만 디자인팀이 Storybook을 볼 수 있어, 피드백이 있으면 "새 작업 브랜치 → 작업 → dev merge → 확인" 사이클을 반복해야 함
- 작업 브랜치마다 Chromatic Storybook URL이 달라서, 공유하는 쪽도 매번 새 URL을 전달해야 하고 디자인팀도 매번 새 URL로 접속해야 함

## 결정

PR을 올리기 전, 작업 브랜치 단계에서 디자인 승인을 먼저 받는 흐름으로 바꾼다. 공유 수단은 Chromatic의 **branch permalink**(`https://<branch>--<appId>.chromatic.com`)를 쓰고, stories 파일이 포함된 push가 발생하면 GitHub Actions가 Chromatic publish 후 Discord 웹훅으로 자동 알림을 보낸다.

## 근거

- branch permalink는 같은 브랜치에 재push해도 URL이 고정되므로, 브랜치당 1회만 공유하면 이후 수정사항은 같은 링크에서 바로 확인 가능
- PR 올리기 전에 승인을 받으면 dev에는 검증된 컴포넌트만 머지되어, 반복적인 merge·재작업 사이클이 사라짐
- Notion 페이지를 매번 수동으로 업데이트하고 따로 연락하는 방식은 사람이 잊기 쉬운 이중 수작업이라, Discord 웹훅 자동화로 누락 위험을 없앰
- "어떻게 수정했는지"는 해당 push의 커밋 메시지를 그대로 포함하는 수준으로 한정 — 별도 요약 로직(AI 등)은 추가하지 않음

## 버린 대안

- **Chromatic `--branch-name`을 고정값으로 오버라이드해 완전히 동일한 URL 유지**: 어떤 작업 브랜치든 같은 permalink로 publish되어 URL 공유가 1회성이 되지만, Chromatic의 visual regression(UI Test) baseline이 서로 무관한 작업들을 "같은 브랜치의 연속된 변경"으로 취급하게 되어 diff 히스토리가 꼬임. 이 프로젝트는 Chromatic의 visual regression 기능도 쓰므로 포기
- **Notion 페이지에 매번 최신 URL을 수동 기록 + 별도 메시지로 확인 요청**: 사람이 업데이트를 잊을 위험이 있고, 매번 새 URL이라 디자인팀도 매번 새로 접속해야 함
- **PR open 이벤트를 알림 트리거로 사용**: 디자인팀이 GitHub PR에 접근해야 하고, 애초에 "승인 전에는 PR을 올리지 않는" 흐름과 맞지 않음

## 영향

- `.github/workflows/`에 Chromatic publish + Discord 알림 워크플로 신규 추가 — `push` 트리거, 모든 브랜치, `paths` 필터로 `**/*.stories.*` 변경 시만 실행 (브랜치명 prefix 제한 없음)
- 작업 흐름: 작업 브랜치에서 문서화 → push 시 자동 Discord 알림 → 디자인 승인 → PR 생성 → dev merge (승인 전 PR 생성 금지)
- Discord 웹훅 URL은 `.env`가 아닌 GitHub Repo Secrets에 저장
- 관련 이슈: #17 (`feat/17-design-review-notify`)
- 항상 지켜야 하는 코드 작성 규칙은 아니므로 `.claude/rules/` 승격 대상 없음
