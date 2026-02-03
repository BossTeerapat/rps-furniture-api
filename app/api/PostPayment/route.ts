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

    // ตรวจสอบสิทธิ์ admin เท่านั้น
    if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
        return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
    }
    if (reqRole !== "admin") {
        return NextResponse.json({ msg: "Only admin can upload QR code", status: 403 });
    }

    try {
        const { accountName, bankName, imageUrl, imageBase64 } = await req.json();

        if (!accountName || !bankName || (!imageUrl && !imageBase64)) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        let finalImageUrl = imageUrl as string | undefined;

        // If client sent base64 image, write it to public/uploads/payments
        if (!finalImageUrl && imageBase64) {
            const base64Data = String(imageBase64).replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');

            const fileName = `payment-${Date.now()}.jpg`;
            const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'payments');
            const filePath = path.join(uploadsDir, fileName);

            try {
                await mkdir(uploadsDir, { recursive: true });
            } catch (error) {
                // ignore
            }

            await writeFile(filePath, buffer);
            finalImageUrl = `/uploads/payments/${fileName}`;
        }

        const qrCode = await prisma.qrCode.create({
            data: {
                accountName,
                bankName,
                imageUrl: finalImageUrl!
            }
        });

        return NextResponse.json({
            qrCode,
            msg: "QR code uploaded successfully.",
            status: 201
        });
    } catch (error) {
        console.error("PostPaymentQrCode error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}

// {
//   "accountName": "ร้านรุ่งประเสริฐเฟอร์นิเจอร์",
//   "bankName": "(กรุงเทพ) xxx-x-xxxxx-x ",
//   "imageUrl": "https://cdn.prod.website-files.com/64c16b81e10b87c6feeb3e19/65034d7765ad4c2a303f7308_QR%20Code%20workflow-demo.png"
// }