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
    if (reqRole !== "buyer") {
        return NextResponse.json({ msg: "Only buyer can review product", status: 403 });
    }

    try {
        const body = await req.json();
        const { accountId, orderId, reviews } = body;

        if (!accountId || !orderId || !reviews || !Array.isArray(reviews) || reviews.length === 0) {
            return NextResponse.json({ msg: "Missing required fields or invalid reviews array" }, { status: 400 });
        }

        // ตรวจสอบว่า order นี้เป็นของ accountId และสถานะ completed
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                status: true,
                items: {
                    include: { OrderItemOption: { select: { productOptionId: true } } }, // <- include options
                },
            },
        });
        if (!order || order.accountId !== accountId || order.status.name !== "completed") {
            return NextResponse.json({ msg: "Order not found, not owned, or not completed" }, { status: 403 });
        }

        // ตรวจสอบข้อมูลแต่ละรีวิว (per-review use `anonymous` only)
        const validatedReviews: any[] = [];
        for (const reviewData of reviews) {
            const { productId, rating, comment, productOptionId, anonymous } = reviewData as any;

            if (!productId || !rating) {
                return NextResponse.json({ msg: `Missing productId or rating for one of the reviews` }, { status: 400 });
            }

            // ตรวจสอบว่า productId อยู่ใน order นี้ (รองรับกรณีมีหลาย order items ของ product เดียวกัน)
            const orderedProducts = order.items.filter((item: any) => item.productId === productId);
            if (!orderedProducts || orderedProducts.length === 0) {
                return NextResponse.json({ msg: `Product ID ${productId} not found in this order` }, { status: 403 });
            }

            // ถ้ามี productOptionId ให้ตรวจสอบว่า option นั้นถูกสั่งใน order item ใดๆ ของสินค้านี้
            if (productOptionId) {
                const foundOption = orderedProducts.some((op: any) =>
                    (op as any).OrderItemOption?.some((o: any) => o.productOptionId === productOptionId)
                );
                if (!foundOption) {
                    return NextResponse.json({ msg: `Product option ${productOptionId} not found for product ${productId} in this order` }, { status: 403 });
                }
            }

            validatedReviews.push({
                accountId,
                productId,
                orderId,
                productOptionId: productOptionId ?? null,
                rating,
                comment: comment ?? null,
                anonymous: Boolean(anonymous ?? false),
            });
        }

        // สร้างรีวิวทั้งหมดพร้อมกัน
        const createdReviews = await prisma.review.createMany({ data: validatedReviews });

        // หาสถานะ "success"
        const successStatus = await prisma.orderStatus.findUnique({ where: { name: "success" } });

        // อัปเดตสถานะ order เป็น "success" หลังรีวิว
        let updatedOrder = null;
        if (successStatus) {
            updatedOrder = await prisma.order.update({ where: { id: orderId }, data: { statusId: successStatus.id }, include: { status: true } });
        }

        // ดึงรีวิวที่สร้างใหม่ (include product เท่านั้น — ไม่รวมชื่อผู้รีวิว ใน POST response)
        const newReviews = await prisma.review.findMany({
            where: { accountId, orderId, productId: { in: validatedReviews.map((r) => r.productId) } },
            include: { product: { select: { id: true, name: true } } },
        });

        // แปลงผล: ไม่รวมชื่อผู้รีวิวในผลของ POST
        const formattedReviews = newReviews.map((r: any) => {
            const { product, ...rest } = r as any;
            return { ...rest, product };
        });

        return NextResponse.json({ reviews: formattedReviews, reviewCount: createdReviews.count, order: updatedOrder, msg: `${createdReviews.count} reviews submitted successfully.`, status: 201 });
    } catch (error) {
        console.error("ReviewProduct error:", error);
        return NextResponse.json({ msg: "Error: " + (error as Error).message, status: 500 });
    }
}