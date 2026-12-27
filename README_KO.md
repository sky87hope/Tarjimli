# ترجملي · 타르짐리 공개 웹앱 (v2)

한국어/영어 문장을 요르단 암미야 구어체로 번역하는 PWA입니다.
- 듣는 사람: 남성 1명 / 여성 1명 / 여러 명
- 말투: 편하게 말하기 / 정중하게 말하기
- 아랍어 결과 복사, 발음·한국어 뜻, 기기 내 최근 기록

## Vercel 배포
1. GitHub에서 새 저장소 `tarjimli`를 만듭니다.
2. 이 ZIP의 압축을 풀고 파일/폴더 전체(`index.html`, `api/`, `manifest.json`, `sw.js`, `icon.svg`, `vercel.json`)를 저장소 최상위에 올립니다.
3. https://vercel.com 에서 GitHub로 로그인 → Add New → Project → 저장소 Import → Deploy.
4. Vercel 프로젝트 Settings → Environment Variables에서 `OPENAI_API_KEY`를 등록합니다.
5. Deployments에서 최신 배포를 다시 Deploy합니다.
6. Vercel이 제공하는 HTTPS 주소를 공유합니다. 모바일 브라우저 메뉴에서 홈 화면에 추가할 수 있습니다.

## API 키
https://platform.openai.com/api-keys 에서 발급합니다. ChatGPT 구독과 API 결제는 별도이며, API 사용량에 따라 운영자에게 비용이 청구됩니다. API 키를 HTML, JS 또는 GitHub에 넣지 말고 Vercel 환경변수에만 저장하세요.

## 공개 전 보안
현재 API에는 1,200자 입력 제한과 메모리 기반 IP별 임시 요청 제한(시간당 20회)이 있습니다. 서버리스 인스턴스가 재시작/분산되면 제한이 완전하지 않습니다. 공개 홍보 전에는 Upstash Redis 같은 영구 rate-limit 저장소, CAPTCHA, Vercel 사용량 모니터링 및 예산 알림을 추가하세요. 공개된 서비스에는 운영자 API 비용이 발생합니다.
