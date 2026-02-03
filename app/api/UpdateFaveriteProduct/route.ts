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
        return NextResponse.json({ msg: "Only buyer can manage favorites" }, { status: 403 });
    }

    try {
        const { action, accountId, productId } = await req.json();

        if (!action || !accountId || !productId) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        // ตรวจสอบว่าสินค้ามีอยู่จริง
        const product = await prisma.product.findUnique({ where: { id: productId } });
        if (!product) {
            return NextResponse.json({ msg: "Product not found" }, { status: 404 });
        }

        if (action === "favorite") {
            // เพิ่มสินค้าเข้ารายการโปรด
            try {
                const favorite = await prisma.favorite.create({
                    data: {
                        accountId,
                        productId
                    }
                });

                return NextResponse.json({
                    favorite,
                    msg: "Product added to favorites",
                    status: 201
                });
            } catch (error: any) {
                if (error.code === 'P2002') {
                    return NextResponse.json({ msg: "Product already in favorites" }, { status: 400 });
                }
                throw error;
            }
        } 
        else if (action === "unfavorite") {
            // ลบสินค้าออกจากรายการโปรด
            const deletedFavorite = await prisma.favorite.deleteMany({
                where: {
                    accountId,
                    productId
                }
            });

            if (deletedFavorite.count === 0) {
                return NextResponse.json({ msg: "Product not found in favorites" }, { status: 404 });
            }

            return NextResponse.json({
                msg: "Product removed from favorites",
                status: 200
            });
        } 
        else {
            return NextResponse.json({ msg: "Invalid action. Use 'favorite' or 'unfavorite'" }, { status: 400 });
        }

    } catch (error) {
        console.error("ManageFavorite error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}