import { CustomerView } from "./customer-view";

export default async function CustomerPage({ params }: { params: Promise<{ qrToken: string }> }) {
  const { qrToken } = await params;
  return <CustomerView qrToken={qrToken} />;
}
