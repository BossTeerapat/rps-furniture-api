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
    const { categoryId } = await req.json();
    
    if (!categoryId) {
      return NextResponse.json({ msg: "Missing categoryId" }, { status: 400 });
    }

    // ตรวจสอบว่า category มีอยู่จริง
    const category = await prisma.category.findUnique({
      where: { id: categoryId }
    });
    if (!category) {
      return NextResponse.json({ msg: "Category not found" }, { status: 404 });
    }

    // ดึงสินค้าในหมวดหมู่ที่เลือก
    const products = await prisma.product.findMany({
      where: { categoryId },
      select: {
        id: true,
        name: true,
        price: true,
        salePrice: true,
        status: {
          select: {
            name: true,
            label: true,
          },
        },
        images: {
          select: {
            url: true,
          },
          take: 1, // เอาแค่รูปแรกสำหรับ card
        },
        category: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { id: "asc" },
    });

    return NextResponse.json({ 
      category: category.name,
      products, 
      msg: "success", 
      status: 200 
    });
  } catch (error) {
    console.error("ListProductCategories error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}