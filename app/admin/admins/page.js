'use client';
import AdminGate from '@/components/admin/AdminGate';
import AdminsAdmin from '@/components/admin/AdminsAdmin';

export default function AdminAdmins() {
  return <AdminGate>{(sb, user) => <AdminsAdmin sb={sb} me={user?.id} />}</AdminGate>;
}
