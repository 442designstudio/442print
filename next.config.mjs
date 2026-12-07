// v0.6: Supabase(상품·가격 저장)를 쓰기 때문에 정적 내보내기(output: 'export')를 뺐습니다.
// 사이트는 '서버가 있는 방식'(Netlify 등)으로 공개합니다. 로컬에서는 npm run dev 그대로 쓰면 됩니다.
const allowIndexing = process.env.ALLOW_INDEXING === 'true';

const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  // 정식 공개 전까지 검색 결과에 나오지 않게 하는 응답 헤더. 공개할 때 ALLOW_INDEXING=true 를 넣고 다시 배포하세요.
  async headers() {
    if (allowIndexing) return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};
export default nextConfig;
