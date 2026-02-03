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
    if (reqRole !== "employee") {
        return NextResponse.json({ msg: "Only employee or admin can update order status", status: 403 });
    }

    try {
        const { orderId } = await req.json();
        if (!orderId) {
            return NextResponse.json({ msg: "Missing orderId" }, { status: 400 });
        }

        // ตรวจสอบว่า order มีจริง
        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (!order) {
            return NextResponse.json({ msg: "Order not found" }, { status: 404 });
        }

        // ดึงสถานะ completed
        const completedStatus = await prisma.orderStatus.findUnique({
            where: { name: "completed" }
        });
        if (!completedStatus) {
            return NextResponse.json({ msg: "Order status 'completed' not found" }, { status: 500 });
        }

        // อัปเดตสถานะ order
        const updatedOrder = await prisma.order.update({
            where: { id: orderId },
            data: { statusId: completedStatus.id },
            include: {
                items: true,
                status: true,
                paymentType: true
            }
        });

        return NextResponse.json({
            order: updatedOrder,
            msg: "Order status updated to completed.",
            status: 200
        });
    } catch (error) {
        console.error("UpdateOrderToCompleted error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}

// {
//   "orderId": 123
// }