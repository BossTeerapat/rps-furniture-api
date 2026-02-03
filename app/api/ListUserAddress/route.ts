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
    return NextResponse.json({ msg: "Only buyer can view address list" }, { status: 403 });
  }

  try {
    const { accountId } = await req.json();

    if (!accountId) {
      return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
    }

    // ดึงที่อยู่ทั้งหมดของลูกค้า
    const addresses = await prisma.address.findMany({
      where: { accountId },
      orderBy: [{ isDefault: "desc" }, { id: "asc" }],
      include: {
        province: true,
        district: true,
        subdistrict: true,
      },
    });

    return NextResponse.json({ addresses, msg: "success", status: 200 });
  } catch (error) {
    console.error("ListAddress error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}