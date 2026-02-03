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
    return NextResponse.json({ msg: "Only admin can access sales summary" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { startDate, endDate, statusNames = ["completed", "success"], top = 10 } = body || {};

    const start = startDate ? new Date(startDate) : new Date(0);
    const end = endDate ? new Date(endDate) : new Date();

    // map status names to ids
    const statuses = await prisma.orderStatus.findMany({
      where: { name: { in: statusNames } }
    });
    const statusIds = statuses.map(s => s.id);
    if (statusIds.length === 0) {
      return NextResponse.json({ msg: "No valid order statuses found", status: 400 }, { status: 400 });
    }

    // total orders (unique orders that match)
    const totalOrders = await prisma.order.count({
      where: {
        createdAt: { gte: start, lte: end },
        statusId: { in: statusIds }
      }
    });

    // fetch order items within orders in range & statuses, include product.cost for cost calc
    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
          createdAt: { gte: start, lte: end },
          statusId: { in: statusIds }
        }
      },
      select: {
        productId: true,
        quantity: true,
        price: true,
        orderId: true,
        product: {
          select: {
            id: true,
            name: true,
            cost: true,
            images: { take: 1, select: { url: true } }
          }
        }
      }
    });

    // aggregates
    let totalRevenue = 0;
    let totalCost = 0;
    let totalItemsSold = 0;
    const ordersSet = new Set<number>();
    const productMap = new Map<number, { productId: number; name: string; quantity: number; revenue: number; cost: number; image?: string }>();

    for (const it of orderItems) {
      const revenue = it.price * it.quantity;
      const cost = (it.product?.cost ?? 0) * it.quantity;

      totalRevenue += revenue;
      totalCost += cost;
      totalItemsSold += it.quantity;
      ordersSet.add(it.orderId);

      const existing = productMap.get(it.productId);
      if (existing) {
        existing.quantity += it.quantity;
        existing.revenue += revenue;
      } else {
        productMap.set(it.productId, {
          productId: it.productId,
          name: it.product?.name ?? "Unknown",
          quantity: it.quantity,
          revenue,
          cost: it.product?.cost ?? 0,
          image: it.product?.images?.[0]?.url
        });
      }
    }

    // top products by quantity
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, top)
      .map(p => ({
        productId: p.productId,
        name: p.name,
        quantity: p.quantity,
        revenue: Math.round(p.revenue * 100) / 100,
        costPerUnit: p.cost,
        image: p.image ?? null
      }));

    const avgOrderValue = totalOrders ? totalRevenue / totalOrders : 0;
    const grossProfit = totalRevenue - totalCost;

    return NextResponse.json({
      filter: { startDate: start.toISOString(), endDate: end.toISOString(), statusNames },
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      grossProfit: Math.round(grossProfit * 100) / 100,
      totalOrders,
      totalItemsSold,
      averageOrderValue: Math.round(avgOrderValue * 100) / 100,
      topProducts,
      rawCounts: { orderItemsCount: orderItems.length },
      msg: "success",
      status: 200
    });
  } catch (error) {
    console.error("SalesSummary error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message, status: 500 }, { status: 500 });
  }
}