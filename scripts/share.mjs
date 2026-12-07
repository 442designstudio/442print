// npm run share : 내 PC 의 사이트를 켜고, 외부 사람이 폰으로 볼 수 있는 임시 https 주소(cloudflared)를 만들어 보여 줍니다.
// 끄려면 이 창에서 Ctrl + C. 주소는 실행할 때마다 바뀌고, PC 가 꺼지면 접속할 수 없습니다.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const nextBin = 'node_modules/next/dist/bin/next';
if (!existsSync(nextBin)) {
  console.error('\n먼저 이 폴더에서 npm install 을 한 번 실행해 주세요. (PowerShell 에서 스크립트 오류가 나면 npm.cmd install)\n');
  process.exit(1);
}

const kids = [];
let tunnelStarted = false;
const quit = (code = 0) => { for (const k of kids) { try { k.kill(); } catch { /* 무시 */ } } process.exit(code); };
process.on('SIGINT', () => quit(0));
process.on('SIGTERM', () => quit(0));

console.log('\n[1/2] 사이트를 켜는 중입니다…');
const dev = spawn(process.execPath, [nextBin, 'dev'], { stdio: ['ignore', 'pipe', 'pipe'] });
kids.push(dev);
dev.on('exit', (c) => { console.error(`\n사이트가 꺼졌습니다(코드 ${c}). 위 오류 글을 확인해 주세요.`); quit(1); });

function startTunnel(port) {
  if (tunnelStarted) return;
  tunnelStarted = true;
  console.log(`[2/2] 임시 공개 주소를 만드는 중입니다… (처음에는 cloudflared 를 내려받느라 1분 정도 걸릴 수 있습니다)\n`);
  const t = spawn('npx', ['--yes', 'cloudflared', 'tunnel', '--url', `http://localhost:${port}`], { stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  kids.push(t);
  let shown = false;
  const onData = (buf) => {
    const m = String(buf).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (m && !shown) {
      shown = true;
      console.log('============================================================');
      console.log(' 폰에서 아래 주소를 열어 보세요 (카카오톡으로 보내도 됩니다)');
      console.log(`\n   ${m[0]}/\n`);
      console.log(' - 이 창을 닫거나 Ctrl + C 를 누르면 주소가 사라집니다.');
      console.log(' - 주소를 아는 사람은 누구나 접속합니다. 관리자 화면(/admin/)도 열리니');
      console.log('   보여 줄 사람에게만 알려 주세요. (관리자 로그인은 필요합니다)');
      console.log('============================================================\n');
    }
  };
  t.stdout.on('data', onData);
  t.stderr.on('data', onData);
  t.on('exit', (c) => { console.error(`\n임시 주소 연결이 끊겼습니다(코드 ${c}). 다시 npm run share 를 실행해 주세요.`); quit(1); });
}

const onDev = (buf) => {
  const s = String(buf);
  process.stdout.write(s);
  const m = s.match(/localhost:(\d+)/);
  if (m && /Ready|ready|Local/.test(s)) startTunnel(m[1]);
};
dev.stdout.on('data', onDev);
dev.stderr.on('data', (b) => process.stderr.write(b));
