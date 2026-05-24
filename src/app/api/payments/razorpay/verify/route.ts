import { OrderStatus, PaymentStatus } from "@prisma/client";
import { ApiError, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { razorpayVerifySchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const payload = razorpayVerifySchema.parse(await request.json());
    const isValid = verifyRazorpaySignature({
      orderId: payload.razorpay_order_id,
      paymentId: payload.razorpay_payment_id,
      signature: payload.razorpay_signature
    });

    if (!isValid) throw new ApiError(400, "Payment signature verification failed.");

    const order = await prisma.order.findUnique({
      where: { razorpayOrderId: payload.razorpay_order_id }
    });
    if (!order) throw new ApiError(404, "Order not found.");

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status: OrderStatus.CONFIRMED,
        razorpayPaymentId: payload.razorpay_payment_id,
        statusEvents: {
          create: {
            status: OrderStatus.CONFIRMED,
            note: "Online payment verified."
          }
        }
      },
      include: {
        items: true,
        assignedPartner: true
      }
    });

    return ok({ order: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
