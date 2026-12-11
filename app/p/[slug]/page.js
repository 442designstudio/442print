import ProductView from '@/components/ProductView';

// 정적 내보내기용 틀 화면 하나만 만듭니다("_" 는 실제 상품 주소로 쓸 수 없는 이름).
// 실제 /p/<상품주소>/ 요청은 public/_redirects 가 이 틀 화면으로 연결하고, 상품은 ProductView 가 주소를 읽어 찾습니다.
export function generateStaticParams() { return [{ slug: '_' }]; }
export const metadata = { title: '견적 · 442 PRINT' };

export default function ProductPage() { return <ProductView />; }
