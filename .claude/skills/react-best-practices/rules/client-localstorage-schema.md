---
title: localStorage 데이터 버전 관리와 최소화
impact: MEDIUM
impactDescription: 스키마 충돌 방지, 저장 용량 감소
tags: client, localStorage, storage, versioning, data-minimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/client-localstorage-schema.md (MIT, © Vercel) -->

## localStorage 데이터 버전 관리와 최소화

키에 버전 접두사를 붙이고 필요한 필드만 저장한다. 스키마 충돌과 민감한 데이터의 실수 저장을 막는다.

**잘못된 예:**

```typescript
// 버전 없음, 전부 저장, 에러 처리 없음
localStorage.setItem('userConfig', JSON.stringify(fullUserObject))
const data = localStorage.getItem('userConfig')
```

**올바른 예:**

```typescript
const VERSION = 'v2'

function saveConfig(config: { theme: string; language: string }) {
  try {
    localStorage.setItem(`userConfig:${VERSION}`, JSON.stringify(config))
  } catch {
    // 시크릿/프라이빗 브라우징, 용량 초과, 비활성화 상태에서는 예외가 발생한다
  }
}

function loadConfig() {
  try {
    const data = localStorage.getItem(`userConfig:${VERSION}`)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

// v1에서 v2로 마이그레이션
function migrate() {
  try {
    const v1 = localStorage.getItem('userConfig:v1')
    if (v1) {
      const old = JSON.parse(v1)
      saveConfig({ theme: old.darkMode ? 'dark' : 'light', language: old.lang })
      localStorage.removeItem('userConfig:v1')
    }
  } catch {}
}
```

**서버 응답에서 최소한의 필드만 저장한다:**

```typescript
// User 객체에는 필드가 20개 이상 있지만, UI에 필요한 것만 저장한다
function cachePrefs(user: FullUser) {
  try {
    localStorage.setItem('prefs:v1', JSON.stringify({
      theme: user.preferences.theme,
      notifications: user.preferences.notifications
    }))
  } catch {}
}
```

**항상 try-catch로 감싼다:** `getItem()`과 `setItem()`은 시크릿/프라이빗 브라우징(Safari, Firefox), 용량 초과, 비활성화 상태에서 예외를 던진다.

**장점:** 버전 관리를 통한 스키마 발전, 저장 용량 감소, 토큰/PII/내부 플래그 저장 방지.
