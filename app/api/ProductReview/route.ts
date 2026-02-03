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
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ msg: "Missing product id" }, { status: 400 });
    }

    // ดึงข้อมูลรีวิวของสินค้านั้น พร้อมข้อมูลผู้รีวิว (firstname เท่านั้น) และ productOption (ถ้ามี)
  const reviews = await (prisma as any).review.findMany({
      where: { productId: Number(id) },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        anonymous: true,
        account: { select: { firstname: true } },
        product: { select: { id: true, name: true } },
        productOptionId: true,
      },
      orderBy: { id: "asc" },
    });

    // แปลงผลให้มีรูปร่างเหมือน PostReview response
    const formatted = await Promise.all(
      reviews.map(async (r: any) => {
  const acc = r.account as any;
  let reviewerName = null;
  if (acc && acc.firstname) {
    const fname = `${acc.firstname}`.trim();
    if (r.anonymous) {
      const first = fname.charAt(0).toUpperCase();
      reviewerName = `${first}*****`;
    } else {
      reviewerName = fname;
    }
  }

        // ดึงข้อมูล productOption ถ้ามี productOptionId
        let productOption = null;
        if (r.productOptionId) {
          productOption = await prisma.productOption.findUnique({
            where: { id: r.productOptionId },
            select: { id: true, type: true, value: true },
          });
        }

        return {
          id: r.id,
          product: r.product,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          reviewerName: reviewerName || null,
          productOption,
        };
      })
    );

    return NextResponse.json({ reviews: formatted }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ msg: "Internal server error" }, { status: 500 });
  }
}
