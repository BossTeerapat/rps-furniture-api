import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
    // ตรวจสอบ API KEY/SECRET จาก header
    const reqKey = req.headers.get("api-key");
    const reqSecret = req.headers.get("api-secret");
    const reqRole = req.headers.get("role"); // รับ role จาก header

    if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
        return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
    }

    // ตรวจสอบ role ต้องเป็น buyer เท่านั้น
    if (reqRole !== "buyer") {
        return NextResponse.json({ msg: "Only buyer can delete address" }, { status: 403 });
    }

    try {
        const { addressId, accountId } = await req.json();

        // ตรวจสอบข้อมูลที่จำเป็น
        if (!addressId || !accountId) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        // ตรวจสอบว่า address นี้เป็นของ accountId นี้จริงหรือไม่
        const address = await prisma.address.findUnique({
            where: { id: addressId },
            include: {
                province: true,
                district: true,
                subdistrict: true
            }
        });

        if (!address || address.accountId !== accountId) {
            return NextResponse.json({ msg: "Address not found or not owned by this user" }, { status: 404 });
        }

        const wasDefault = address.isDefault;

        // ลบที่อยู่
        await prisma.address.delete({
            where: { id: addressId },
        });

        // ถ้าลบที่อยู่หลัก (isDefault) แล้ว ให้ตั้งที่อยู่อื่นของ user นี้เป็นที่อยู่หลัก (ถ้ามี)
        if (wasDefault) {
            const anotherAddress = await prisma.address.findFirst({
                where: { accountId },
                orderBy: { id: "asc" }
            });
            if (anotherAddress) {
                await prisma.address.update({
                    where: { id: anotherAddress.id },
                    data: { isDefault: true }
                });
            }
        }

        return NextResponse.json({
            msg: "Address deleted",
            deletedAddress: {
                id: address.id,
                fullName: address.fullName,
                phone: address.phone,
                address: address.address,
                province: address.province?.name,
                district: address.district?.name,
                subdistrict: address.subdistrict?.name,
            },
            status: 200
        });
    } catch (error) {
        console.error("DeleteAddress error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}