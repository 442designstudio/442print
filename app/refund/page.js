import LegalDoc from '@/components/LegalDoc';
import { REFUND } from '@/lib/legal';

export const metadata = { title: '환불·취소 규정 · 442 PRINT' };
export default function RefundPage() { return <LegalDoc doc={REFUND} />; }
