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
        return NextResponse.json({ msg: "Only buyer can create order" }, { status: 403 });
    }

    try {
        const { accountId, addressId, cartItemIds, productTotal, shipping, total, paymentTypeId } = await req.json();

        if (!accountId || !addressId || !Array.isArray(cartItemIds) || cartItemIds.length === 0 || !paymentTypeId) {
            return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
        }

        // ตรวจสอบ paymentTypeId ว่ามีจริง
        const paymentType = await prisma.paymentType.findUnique({
            where: { id: paymentTypeId }
        });
        if (!paymentType) {
            return NextResponse.json({ msg: "Payment type not found" }, { status: 400 });
        }

        // กำหนดสถานะเริ่มต้นตาม paymentType
        let initialStatus = "pending"; // เริ่มต้น
        if (paymentType.name === "COD") {
            initialStatus = "verifying"; // COD ไปที่ "รอการตรวจสอบ"
        }

        const orderStatus = await prisma.orderStatus.findUnique({
            where: { name: initialStatus }
        });
        if (!orderStatus) {
            return NextResponse.json({ msg: "Order status not found" }, { status: 500 });
        }

        // ดึง cart items ที่เลือก (รวม options ด้วย)
        const cartItems = await prisma.cartItem.findMany({
            where: {
                id: { in: cartItemIds },
                cart: { accountId }
            },
            include: { 
                product: true,
                options: {                   // <-- เพิ่มนี้เพื่อเอา CartItemOption มา
                    include: { productOption: true }
                }
            }
        });

        if (!cartItems.length) {
            return NextResponse.json({ msg: "No selected items found" }, { status: 400 });
        }

        // ตรวจสอบ stock ของสินค้าและ option แต่ละชิ้น
        for (const item of cartItems) {
            // ตรวจสอบ stock ของสินค้าหลัก
            if (item.product.stock < item.quantity) {
                return NextResponse.json({
                    msg: `สินค้า "${item.product.name}" มีจำนวนไม่เพียงพอ (เหลือ ${item.product.stock} ชิ้น แต่สั่ง ${item.quantity} ชิ้น)`
                }, { status: 400 });
            }

            // ตรวจสอบ stock ของ option
            const cartItemOptions = await prisma.cartItemOption.findMany({
                where: { cartItemId: item.id },
                include: { productOption: true } 
            });

            for (const cartItemOption of cartItemOptions) {
                if (cartItemOption.productOption.stock < item.quantity) {
                    return NextResponse.json({
                        msg: `ตัวเลือก "${cartItemOption.productOption.value}" ของสินค้า "${item.product.name}" มีจำนวนไม่เพียงพอ (เหลือ ${cartItemOption.productOption.stock} ชิ้น แต่สั่ง ${item.quantity} ชิ้น)`
                    }, { status: 400 });
                }
            }
        }

        // สร้าง order
        const order = await prisma.order.create({
            data: {
                accountId,
                addressId,
                statusId: orderStatus.id,
                totalPrice: productTotal,
                shippingPrice: shipping,
                paymentTypeId,
                items: {
                    create: cartItems.map(item => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        price: item.product.salePrice || item.product.price, // ใช้ salePrice ถ้ามี
                        // สร้าง OrderItemOption จาก CartItemOption
                        OrderItemOption: {
                            create: item.options?.map(opt => ({
                                productOptionId: opt.productOptionId
                            })) ?? []
                        }
                    }))
                }
            },
            include: {
                items: {
                    include: {
                        product: {
                            include: {
                                images: { take: 1 }
                            }
                        },
                        OrderItemOption: {               // <-- ให้ response ส่ง productOption ด้วย
                            include: {
                                productOption: true
                            }
                        }
                    }
                },
                status: true,
                paymentType: true
            }
        });

        // ลด stock ของสินค้าและ option ที่สั่งซื้อ (aggregate per product / per option)
        const productQtyMap = new Map<number, number>();
        const productOptionQtyMap = new Map<number, number>();

        for (const item of cartItems) {
            // accumulate product quantity
            productQtyMap.set(item.productId, (productQtyMap.get(item.productId) || 0) + item.quantity);

            // accumulate option quantities using included item.options if present
            if (item.options && Array.isArray(item.options)) {
                for (const opt of item.options) {
                    // opt may have productOptionId or nested productOption
                    const optId = opt.productOptionId ?? opt.productOption?.id;
                    if (optId) {
                        productOptionQtyMap.set(optId, (productOptionQtyMap.get(optId) || 0) + item.quantity);
                    }
                }
            } else {
                // fallback: query cartItemOption rows for this cartItem
                const cartItemOptions = await prisma.cartItemOption.findMany({ where: { cartItemId: item.id } });
                for (const cio of cartItemOptions) {
                    const optId = cio.productOptionId;
                    if (optId) {
                        productOptionQtyMap.set(optId, (productOptionQtyMap.get(optId) || 0) + item.quantity);
                    }
                }
            }
        }

        // apply product decrements
        for (const [productId, qty] of productQtyMap.entries()) {
            await prisma.product.update({ where: { id: productId }, data: { stock: { decrement: qty } } });
        }

        // apply product option decrements
        for (const [optionId, qty] of productOptionQtyMap.entries()) {
            await prisma.productOption.update({ where: { id: optionId }, data: { stock: { decrement: qty } } });
        }

        // ลบ cart items ที่ถูกสั่งซื้อออกจากตะกร้า
        await prisma.cartItemOption.deleteMany({ where: { cartItemId: { in: cartItemIds } } });
        await prisma.cartItem.deleteMany({ where: { id: { in: cartItemIds } } });

        return NextResponse.json({
            order,
            msg: paymentType.name === "COD"
                ? "Order created successfully. Your order is under review."
                : "Order created. Please proceed to payment.",
            status: 201
        });
    } catch (error) {
        console.error("CreateOrder error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}