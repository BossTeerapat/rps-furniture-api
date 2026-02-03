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
  if (reqRole !== "admin") {
    return NextResponse.json({ msg: "Only admin can edit payment details" }, { status: 403 });
  }

  try {
    const { id, accountName, bankName, imageUrl, imageBase64 } = await req.json();

    const qrId = Number(id || 0);
    if (!qrId) {
      return NextResponse.json({ msg: "Missing qr code id" }, { status: 400 });
    }

    const existing = await prisma.qrCode.findUnique({ where: { id: qrId } });
    if (!existing) {
      return NextResponse.json({ msg: "QR code not found" }, { status: 404 });
    }

    let finalImageUrl = imageUrl ?? existing.imageUrl;

    if (imageBase64) {
      const base64Data = String(imageBase64).replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');

      const fileName = `payment-${qrId}-${Date.now()}.jpg`;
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

    const updated = await prisma.qrCode.update({
      where: { id: qrId },
      data: {
        accountName: accountName ?? existing.accountName,
        bankName: bankName ?? existing.bankName,
        imageUrl: finalImageUrl!
      },
      select: { id: true, accountName: true, bankName: true, imageUrl: true }
    });

    return NextResponse.json({ qrCode: updated, msg: "QR code updated", status: 200 });
  } catch (error) {
    console.error("EditPayment error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message }, { status: 500 });
  }
}
