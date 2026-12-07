'use client';
import AdminGate from '@/components/admin/AdminGate';
import NotificationsAdmin from '@/components/admin/NotificationsAdmin';

export default function AdminNotifications() {
  return <AdminGate>{(sb) => <NotificationsAdmin sb={sb} />}</AdminGate>;
}
