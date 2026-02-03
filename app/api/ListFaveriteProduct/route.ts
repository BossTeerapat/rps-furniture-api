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

    // เฉพาะ buyer เท่านั้น
    if (reqRole !== "buyer") {
        return NextResponse.json({ msg: "Only buyer can view favorites" }, { status: 403 });
    }

    try {
        const body = await req.json().catch(() => ({}));
        const accountId = Number(body.accountId || 0);
        const page = Math.max(1, Number(body.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 10));

        if (!accountId) {
            return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
        }

        // total count for pagination
        const total = await prisma.favorite.count({ where: { accountId } });

        // ดึงรายการสินค้าที่ชื่นชอบ (paginated)
        const favorites = await prisma.favorite.findMany({
            where: { accountId },
            include: {
                product: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        salePrice: true,
                        stock: true,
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
                            take: 1, // เอาแค่รูปแรก
                        },
                        category: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    }
                }
            },
            orderBy: { createdAt: "desc" }, // เรียงตามวันที่เพิ่มล่าสุด
            skip: (page - 1) * pageSize,
            take: pageSize
        });

        // แปลงข้อมูลให้อ่านง่าย
        const favoriteProducts = favorites.map(fav => ({
            favoriteId: fav.id,
            addedAt: fav.createdAt,
            product: fav.product
        }));

        const totalPages = Math.max(1, Math.ceil(total / pageSize));

        return NextResponse.json({
            favorites: favoriteProducts,
            page,
            pageSize,
            total,
            totalPages,
            count: favoriteProducts.length,
            msg: "success",
            status: 200
        });

    } catch (error) {
        console.error("ListFavoriteProduct error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}