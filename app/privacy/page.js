import LegalDoc from '@/components/LegalDoc';
import { PRIVACY } from '@/lib/legal';

export const metadata = { title: '개인정보처리방침 · 442 PRINT' };
export default function PrivacyPage() { return <LegalDoc doc={PRIVACY} />; }
