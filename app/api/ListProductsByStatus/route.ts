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
  const body = await req.json().catch(() => ({}));
  const categoryId = body.categoryId;
  const statusName = body.statusName;
  const page = Math.max(1, Number(body.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 10));
    
    // สร้าง filter conditions
    let whereCondition: any = {};
    
    // กรองตาม categoryId (ถ้ามี)
    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId }
      });
      if (!category) {
        return NextResponse.json({ msg: "Category not found" }, { status: 404 });
      }
      whereCondition.categoryId = categoryId;
    }

    // กรองตาม statusName (ถ้ามี)
    if (statusName) {
      const status = await prisma.productStatus.findUnique({
        where: { name: statusName }
      });
      if (!status) {
        return NextResponse.json({ msg: "Status not found" }, { status: 404 });
      }
      whereCondition.statusId = status.id;
    }

    // ดึงสินค้าตาม conditions (paginated)
    const total = await prisma.product.count({ where: whereCondition });
    const products = await prisma.product.findMany({
      where: whereCondition,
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
            id: true,
            name: true,
          },
        },
      },
      orderBy: { id: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    // สร้าง response message
    let responseMsg = "success";
    let filterInfo: any = {};
    
    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } });
      filterInfo.category = category?.name;
    }
    
    if (statusName) {
      const status = await prisma.productStatus.findUnique({ where: { name: statusName } });
      filterInfo.status = status?.label;
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return NextResponse.json({
      filterInfo,
      page,
      pageSize,
      total,
      totalPages,
      products,
      msg: responseMsg,
      status: 200,
    });
  } catch (error) {
    console.error("ListProductCategories error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}