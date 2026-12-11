import PayShell from '@/components/PayShell';

// 정적 내보내기용 틀 화면(토큰 "_"). 실제 /pay/<토큰>/... 요청은 public/_redirects 가 이 화면으로 연결합니다.
export function generateStaticParams() { return [{ token: '_' }]; }

export default function PayPage() { return <PayShell mode="success" />; }
