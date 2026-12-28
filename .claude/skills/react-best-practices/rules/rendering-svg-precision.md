---
title: SVG 정밀도를 최적화한다
impact: LOW
impactDescription: 파일 크기 감소
tags: rendering, svg, optimization, svgo
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-svg-precision.md (MIT, © Vercel) -->

## SVG 정밀도를 최적화한다

SVG 좌표 정밀도를 낮춰 파일 크기를 줄인다. 최적 정밀도는 viewBox 크기에 따라 다르지만, 일반적으로 정밀도 축소를 고려해야 한다.

**잘못된 예 (과도한 정밀도):**

```svg
<path d="M 10.293847 20.847362 L 30.938472 40.192837" />
```

**올바른 예 (소수점 1자리):**

```svg
<path d="M 10.3 20.8 L 30.9 40.2" />
```

**SVGO로 자동화:**

```bash
npx svgo --precision=1 --multipass icon.svg
```
