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
    return NextResponse.json({ msg: "Only buyer can edit address" }, { status: 403 });
  }

  try {
    const { addressId, accountId, fullName, phone, address, provinceId, districtId, subdistrictId, isDefault } = await req.json();

    if (!addressId || !accountId || !fullName || !phone || !address || !provinceId || !districtId || !subdistrictId) {
      return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
    }

    // ตรวจสอบว่า address นี้เป็นของ accountId นี้จริงหรือไม่
    const addressRecord = await prisma.address.findUnique({
      where: { id: addressId },
    });

    if (!addressRecord || addressRecord.accountId !== accountId) {
      return NextResponse.json({ msg: "Address not found or not owned by this user" }, { status: 404 });
    }

    // ถ้าแก้ไขให้เป็น default ให้ reset address อื่นก่อน
    if (isDefault === true) {
      await prisma.address.updateMany({
        where: { accountId },
        data: { isDefault: false },
      });
    }

    // อัปเดตที่อยู่
    const updatedAddress = await prisma.address.update({
      where: { id: addressId },
      data: {
        fullName,
        phone,
        address,
        provinceId,
        districtId,
        subdistrictId,
        isDefault: !!isDefault,
      },
    });

    return NextResponse.json({ address: updatedAddress, msg: "Edit address success", status: 200 });
  } catch (error) {
    console.error("EditAddress error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}