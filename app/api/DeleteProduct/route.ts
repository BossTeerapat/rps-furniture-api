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
    return NextResponse.json({ msg: "Only admin can delete products" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id || 0);
    const action = String(body.action || "").trim();

    if (!id) return NextResponse.json({ msg: "Missing product id" }, { status: 400 });
    if (action !== "delete") return NextResponse.json({ msg: "Missing or unknown action (use 'delete')" }, { status: 400 });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return NextResponse.json({ msg: "Product not found" }, { status: 404 });

    // Prevent deletion if product has been ordered before
    const orderCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderCount > 0) {
      return NextResponse.json({ msg: "Cannot delete product that has order history" }, { status: 400 });
    }

    // Gather related ids to delete related records safely
    const productOptionIds = (await prisma.productOption.findMany({ where: { productId: id }, select: { id: true } })).map(p => p.id);
    const cartItemIds = (await prisma.cartItem.findMany({ where: { productId: id }, select: { id: true } })).map(c => c.id);

    // Perform deletions in a transaction: options -> cart item options -> cart items -> images -> reviews -> favorites -> product
    const tx: any[] = [];

    if (productOptionIds.length) {
      tx.push(prisma.cartItemOption.deleteMany({ where: { productOptionId: { in: productOptionIds } } }));
      tx.push(prisma.orderItemOption.deleteMany({ where: { productOptionId: { in: productOptionIds } } }));
      tx.push(prisma.productOption.deleteMany({ where: { id: { in: productOptionIds } } }));
    }

    if (cartItemIds.length) {
      tx.push(prisma.cartItemOption.deleteMany({ where: { cartItemId: { in: cartItemIds } } }));
      tx.push(prisma.cartItem.deleteMany({ where: { id: { in: cartItemIds } } }));
    }

    tx.push(prisma.productImage.deleteMany({ where: { productId: id } }));
    tx.push(prisma.review.deleteMany({ where: { productId: id } }));
    tx.push(prisma.favorite.deleteMany({ where: { productId: id } }));

    tx.push(prisma.product.delete({ where: { id } }));

    await prisma.$transaction(tx);

    return NextResponse.json({ msg: "Product deleted", id }, { status: 200 });
  } catch (error) {
    console.error("DeleteProduct error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message }, { status: 500 });
  }
}
