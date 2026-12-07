import PayClient from '@/components/PayClient';

export default function PayFailPage({ params }) {
  return <PayClient mode="fail" token={params.token} />;
}
