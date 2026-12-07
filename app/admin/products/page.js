'use client';
import AdminGate from '@/components/admin/AdminGate';
import ProductsAdmin from '@/components/admin/ProductsAdmin';

export default function AdminProducts() {
  return <AdminGate>{(sb) => <ProductsAdmin sb={sb} />}</AdminGate>;
}
