import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
    const reqKey = req.headers.get("api-key");
    const reqSecret = req.headers.get("api-secret");
    const reqRole = req.headers.get("role");

    if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
        return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
    }
    if (reqRole !== "buyer") {
        return NextResponse.json({ msg: "Only buyer can upload slip" }, { status: 403 });
    }

    try {
        const { orderId, accountId, imageBase64 } = await req.json();

        if (!orderId || !accountId || !imageBase64) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        // ตรวจสอบว่า order เป็นของ accountId นี้
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { status: true }
        });

        if (!order || order.accountId !== accountId) {
            return NextResponse.json({ msg: "Order not found or not owned" }, { status: 403 });
        }

        // แปลง base64 เป็น buffer
        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');

        // สร้างชื่อไฟล์และ path
        const fileName = `slip-${orderId}-${Date.now()}.jpg`;
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'slips');
        const filePath = path.join(uploadsDir, fileName);

        // สร้างโฟลเดอร์ถ้ายังไม่มี
        try {
            await mkdir(uploadsDir, { recursive: true });
        } catch (error) {
            // โฟลเดอร์มีอยู่แล้ว
        }

        // เขียนไฟล์
        await writeFile(filePath, buffer);

        // URL สำหรับเข้าถึงไฟล์
        const imageUrl = `/uploads/slips/${fileName}`;

        // บันทึก slip ลงฐานข้อมูล
        const slip = await prisma.slip.create({
            data: {
                orderId,
                imageUrl
            }
        });

        // อัปเดตสถานะ order เป็น "verifying" หลัง upload slip
        const verifyingStatus = await prisma.orderStatus.findUnique({
            where: { name: "verifying" }
        });

        if (verifyingStatus) {
            await prisma.order.update({
                where: { id: orderId },
                data: { statusId: verifyingStatus.id }
            });
        }

        return NextResponse.json({
            slip,
            msg: "Slip uploaded successfully. Your order is under review.",
            status: 201
        });
    } catch (error) {
        console.error("UploadSlip error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}