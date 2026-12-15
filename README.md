# 442 PRINT (임시 이름)
실행: `.env.example` 을 복사해 `.env.local` 을 만든 뒤(개발용 Supabase 주소·공개용 키), `npm install` 후 `npm run dev` → 사이트를 만든 뒤 브라우저에서 http://localhost:8788 (Cloudflare Pages 방식, 자세한 내용은 docs/CLOUDFLARE_PAGES_MIGRATION.md)
관리자 화면: http://localhost:8788/admin/ (상품·가격 관리, 견적서)
**사이트 운영(로고·상품·가격 수정, 운영 사이트에 올리는 방법) 은 docs/USER_GUIDE.md 를 보세요.**
이어서 개발할 때는 반드시 MASTER_PROMPT.md 를 먼저 읽으세요.

운영: https://print.442ds.com 은 Cloudflare Pages(프로젝트 `442print`)에서 서비스되며, GitHub `main` 브랜치에 올리면 자동으로 배포됩니다. Netlify 는 더 이상 쓰지 않습니다(롤백 대비로 옛 사이트만 남아 있음).

## 다른 사람에게 보여주기 (미리보기)
내 PC 에서 사이트를 켜 둔 상태로 임시 주소를 만들어 보여 줍니다. 프로젝트 폴더에서 `npm run share` 한 줄이면 되고(처음 한 번은 `npm install` 먼저), 잠시 뒤 `https://…trycloudflare.com` 주소가 나옵니다. 그 주소를 피드백 받을 분께 보냅니다.
주의: 주소는 실행할 때마다 바뀌고, PC 를 끄거나 잠자기에 들어가면 접속이 끊깁니다. 주소를 아는 사람은 누구나 볼 수 있으니 필요한 분께만 보내세요. 끝낼 때는 Ctrl + C.
