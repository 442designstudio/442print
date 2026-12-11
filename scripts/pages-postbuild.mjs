// next build(정적 내보내기) 직후 실행: out/_headers 를 만듭니다.
//  - 정적 파일 캐시: /_next/static/* 은 파일 이름에 내용 표시가 들어 있어 1년 캐시
//  - 검색 노출 차단: 정식 공개 전에는 모든 화면에 X-Robots-Tag: noindex. 빌드 환경 변수 ALLOW_INDEXING=true 면 넣지 않습니다.
import { writeFileSync, existsSync } from 'node:fs';

if (!existsSync('out')) { console.error('out 폴더가 없습니다. next build 가 먼저 성공해야 합니다.'); process.exit(1); }
const allow = process.env.ALLOW_INDEXING === 'true';
const lines = ['/_next/static/*', '  Cache-Control: public, max-age=31536000, immutable', ''];
if (!allow) lines.push('/*', '  X-Robots-Tag: noindex, nofollow', '');
writeFileSync('out/_headers', lines.join('\n'));
console.log(`out/_headers 생성 (검색 노출 ${allow ? '허용' : '차단'})`);
