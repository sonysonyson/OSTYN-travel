# 일본(오타루·삿포로·도쿄·요코하마·나고야) 여행 플래너 (ostyn-travel)

- 개발 요구정의서: `travel_template.md` (§12 여행 상세 일정, §13 변경 이력)
- 작업 일지: `docs/WORKLOG.md` — **작업 단계가 끝날 때마다 갱신할 것** (재부팅 후 이어하기용)
- 사용자 명령 기록: `docs/prompt-history.md` — UserPromptSubmit 훅이 자동 누적
- 재부팅 후 이어하기: 이 폴더에서 `claude --continue` (직전 대화) 또는 `claude --resume` (목록 선택)

## 구조
- `index.html`, `css/style.css`, `js/data.js`(설정값·샘플 일정), `js/app.js` — 빌드 없는 정적 SPA (GitHub Pages 배포)
- 상태는 `localStorage` 에 저장, "샘플 데이터 불러오기"로 초기 일정 복원
- 샘플 TIP 을 고치면 `DEMO_TIPS_REV` +1, `DEMO_TIPS_UPDATED` 를 확인 날짜로
- 샘플 일정을 추가·삭제·이동하면 `DEMO_PLAN_REV` +1, `app.js` 의 `DEMO_PLAN_MIGRATIONS` 에 반영 (샘플 id 는 바꾸지 않음)
- 일정 좌표는 `data.js` 의 `P` 상수(근사값) — 지도 경로(Leaflet + OpenStreetMap 타일)에 사용
- 커밋·푸시는 사용자 확인 후
