'use client';
import AdminGate from '@/components/admin/AdminGate';
import RequestsAdmin from '@/components/admin/RequestsAdmin';

export default function AdminRequests() {
  return <AdminGate>{(sb) => <RequestsAdmin sb={sb} />}</AdminGate>;
}
