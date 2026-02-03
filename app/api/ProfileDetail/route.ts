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

    // รองรับทุก role
    if (!reqRole || !["admin", "employee", "buyer"].includes(reqRole)) {
        return NextResponse.json({ msg: "Valid role required" }, { status: 403 });
    }

    try {
        const { accountId } = await req.json();

        if (!accountId) {
            return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
        }

        // ดึงข้อมูลผู้ใช้
        const user = await prisma.account.findUnique({
            where: { id: accountId },
            select: {
                id: true,
                firstname: true,
                lastname: true,
                phone: true,
                username: true,
                role: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                addresses: {
                    include: {
                        province: true,
                        district: true,
                        subdistrict: true
                    },
                    orderBy: { isDefault: "desc" } // default address แสดงก่อน
                },
                _count: {
                    select: {
                        orders: true,
                        reviews: true,
                        Favorite: true
                    }
                }
            }
        });

        if (!user) {
            return NextResponse.json({ msg: "User not found" }, { status: 404 });
        }

        return NextResponse.json({
            user,
            msg: "success",
            status: 200
        });
    } catch (error) {
        console.error("UserDetail error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}