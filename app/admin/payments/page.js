'use client';
import AdminGate from '@/components/admin/AdminGate';
import PaymentsAdmin from '@/components/admin/PaymentsAdmin';

export default function AdminPayments() {
  return <AdminGate>{(sb) => <PaymentsAdmin sb={sb} />}</AdminGate>;
}
