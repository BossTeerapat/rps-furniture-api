import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs"; 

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
        const { firstname, lastname, phone, username, password } = await req.json();

        // ตรวจสอบข้อมูลที่จำเป็น
        if (!firstname || !lastname || !phone || !username || !password) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        // กำหนด role ตาม header: ถ้าเรียกโดย admin ให้สร้างเป็น employee, มิฉะนั้นเป็น buyer
        const reqRoleHeader = req.headers.get("role");
        const targetRoleName = reqRoleHeader === "admin" ? "employee" : "buyer";

        const targetRole = await prisma.role.findUnique({ where: { name: targetRoleName } });
        if (!targetRole) {
            return NextResponse.json({ msg: `Role ${targetRoleName} not found` }, { status: 500 });
        }

        // เข้ารหัส password
        const hashedPassword = await bcrypt.hash(password, 10);

        // สร้างบัญชี (employee ถ้า admin เรียก, buyer ถ้าเป็น signup ปกติ)
        const user = await prisma.account.create({
            data: {
                firstname,
                lastname,
                phone,
                username,
                password: hashedPassword, // บันทึกเป็น hash
                roleId: targetRole.id,
            },
            select: {
                id: true,
                firstname: true,
                lastname: true,
                phone: true,
                username: true,
                role: { select: { name: true } },
            },
        });

        return NextResponse.json({ user, msg: "success", status: 201 });
    } catch (error) {
        console.error("CreateUser error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}