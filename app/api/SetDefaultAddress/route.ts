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
    return NextResponse.json({ msg: "Only buyer can set default address" }, { status: 403 });
  }

  try {
    const { accountId, addressId } = await req.json();

    if (!accountId || !addressId) {
      return NextResponse.json({ msg: "Missing accountId or addressId" }, { status: 400 });
    }

    // 1. set isDefault = false ให้ address เดิมทั้งหมดของ account นี้
    await prisma.address.updateMany({
      where: { accountId },
      data: { isDefault: false },
    });

    // 2. set isDefault = true ให้ address ที่เลือก
    const updatedAddress = await prisma.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    });

    return NextResponse.json({ address: updatedAddress, msg: "Set default address success", status: 200 });
  } catch (error) {
    console.error("SetDefaultAddress error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}