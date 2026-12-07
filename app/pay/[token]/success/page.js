import PayClient from '@/components/PayClient';

export default function PaySuccessPage({ params }) {
  return <PayClient mode="success" token={params.token} />;
}
