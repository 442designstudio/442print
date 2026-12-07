import PayClient from '@/components/PayClient';

export default function PayPage({ params }) {
  return <PayClient mode="pay" token={params.token} />;
}
