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
    return NextResponse.json({ msg: "Only buyer can view cart" }, { status: 403 });
  }

  try {
    const { accountId } = await req.json();
    if (!accountId) {
      return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
    }

    // หา cart ของ user
    const cart = await prisma.cart.findFirst({
      where: { accountId },
      include: {
        items: {
          include: {
            product: {
              include: { images: true, status: true }
            },
            options: {
              include: { productOption: true }
            }
          }
        }
      }
    });

    if (!cart) {
      return NextResponse.json({ items: [], msg: "Cart is empty", status: 200 });
    }

    return NextResponse.json({ items: cart.items, msg: "success", status: 200 });
  } catch (error) {
    console.error("ViewCart error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}

