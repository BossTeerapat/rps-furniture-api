import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
    // ตรวจสอบ API KEY/SECRET จาก header
    const reqKey = req.headers.get("api-key");
    const reqSecret = req.headers.get("api-secret");
    const reqRole = req.headers.get("role");

    if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
        return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
    }

    // ตรวจสอบ role ต้องเป็น buyer เท่านั้น
    if (reqRole !== "buyer") {
        return NextResponse.json({ msg: "Only buyer can get address data" }, { status: 403 });
    }

    try {
        const { type, provinceId, districtId } = await req.json();

        if (!type) {
            return NextResponse.json({ msg: "Missing type parameter" }, { status: 400 });
        }

        // ส่งข้อมูลจังหวัดทั้งหมด
        if (type === "provinces") {
            const provinces = await prisma.province.findMany({
                select: {
                    id: true,
                    name: true
                },
                orderBy: { name: "asc" }
            });

            return NextResponse.json({
                provinces,
                msg: "success",
                status: 200
            });
        }

        // ส่งข้อมูลอำเภอตามจังหวัดที่เลือก
        if (type === "districts") {
            if (!provinceId) {
                return NextResponse.json({ msg: "Missing provinceId" }, { status: 400 });
            }

            const districts = await prisma.district.findMany({
                where: { provinceId },
                select: {
                    id: true,
                    name: true,
                    provinceId: true
                },
                orderBy: { name: "asc" }
            });

            return NextResponse.json({
                districts,
                msg: "success",
                status: 200
            });
        }

        // ส่งข้อมูลตำบลตามอำเภอที่เลือก
        if (type === "subdistricts") {
            if (!districtId) {
                return NextResponse.json({ msg: "Missing districtId" }, { status: 400 });
            }

            const subdistricts = await prisma.subdistrict.findMany({
                where: { districtId },
                select: {
                    id: true,
                    name: true,
                    districtId: true
                },
                orderBy: { name: "asc" }
            });

            return NextResponse.json({
                subdistricts,
                msg: "success",
                status: 200
            });
        }

        return NextResponse.json({ msg: "Invalid type parameter" }, { status: 400 });

    } catch (error) {
        console.error("AddressData error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}