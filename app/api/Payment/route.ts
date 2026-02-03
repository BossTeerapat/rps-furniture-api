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
        return NextResponse.json({ msg: "Only buyer or admin can get QR code", status: 403 });
    }

    try {
        // If admin requests, return all QR codes without requiring a body
        if (reqRole === "admin") {
            const qrCodes = await prisma.qrCode.findMany({
                select: { id: true, accountName: true, bankName: true, imageUrl: true }
            });
            return NextResponse.json({ qrCodes, msg: "success", status: 200 });
        }

        // Buyer flow: require paymentTypeId in body (keeps existing contract)
        const { paymentTypeId } = await req.json();
        if (!paymentTypeId) {
            return NextResponse.json({ msg: "Missing paymentTypeId" }, { status: 400 });
        }

        // Fetch a QR code (existing behavior returns first available)
        const qrCode = await prisma.qrCode.findFirst();
        if (!qrCode) {
            return NextResponse.json({ msg: "QR code not found", status: 404 });
        }

        return NextResponse.json({
            qrCode: {
                id: qrCode.id,
                accountName: qrCode.accountName,
                bankName: qrCode.bankName,
                imageUrl: qrCode.imageUrl
            },
            msg: "success",
            status: 200
        });
    } catch (error) {
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}