import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
  // ตรวจสอบ API KEY/SECRET และ role
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  const reqRole = req.headers.get("role");
  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }
  if (reqRole !== "buyer") {
    return NextResponse.json({ msg: "Only buyer can add to cart" }, { status: 403 });
  }

  try {
    const { accountId, productId, quantity, optionIds } = await req.json();
    if (!accountId || !productId || !quantity) {
      return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
    }

    // หา cart ของ user (ถ้าไม่มีให้สร้างใหม่)
    let cart = await prisma.cart.findFirst({ where: { accountId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { accountId } });
    }

    // เพิ่มสินค้าเข้าตะกร้า
    const cartItem = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        quantity,
        options: optionIds && optionIds.length > 0
          ? { create: optionIds.map((oid: number) => ({ productOptionId: oid })) }
          : undefined,
      },
      include: { options: true },
    });

    return NextResponse.json({ cartItem, msg: "Add to cart success", status: 201 });
  } catch (error) {
    console.error("AddToCart error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}