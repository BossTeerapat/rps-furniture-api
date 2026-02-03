import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }

  try {
    // เพิ่ม logic อ่าน mode และเลือก select/where ต่างกัน
    const { q, mode = 'suggest', limit = 10, page = 1, includeOutOfStock = false } = await req.json();
    const query = String(q ?? "").trim();
    if (!query) return NextResponse.json({ suggestions: [], count: 0, q: "" }, { status: 200 });

    if (mode === 'suggest') {
      const take = Math.min(12, Math.max(1, Number(limit)));

      // 1) ผลลัพธ์ที่ขึ้นต้นด้วยคำค้น (prioritize)
      const startsWithWhere: any = { name: { startsWith: query } };
      if (!includeOutOfStock) startsWithWhere.stock = { gt: 0 };

      const startsWith = await prisma.product.findMany({
        where: startsWithWhere,
        take,
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true
        }
      });

      const ids = startsWith.map(p => p.id);
      let suggestions = [...startsWith];

      // 2) เติมด้วย contains ถ้ายังไม่พอ
      if (suggestions.length < take) {
        const remaining = take - suggestions.length;
        const containsWhere: any = {
          OR: [
            { name: { contains: query } },
            { description: { contains: query } }
          ]
        };
        if (!includeOutOfStock) containsWhere.stock = { gt: 0 };
        if (ids.length) containsWhere.id = { notIn: ids };

        const contains = await prisma.product.findMany({
          where: containsWhere,
          take: remaining,
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true
          }
        });

        suggestions = suggestions.concat(contains);
      }

      // ส่งแค่ชื่อ (และ id) สำหรับ autocomplete
      const payload = suggestions.map(s => ({ id: s.id, name: s.name }));

      return NextResponse.json({ q: query, count: payload.length, suggestions: payload, msg: "success" }, { status: 200 });
    } else { // mode === 'products'
      const take = Math.max(1, Number(limit));
      const skip = (page - 1) * take;

      const containsWhere: any = {
        OR: [
          { name: { contains: query } },
          { description: { contains: query } }
        ]
      };
      if (!includeOutOfStock) containsWhere.stock = { gt: 0 };

      const items = await prisma.product.findMany({
        where: containsWhere,
        skip,
        take,
        orderBy: { name: "asc" },
        include: { images: { take: 1 }, category: true }
      });

      return NextResponse.json({ q: query, count: items.length, products: items, msg: "success" }, { status: 200 });
    }
  } catch (error) {
    console.error("ProductSearch error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message, status: 500 }, { status: 500 });
  }
}