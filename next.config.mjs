// Cloudflare Pages 이전(v0.9.17): 사이트를 정적 파일(out/)로 내보내고, 서버가 필요한 부분은 functions/api (Pages Functions)가 맡습니다.
//  - 상품 목록: 화면이 열릴 때 Supabase 에서 읽음(components/CatalogProvider.js)
//  - /p/<상품>/, /pay/<토큰>/...: 틀 화면 하나를 public/_redirects 가 연결(주소를 화면에서 읽음)
//  - 검색 노출 차단 헤더(X-Robots-Tag): scripts/pages-postbuild.mjs 가 out/_headers 로 만듦(ALLOW_INDEXING=true 면 만들지 않음)
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
