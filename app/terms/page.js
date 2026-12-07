import LegalDoc from '@/components/LegalDoc';
import { TERMS } from '@/lib/legal';

export const metadata = { title: '이용약관 · 442 PRINT' };
export default function TermsPage() { return <LegalDoc doc={TERMS} />; }
