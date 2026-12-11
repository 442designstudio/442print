// 서버 함수(functions/api/*)가 쓰는 환경 변수 보관함.
// Cloudflare Pages Functions 에는 process.env 가 없고, 요청마다 context.env 로 값이 들어옵니다.
// 각 함수가 시작할 때 setEnv(context.env) 를 한 번 부르면, lib 안 코드는 env() 로 같은 값을 읽습니다.
// (같은 배포 안에서 값은 모든 요청이 같으므로 요청끼리 섞일 염려가 없습니다.)
// 비밀 키는 이 값 안에만 있고, 화면(브라우저) 코드에는 절대 들어가지 않습니다.
let current = null;
export function setEnv(e) { current = e || {}; }
export function env() {
  if (current) return current;
  return (typeof process !== 'undefined' && process.env) || {}; // 로컬 시험(node)용
}
