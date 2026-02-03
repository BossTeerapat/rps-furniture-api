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
        return NextResponse.json({ msg: "Only employee can update order to shipping", status: 403 });
    }

    try {
        const { orderId, employeeId } = await req.json();
        if (!orderId || !employeeId) {
            return NextResponse.json({ msg: "Missing orderId or employeeId" }, { status: 400 });
        }

        // ตรวจสอบว่า order มีจริง
        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (!order) {
            return NextResponse.json({ msg: "Order not found" }, { status: 404 });
        }

        // ตรวจสอบว่า employee มีจริง
        const employee = await prisma.account.findUnique({ where: { id: employeeId } });
        if (!employee) {
            return NextResponse.json({ msg: "Employee not found" }, { status: 404 });
        }

        // ดึงสถานะ shipping
        const shippingStatus = await prisma.orderStatus.findUnique({
            where: { name: "shipping" }
        });
        if (!shippingStatus) {
            return NextResponse.json({ msg: "Order status 'shipping' not found" }, { status: 500 });
        }

        // อัปเดตสถานะ order และบันทึกพนักงานส่ง
        const updatedOrder = await prisma.order.update({
            where: { id: orderId },
            data: {
                statusId: shippingStatus.id,
                deliveryEmployeeId: employeeId
            },
            include: {
                items: true,
                status: true,
                paymentType: true,
                deliveryEmployee: true
            }
        });

        return NextResponse.json({
            order: updatedOrder,
            msg: "Order status updated to shipping and delivery employee assigned.",
            status: 200
        });
    } catch (error) {
        console.error("ShippingOrder error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}