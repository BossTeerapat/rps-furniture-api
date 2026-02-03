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
    if (reqRole !== "admin") {
        return NextResponse.json({ msg: "Only admin can confirm order" }, { status: 403 });
    }

    try {
        const { orderId } = await req.json();
        if (!orderId) {
            return NextResponse.json({ msg: "Missing orderId" }, { status: 400 });
        }

        // ตรวจสอบว่า order มีจริง
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                items: true // ดึง OrderItem มาด้วย
            }
        });
        if (!order) {
            return NextResponse.json({ msg: "Order not found" }, { status: 404 });
        }

        // ดึงสถานะ preparing
        const preparingStatus = await prisma.orderStatus.findUnique({
            where: { name: "preparing" }
        });
        if (!preparingStatus) {
            return NextResponse.json({ msg: "Order status 'preparing' not found" }, { status: 500 });
        }

        // อัปเดต sold ของสินค้าแต่ละชิ้นใน OrderItem
        for (const item of order.items) {
            await prisma.product.update({
                where: { id: item.productId },
                data: {
                    sold: { increment: item.quantity }
                }
            });
        }

        // อัปเดตสถานะ order
        const updatedOrder = await prisma.order.update({
            where: { id: orderId },
            data: { statusId: preparingStatus.id },
            include: {
                items: true,
                status: true,
                paymentType: true
            }
        });

        return NextResponse.json({
            order: updatedOrder,
            msg: "Order confirmed, status updated to preparing.",
            status: 200
        });
    } catch (error) {
        console.error("ConfirmOrder error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}

// {
//   "orderId": 123
// }
// เมื่อ admin ยืนยัน order แล้วจะเปลี่ยนสถานะเป็น preparing
// และตัด stock + เพิ่ม sold ของสินค้าใน order นั้น