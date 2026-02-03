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
        return NextResponse.json({ msg: "Only buyer can add address" }, { status: 403 });
    }

    try {
        const { accountId, fullName, phone, address, provinceId, districtId, subdistrictId, isDefault } = await req.json();

        // ตรวจสอบข้อมูลที่จำเป็น
        if (
            !accountId ||
            !fullName ||
            !phone ||
            !address ||
            !provinceId ||
            !districtId ||
            !subdistrictId
        ) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        // ถ้า isDefault = true ให้ reset address เดิมของ user นี้
        if (isDefault === true) {
            await prisma.address.updateMany({
                where: { accountId },
                data: { isDefault: false }
            });
        }

        // เพิ่มที่อยู่ใหม่
        const newAddress = await prisma.address.create({
            data: {
                accountId,
                fullName,
                phone,
                address,
                provinceId,
                districtId,
                subdistrictId,
                isDefault: !!isDefault
            },
        });

        return NextResponse.json({ address: newAddress, msg: "success", status: 201 });
    } catch (error) {
        console.error("AddAddress error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}