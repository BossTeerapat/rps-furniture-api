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
        return NextResponse.json({ msg: "Only buyer can update cart item quantity" }, { status: 403 });
    }

    try {
        const { cartItemId, accountId, action } = await req.json();
        // action: "increase" หรือ "decrease"
        if (!cartItemId || !accountId || !["increase", "decrease"].includes(action)) {
            return NextResponse.json({ msg: "Missing or invalid fields" }, { status: 400 });
        }

        // ตรวจสอบว่า cartItem นี้เป็นของ accountId นี้จริงหรือไม่
        const cartItem = await prisma.cartItem.findUnique({
            where: { id: cartItemId },
            include: { cart: true }
        });
        if (!cartItem || cartItem.cart.accountId !== accountId) {
            return NextResponse.json({ msg: "Cart item not found or not owned by this user" }, { status: 404 });
        }

        let newQuantity = cartItem.quantity;
        if (action === "increase") {
            newQuantity += 1;
        } else if (action === "decrease") {
            newQuantity -= 1;
        }

        // ถ้า newQuantity <= 0 ให้ลบ cartItem ทิ้ง
        if (newQuantity <= 0) {
            await prisma.$transaction([
                prisma.cartItemOption.deleteMany({ where: { cartItemId } }),
                prisma.cartItem.delete({ where: { id: cartItemId } })
            ]);
            return NextResponse.json({ msg: "Cart item deleted", status: 200 });
        }

        // อัปเดตจำนวนสินค้า
        const updatedCartItem = await prisma.cartItem.update({
            where: { id: cartItemId },
            data: { quantity: newQuantity }
        });

        return NextResponse.json({ cartItem: updatedCartItem, msg: "Quantity updated", status: 200 });
    } catch (error) {
        return NextResponse.json({ msg: "Error: " + (error as Error).message, status: 500 });
    }
}