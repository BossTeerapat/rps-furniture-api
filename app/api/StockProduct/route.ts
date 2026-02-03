import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  const role = (req.headers.get("role") || "").toLowerCase();

  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }
  if (role !== "admin") {
    return NextResponse.json({ msg: "Forbidden - admin only" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = (String(body?.action || "").toLowerCase() || "maxstock");
    const page = Math.max(1, Number(body.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 10));

    const orderBy = action === "minstock" ? { stock: "asc" as const } : { stock: "desc" as const };

    const total = await prisma.product.count();
    const products = await prisma.product.findMany({
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        stock: true,
        images: { take: 1, select: { url: true } },
        options: {
          select: {
            id: true,
            type: true,
            value: true,
            stock: true
          }
        }
      }
    });

    const payload = products.map(p => ({
      id: p.id,
      name: p.name,
      stock: p.stock,
      imageUrl: p.images?.[0]?.url ?? null,
      options: p.options.map(o => ({
        id: o.id,
        type: o.type,
        value: o.value,
        stock: o.stock
      }))
    }));

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    return NextResponse.json({
      action,
      page,
      pageSize,
      total,
      totalPages,
      count: payload.length,
      products: payload,
      msg: "success"
    }, { status: 200 });
  } catch (error) {
    console.error("StockProduct error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message }, { status: 500 });
  }
}