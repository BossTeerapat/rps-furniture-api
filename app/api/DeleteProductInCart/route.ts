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
  if (reqRole !== "buyer") {
    return NextResponse.json({ msg: "Only buyer can delete cart item" }, { status: 403 });
  }

  try {
    const { cartItemId, accountId } = await req.json();
    if (!cartItemId || !accountId) {
      return NextResponse.json({ msg: "Missing cartItemId or accountId" }, { status: 400 });
    }

    // ตรวจสอบว่า cartItem นี้เป็นของ accountId นี้จริงหรือไม่
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: true }
    });
    if (!cartItem || cartItem.cart.accountId !== accountId) {
      return NextResponse.json({ msg: "Cart item not found or not owned by this user" }, { status: 404 });
    }

    // ใช้ transaction ลบ cartItemOption ก่อน แล้วค่อยลบ cartItem
    await prisma.$transaction([
      prisma.cartItemOption.deleteMany({ where: { cartItemId } }),
      prisma.cartItem.delete({ where: { id: cartItemId } })
    ]);

    return NextResponse.json({ msg: "Cart item deleted", status: 200 });
  } catch (error) {
    return NextResponse.json({ msg: "Error: " + (error as Error).message, status: 500 });
  }
}