import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
  // ตรวจสอบ API KEY/SECRET จาก header
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }

  try {
  const { id, accountId, action: rawAction } = await req.json(); // เพิ่ม accountId (optional) และ action
  const reqRole = req.headers.get("role"); // ดึง role จาก header
  const action = String(rawAction || "detail").toLowerCase();

    if (!id) {
      return NextResponse.json({ msg: "Missing product id" }, { status: 400 });
    }

    // ดึงข้อมูลสินค้า (ปรับ include ตาม action)
    let product: any = null;
    if (action === "detail") {
      product = await prisma.product.findUnique({
        where: { id: Number(id) },
        include: {
          category: true,
          status: true,
          images: true,
          options: true,
          reviews: {
            include: {
              account: {
                select: {
                  firstname: true,
                  lastname: true
                }
              }
            },
            orderBy: { createdAt: "desc" }
          },
          _count: {
            select: {
              Favorite: true // นับจำนวนคนที่ถูกใจ
            }
          }
        },
      });
    } else if (action === "edit") {
      // edit ใช้โดย admin เท่านั้น
      if (reqRole !== "admin") {
        return NextResponse.json({ msg: "Only admin can fetch product for edit" }, { status: 403 });
      }
      product = await prisma.product.findUnique({
        where: { id: Number(id) },
        include: {
          category: true,
          status: true,
          images: true,
          options: true
        }
      });
    } else {
      return NextResponse.json({ msg: "Invalid action" }, { status: 400 });
    }

    if (!product) {
      return NextResponse.json({ msg: "Product not found" }, { status: 404 });
    }

    // ตัวแปรเก็บข้อมูล favorite
    let isFavorited = false;

    // ตรวจสอบว่า user ถูกใจสินค้านี้ไหม (เฉพาะ buyer ที่ login)
    if (reqRole === "buyer" && accountId) {
      const favorite = await prisma.favorite.findFirst({
        where: {
          accountId: Number(accountId),
          productId: Number(id)
        }
      });
      isFavorited = !!favorite;
    }

    // สร้าง response
    const productPayload: any = { ...product };
    // _count จะมีเฉพาะเมื่อ action === 'detail'
    if (product && (product as any)._count) {
      productPayload.favoriteCount = (product as any)._count.Favorite ?? 0;
    }

    const response: any = {
      product: productPayload,
      msg: "success",
      status: 200
    };

    // เพิ่มข้อมูล favorite เฉพาะ buyer ที่ login
    if (reqRole === "buyer" && accountId) {
      response.isFavorited = isFavorited;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("ViewProduct error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}