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
  if (reqRole !== "employee") {
    return NextResponse.json({ msg: "Only employee can list their delivery orders" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const employeeId = Number(body.employeeId || 0);
    const page = Math.max(1, Number(body.page) || 1);
    const pageSize = Number(body.pageSize) || 10; // allowed: 10,20,30

    if (!employeeId) {
      return NextResponse.json({ msg: "Missing employeeId" }, { status: 400 });
    }
    if (![10, 20, 30].includes(pageSize)) {
      return NextResponse.json({ msg: "Invalid pageSize. Allowed: 10,20,30" }, { status: 400 });
    }

    const where = { deliveryEmployeeId: employeeId } as any;

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { id: "desc" },
        include: {
          // include product with only the first image (small payload)
          items: {
            include: {
              product: {
                include: {
                  images: { take: 1, orderBy: { id: "asc" }, select: { url: true } }
                }
              },
              OrderItemOption: {
                include: {
                  productOption: { select: { id: true, type: true, value: true } }
                }
              }
            }
          },
          status: true,
          address: true,
          paymentType: true,
          deliveryEmployee: { select: { id: true, firstname: true, lastname: true, phone: true } }
        }
      })
    ]);

    const totalPages = Math.ceil(total / pageSize);

    // Map orders to expose product.firstImage (string) instead of images array
    const mapped = orders.map(o => ({
      ...o,
      items: o.items.map(it => ({
        ...it,
        product: {
          ...((it.product as any) || {}),
          firstImage: Array.isArray((it.product as any)?.images) && (it.product as any).images.length > 0
            ? (it.product as any).images[0].url
            : null
        },
        options: Array.isArray((it as any).OrderItemOption)
          ? (it as any).OrderItemOption.map((opt: any) => ({
              id: opt.productOption?.id,
              type: opt.productOption?.type,
              value: opt.productOption?.value
            }))
          : []
      }))
    }));

    return NextResponse.json({ page, pageSize, total, totalPages, items: mapped, msg: "success" }, { status: 200 });
  } catch (error) {
    console.error("EmployeeOrders error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message }, { status: 500 });
  }
}
