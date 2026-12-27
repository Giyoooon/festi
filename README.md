# 페스티벌 타임테이블

페스티벌 시간표에서 보고 싶은 공연을 골라 내 타임테이블을 만들고, 겹치는 시간을 확인하고, 링크로 공유하는 웹앱. 기획과 작업 규칙은 `CLAUDE.md`.

```
frontend/   React + Vite + TypeScript → GitHub Pages
backend/    Cloudflare Workers + D1 (API 목록은 src/index.ts 맨 위)
shared/     화면과 서버가 같이 쓰는 데이터 타입·검증
prototype/  화면의 기준이 되는 단일 파일 프로토타입
```

## 로컬 실행

```bash
cd backend && npm install
npx wrangler d1 migrations apply festi --local
npm run dev                              # http://localhost:8787

cd frontend && npm install
npm run dev                              # http://localhost:5173
```

테스트는 두 폴더에서 각각 `npm test`, `npm run typecheck`. PowerShell 에서는 `npm.cmd` / `npx.cmd`.

## 배포

`prod` 브랜치에 push 하거나 PR 을 머지하면 배포됨 (`.github/workflows/deploy.yml`): 테스트 → API → 화면 → 배포한 커밋을 `main` 에 자동 머지.
`main` 에 push 하는 것만으로는 배포되지 않음. 문서만 바꾼 push 도 배포되지 않음.

## 처음 배포할 때 (한 번만)

1. GitHub 에 빈 저장소 `festi` 를 만들고 Settings > Pages > Source 를 **GitHub Actions** 로.
   Settings > Environments > github-pages > Deployment branches 에 `prod` 추가 (기본은 기본 브랜치만 허용)
2. `cd backend && npx wrangler login && npx wrangler d1 create festi` → 나온 `database_id` 를 `backend/wrangler.toml` 에 넣기
3. 저장소 Settings > Secrets and variables > Actions
   - Secrets: `CLOUDFLARE_API_TOKEN` (Workers 편집 + D1 편집)
   - Variables: `API_BASE` (`https://festi-api.<계정>.workers.dev`), `TURNSTILE_SITE_KEY`
4. `main` 을 먼저 push 하고, 같은 커밋으로 `prod` 를 push → 배포됨
5. `cd backend && npx wrangler secret put TURNSTILE_SECRET`

Turnstile 키는 marker 와 도메인이 같아서 marker 의 것을 그대로 쓸 수 있음.
