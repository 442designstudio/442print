'use client';
import AdminGate from '@/components/admin/AdminGate';
import QuoteAdmin from '@/components/admin/QuoteAdmin';

export default function QuotePage() {
  return <AdminGate>{(sb) => <QuoteAdmin sb={sb} />}</AdminGate>;
}
