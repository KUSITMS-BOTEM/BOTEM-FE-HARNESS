---
name: write-stories
description: Storybook 스토리 작성 규칙. 컴포넌트를 만들거나 바꾸면서 `src/stories/`에 스토리를 쓰거나 고칠 때 사용.
---

<!-- 참고: storybookjs/skills @ c762419 skills/write-stories (MIT, © Storybook). 원본은 아래 CLI를 실행하라는 안내라 규칙 본문은 옮기지 않았다 -->

## 1. 설치 버전의 규칙 읽기

컴포넌트나 스토리를 쓰기 전에 단독 명령으로 실행하고(`head`·`tail` 금지) 출력 전체를 따른다.

```bash
npx storybook skills write-stories
```

## 2. 보탬 관례 (CLI 규칙과 다르면 이쪽이 우선)

- 위치는 `src/stories/{컴포넌트}.stories.tsx`.
- `title: "Components/{컴포넌트}"`를 **쓴다**. CLI는 생략하라고 하지만 기존 사이드바 분류를 유지한다.
- `const meta = { ... } satisfies Meta<typeof X>`, `type Story = StoryObj<typeof meta>`.
- `tags: ["autodocs"]`.
- a11y는 `test: "error"`(`.storybook/preview.tsx`)라 위반이 테스트를 실패시킨다. 스토리에서 끄지 말고 컴포넌트를 고친다(`color-contrast` 제외는 전역 결정).
- MSW는 있지만 `msw-storybook-addon`은 없다. 네트워크가 필요한 스토리를 위해 의존성을 추가하지 말고 사용자에게 알린다.

## 3. 확인

```bash
pnpm exec vitest run --project storybook src/stories/{컴포넌트}.stories.tsx
```
