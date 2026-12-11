// npm run dev : Cloudflare Pages 와 같은 구조로 내 PC 에서 사이트를 켭니다(정적 화면 + 서버 함수 functions/api).
//  1) next build 로 out/ 을 만들고  2) wrangler pages dev 로 http://localhost:8788 에서 엽니다.
//  - 서버 함수가 읽는 비밀 값(.dev.vars)이 없으면 .env.local 을 그대로 복사해 만듭니다(.dev.vars 는 GitHub·ZIP 에 올라가지 않습니다).
//  - 화면 코드를 고친 뒤에는 Ctrl + C 로 끄고 다시 npm run dev 를 실행하세요(빌드를 다시 합니다).
//  - 빌드를 건너뛰려면: npm run dev -- --no-build
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, copyFileSync } from 'node:fs';

const nextBin = 'node_modules/next/dist/bin/next';
const wranglerBin = 'node_modules/wrangler/bin/wrangler.js';
if (!existsSync(nextBin) || !existsSync(wranglerBin)) {
  console.error('\n먼저 이 폴더에서 npm install 을 한 번 실행해 주세요. (PowerShell 에서 스크립트 오류가 나면 npm.cmd install)\n');
  process.exit(1);
}
if (!existsSync('.dev.vars')) {
  if (existsSync('.env.local')) { copyFileSync('.env.local', '.dev.vars'); console.log('.env.local 을 복사해 .dev.vars 를 만들었습니다(서버 함수용 비밀 값).'); }
  else console.warn('경고: .env.local 도 .dev.vars 도 없습니다. 결제·알림·관리자 연동은 설정이 없다는 안내가 나옵니다. (.env.example 참고)');
}
if (!process.argv.includes('--no-build') || !existsSync('out/index.html')) {
  console.log('\n[1/2] 사이트를 만드는 중입니다(next build)…');
  const b = spawnSync(process.execPath, [nextBin, 'build'], { stdio: 'inherit' });
  if (b.status !== 0) { console.error('\n빌드에 실패했습니다. 위 오류 글을 확인해 주세요.'); process.exit(1); }
  const p = spawnSync(process.execPath, ['scripts/pages-postbuild.mjs'], { stdio: 'inherit' });
  if (p.status !== 0) process.exit(1);
}
console.log('\n[2/2] 사이트를 켜는 중입니다… 열리면 http://localhost:8788 로 접속하세요. 끄려면 Ctrl + C\n');
const w = spawn(process.execPath, [wranglerBin, 'pages', 'dev', 'out', '--port', '8788'], { stdio: 'inherit' });
w.on('exit', (c) => process.exit(c ?? 0));
process.on('SIGINT', () => { try { w.kill(); } catch { /* 무시 */ } process.exit(0); });
