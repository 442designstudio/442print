'use client';
import AdminGate from '@/components/admin/AdminGate';
import WorkOrder from '@/components/admin/WorkOrder';

export default function AdminWorkOrder() {
  return <AdminGate>{(sb) => <WorkOrder sb={sb} />}</AdminGate>;
}
