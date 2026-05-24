import { OrderTracker } from "@/components/OrderTracker";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OrderPage({ params }: Props) {
  const { id } = await params;
  return <OrderTracker orderId={id} />;
}
