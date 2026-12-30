# MCP Token Doctor — 사장님 5분 컷 1회 배포 & 수익화 연결 체크리스트

> **원칙**: 서버·DB·유지보수·고객응대 0건. 아래 1회 설정만 끝나면 이후 콘텐츠 확장·가격표 업데이트·SEO 개선은 AI 주민이 전담합니다.

---

## 1단계: 무료 공개 배포 (초기비용 0원, 택 1)

### 옵션 A — Cloudflare Pages (추천: 무제한 대역폭·초고속 CDN·`_headers` 보안 헤더 자동 적용)
1. [Cloudflare Dashboard](https://dash.cloudflare.com) 로그인 → **Workers & Pages** → **Create** → **Pages**.
2. **Direct Upload** 선택 시: `C:\Users\dnrhk\monetize_lab\mcp_token_doctor_v1\site` 폴더를 그대로 드래그 업로드 (빌드 명령 불필요).
3. 또는 **Connect to Git** 선택 시: 이 폴더를 GitHub 레포에 푸시 후 `Build output directory = site`, `Build command = (비워둠)` 설정 → 이후 `git push`만으로 자동 배포.
4. 발급 URL 확인 (예: `https://mcp-token-doctor.pages.dev`).

### 옵션 B — GitHub Pages (GitHub 계정만으로 1분 배포)
1. GitHub 새 레포 생성 후 `mcp_token_doctor_v1` 전체 푸시.
2. 레포 **Settings → Pages → Source = GitHub Actions** 선택.
3. 동봉된 `.github/workflows/deploy-pages.yml`이 자동 실행되어 `site/` 폴더를 무료 배포.

---

## 2단계: 검색엔진 등록 (비용 0원, 3분)
1. **Google Search Console**: 배포 URL(또는 커스텀 도메인) 등록 후 `sitemap.xml` 제출.
2. **네이버 서치어드바이저**: 사이트 등록 후 `sitemap.xml` 제출(한국어 검색 유입 확보).

---

## 3단계: 수익화 3중 원클릭 활성화 (`site/js/site-config.js` 단일 파일 수정)
모든 수익화 ID는 **`site/js/site-config.js`** 1곳에만 입력하면 전체 페이지에 자동 반영됩니다.

1. **Gumroad 1호 번들 즉시 연결 (비용 0원)**:
   - 기제작 `C:\Users\dnrhk\monetize_lab\gumroad_n8n_v1\gumroad_n8n_v1_bundle.zip`을 Gumroad에 업로드 후 상품 URL을 `SITE_CONFIG.gumroad.productUrl`에 입력.
2. **SaaS / VPS 반복 제휴 링크 연결 (비용 0원)**:
   - Hetzner / DigitalOcean / OpenRouter 등 제휴 링크 발급 후 `SITE_CONFIG.affiliates.items[*].url` 교체.
3. **Google AdSense 연결 (커스텀 도메인 권장)**:
   - 참고: AdSense는 `*.pages.dev` / `*.github.io` 서브도메인 대신 **커스텀 도메인(예: `mcptokendoctor.com`, 연 ~1.5만 원)** 연결 후 신청해야 승인률이 높습니다.
   - 승인 완료 후 `SITE_CONFIG.adsense.enabled = true`, `publisherId = "ca-pub-..."` 입력 시 광고 슬롯 자동 활성화.

---

## 4단계: 초기 무인 바이럴 시드 (선택, 1회)
- 웹앱에서 생성한 **영수증 PNG 카드**와 링크를 `r/ClaudeAI`, `r/cursor`, `GeekNews`, `Product Hunt` 등에 1회 공유하면 초기 백링크와 자연 트래픽이 빠르게 유입됩니다.
