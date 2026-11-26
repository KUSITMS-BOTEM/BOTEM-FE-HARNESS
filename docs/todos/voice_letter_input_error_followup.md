# 녹음 편지 제출 시 "입력값을 다시 확인해주세요" 재확인

## 배경

QA 제보(2026-11-26, 이슈 #225): 카카오톡 인앱에서 녹음을 누르고 안내에 따라 사파리로 이동 → 회원으로 녹음(재녹음 약 3회) 후 편지 '다음' → "입력값을 다시 확인해주세요" Dialog가 뜨고 진행 불가. 녹음하지 않으면 발생하지 않았다.

이 문구는 서버의 `COMMON_001`(400)이다. **어떤 검증에 걸렸는지는 확정하지 못했고 실기기 재현도 하지 않았다.** 백엔드 `develop` 소스(`ContributionService`, `RollingPaperAttachmentService`) 기준 후보:

| 후보             | 서버 조건                                      | FE 상태                |
| ---------------- | ---------------------------------------------- | ---------------------- |
| 자막 초과        | `voiceTranscript` 500자(코드 포인트) 이하      | 앞 500자만 보내게 수정 |
| 파일 크기        | 1바이트 ~ 10MB                                 | 검사 없음              |
| 파일 형식        | `audio/mp4`·`mpeg`·`webm`·`ogg`                | 브라우저 형식 그대로   |
| 파일 헤더 불일치 | 업로드한 파일의 앞부분이 `Content-Type`과 일치 | 검사 없음              |

## 이번에 한 것

- `LetterWriteSheet`가 녹음 완료 시 자막을 500자로 자른다. **원인을 고쳤다고 확인한 것은 아니다.**
- `ApiError`에 서버의 `error.detail`을 담고, `COMMON_001`은 `detail`과 함께 Sentry에 보고한다.

## 다시 확인할 것

- 배포 후 아이폰 사파리에서 녹음 → 재녹음 여러 번 → '다음'으로 재현해 본다.
- 에러가 나면 Sentry의 `COMMON_001` 이벤트에서 Additional Data의 `detail`을 확인하고 그 조건을 고친다.
  - `음성 자막은 500자…` / `voiceTranscript: …` — 자막 (자르기가 적용되면 나오지 않아야 한다)
  - `contentLength: …` — 빈 녹음 파일 또는 용량 초과
  - `contentType: …` — 브라우저가 만든 녹음 형식
  - `업로드한 파일의 실제 형식이…` — 녹음 파일 헤더
- 에러가 안 나도 녹음 완료 화면의 자막이 같은 말로 반복되는지 본다. 반복되면 iOS Safari의 인식 결과 중복(추측)이 원인이었고, 자르기는 에러만 막은 것이다. 이때는 `useVoiceRecorder`의 자막 이어 붙이기를 고친다.
- 그 편지의 녹음이 정상 재생되는지 확인한다.
- 원인이 확정되면 `COMMON_001` Sentry 보고를 계속 둘지(알림 잡음) 정하고, `docs/learnings/`에 기록한 뒤 이 파일을 지운다.

## 관련 코드

- [LetterWriteSheet.tsx](../../src/widgets/letter-paper/LetterWriteSheet.tsx)
- [useVoiceRecorder.ts](../../src/hooks/useVoiceRecorder.ts)
- [useContributionRequestBuilder.ts](../../src/hooks/mutations/contribution/useContributionRequestBuilder.ts)
- [queryClient.ts](../../src/lib/queryClient.ts)
