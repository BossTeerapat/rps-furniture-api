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
  if (reqRole !== "admin") {
    return NextResponse.json({ msg: "Only admin can list accounts" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const page = Math.max(1, Number(body.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 20));
    const search = body.search ? String(body.search).trim() : "";
    const action = String(body.action || "employee").trim(); // 'employee' (default) or 'buyer'

    const roleName = action === "buyer" ? "buyer" : "employee";

    const where: any = {
      role: { name: roleName }
    };

    if (search) {
      where.OR = [
        { firstname: { contains: search, mode: "insensitive" } },
        { lastname: { contains: search, mode: "insensitive" } },
        { username: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } }
      ];
    }

    const [total, items] = await Promise.all([
      prisma.account.count({ where }),
      prisma.account.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { id: "asc" },
        select: {
          id: true,
          firstname: true,
          lastname: true,
          phone: true,
          username: true,
          role: { select: { id: true, name: true } }
        }
      })
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return NextResponse.json({
      page,
      pageSize,
      total,
      totalPages,
      items,
      msg: "success"
    }, { status: 200 });
  } catch (error) {
    console.error("ListEmployees error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message }, { status: 500 });
  }
}
