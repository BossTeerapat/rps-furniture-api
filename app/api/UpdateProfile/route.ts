import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";
const bcrypt = require('bcryptjs');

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
        const { accountId, firstname, lastname, phone, username, currentPassword, newPassword } = await req.json();

        if (!accountId) {
            return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
        }

        // ตรวจสอบว่า user มีอยู่จริง
        const existingUser = await prisma.account.findUnique({
            where: { id: accountId }
        });

        if (!existingUser) {
            return NextResponse.json({ msg: "User not found" }, { status: 404 });
        }

        // เตรียมข้อมูลที่จะอัปเดต
        let updateData: any = {};

        // อัปเดตข้อมูลทั่วไป
        if (firstname) updateData.firstname = firstname;
        if (lastname) updateData.lastname = lastname;
        if (phone) {
            // ตรวจสอบว่าเบอร์โทรไม่ซ้ำกับคนอื่น
            const phoneExists = await prisma.account.findFirst({
                where: {
                    phone,
                    id: { not: accountId }
                }
            });
            if (phoneExists) {
                return NextResponse.json({ msg: "Phone number already exists" }, { status: 400 });
            }
            updateData.phone = phone;
        }
        if (username) {
            // ตรวจสอบว่า username ไม่ซ้ำกับคนอื่น
            const usernameExists = await prisma.account.findFirst({
                where: {
                    username,
                    id: { not: accountId }
                }
            });
            if (usernameExists) {
                return NextResponse.json({ msg: "Username already exists" }, { status: 400 });
            }
            updateData.username = username;
        }

        // เปลี่ยนรหัสผ่าน (ถ้ามี)
        if (newPassword) {
            if (!currentPassword) {
                return NextResponse.json({ msg: "Current password required to change password" }, { status: 400 });
            }

            // ตรวจสอบรหัสผ่านเดิม
            const isValidPassword = await bcrypt.compare(currentPassword, existingUser.password);
            if (!isValidPassword) {
                return NextResponse.json({ msg: "Current password is incorrect" }, { status: 400 });
            }

            // เข้ารหัสรหัสผ่านใหม่
            const saltRounds = 10;
            const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);
            updateData.password = hashedNewPassword;
        }

        // อัปเดตข้อมูล
        const updatedUser = await prisma.account.update({
            where: { id: accountId },
            data: updateData,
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
                }
            }
        });

        return NextResponse.json({
            user: updatedUser,
            msg: "User updated successfully",
            status: 200
        });
    } catch (error) {
        console.error("EditUserDetail error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}