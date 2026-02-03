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
        return NextResponse.json({ msg: "Only buyer can view their reviews" }, { status: 403 });
    }

    try {
        const { accountId, productId, rating } = await req.json();

        if (!accountId) {
            return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
        }

        // สร้าง filter conditions
        let whereCondition: any = { accountId };

        // กรองตามสินค้าเฉพาะ (ถ้ามี)
        if (productId) {
            whereCondition.productId = productId;
        }

        // กรองตามคะแนน (ถ้ามี)
        if (rating) {
            whereCondition.rating = rating;
        }

        // ดึงประวัติการรีวิว
        const reviews = await prisma.review.findMany({
            where: whereCondition,
            orderBy: { createdAt: "desc" },
            include: {
                product: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        salePrice: true,
                        images: {
                            select: {
                                url: true
                            },
                            take: 1 // เอารูปแรก
                        },
                        category: {
                            select: {
                                name: true
                            }
                        }
                    }
                }
                // เอา order ออก เพราะไม่มีความสัมพันธ์โดยตรง
            }
        });

        // หากต้องการข้อมูล order สามารถดึงแยกได้
        const reviewsWithOrderInfo = await Promise.all(
            reviews.map(async (review) => {
                // ดึงข้อมูล order ที่เกี่ยวข้องกับ review นี้
                const order = await prisma.order.findUnique({
                    where: { id: review.orderId },
                    select: {
                        id: true,
                        createdAt: true,
                        totalPrice: true
                    }
                });

                return {
                    ...review,
                    order
                };
            })
        );

        // คำนวณสถิติการรีวิว
        const stats = {
            totalReviews: reviews.length,
            averageRating: reviews.length > 0
                ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10
                : 0,
            ratingDistribution: {
                star5: reviews.filter(r => r.rating === 5).length,
                star4: reviews.filter(r => r.rating === 4).length,
                star3: reviews.filter(r => r.rating === 3).length,
                star2: reviews.filter(r => r.rating === 2).length,
                star1: reviews.filter(r => r.rating === 1).length,
            }
        };

        // สร้าง filter info
        let filterInfo: any = {};
        if (productId) {
            const product = await prisma.product.findUnique({
                where: { id: productId },
                select: { name: true }
            });
            filterInfo.product = product?.name;
        }
        if (rating) {
            filterInfo.rating = rating;
        }

        return NextResponse.json({
            filterInfo,
            reviews: reviewsWithOrderInfo,
            stats,
            msg: "success",
            status: 200
        });
    } catch (error) {
        console.error("ReviewHistory error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}