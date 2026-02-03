import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs"; // เพิ่มบรรทัดนี้

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
    // ตรวจสอบ API KEY/SECRET จาก header
    const reqKey = req.headers.get("api-key");
    const reqSecret = req.headers.get("api-secret");
    if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
        return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
    }

    try {
        const { username, password } = await req.json();

        if (!username || !password) {
            return NextResponse.json({ msg: "Missing username or password" }, { status: 400 });
        }

        // ดึงข้อมูลผู้ใช้รวม password (hash)
        const userWithPassword = await prisma.account.findUnique({
            where: { username },
            select: {
                id: true,
                firstname: true,
                lastname: true,
                phone: true,
                username: true,
                password: true,
                role: { select: { name: true } },
            },
        });

        // ถ้าไม่พบผู้ใช้
        if (!userWithPassword) {
            return NextResponse.json({ msg: "Invalid username or password" }, { status: 401 });
        }

        // เปรียบเทียบ password ที่ป้อนกับ hash ที่เก็บไว้
        const isPasswordValid = await bcrypt.compare(password, userWithPassword.password);
        if (!isPasswordValid) {
            return NextResponse.json({ msg: "Invalid username or password" }, { status: 401 });
        }

        // ลบ password ออกจาก response
        const { password: _, ...user } = userWithPassword;

        return NextResponse.json({ user, msg: "Login success", status: 200 });
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}
