import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
    const reqKey = req.headers.get("api-key");
    const reqSecret = req.headers.get("api-secret");
    const reqRole = req.headers.get("role");

    if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
        return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
    }
    if (reqRole !== "buyer" && reqRole !== "admin") {
        return NextResponse.json({ msg: "Only buyer can cancel order", status: 403 });
    }

    try {
        const { orderId, accountId } = await req.json();
        if (!orderId || !accountId) {
            return NextResponse.json({ msg: "Missing orderId or accountId" }, { status: 400 });
        }

        // ตรวจสอบว่า order มีจริงและเป็นของลูกค้าคนนี้
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                account: true,
                items: true
            }
        });
        if (!order) {
            return NextResponse.json({ msg: "Order not found" }, { status: 404 });
        }
        if (order.accountId !== accountId) {
            return NextResponse.json({ msg: "You do not own this order", status: 403 });
        }

        // คืน stock สินค้าและลบยอดขาย
        for (const item of order.items) {
            await prisma.product.update({
                where: { id: item.productId },
                data: {
                    stock: { increment: item.quantity },
                    sold: { decrement: item.quantity }
                }
            });

            // คืน stock ของ option ที่เลือก (ถ้ามี)
            const orderItemOptions = await prisma.orderItemOption.findMany({
                where: { orderItemId: item.id },
                include: { productOption: true }
            });

            for (const option of orderItemOptions) {
                await prisma.productOption.update({
                    where: { id: option.productOptionId },
                    data: {
                        stock: { increment: item.quantity }
                    }
                });
            }
        }

        // อัปเดตสถานะ order เป็น canceled
        const canceledStatus = await prisma.orderStatus.findUnique({
            where: { name: "canceled" }
        });
        if (!canceledStatus) {
            return NextResponse.json({ msg: "Order status 'canceled' not found" }, { status: 500 });
        }

        const updatedOrder = await prisma.order.update({
            where: { id: orderId },
            data: { statusId: canceledStatus.id },
            include: {
                items: true,
                status: true
            }
        });

        return NextResponse.json({
            order: updatedOrder,
            msg: "Order canceled successfully. Stock and option stock restored, sold updated.",
            status: 200
        });
    } catch (error) {
        console.error("CancelOrder error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}

// ตัวอย่าง body
// {
//   "orderId": 1,
//   "accountId": 4
// }