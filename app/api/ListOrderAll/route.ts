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
    if (reqRole !== "admin" && reqRole !== "employee") {
        return NextResponse.json({ msg: "Only admin or employee can view orders", status: 403 });
    }

    try {
        const body = await req.json().catch(() => ({}));
        const action = String(body.action || "").trim();
        const page = Math.max(1, Number(body.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 10));

        let statusFilter = {};
        if (action) {
            const status = await prisma.orderStatus.findUnique({ where: { name: action } });
            if (!status) {
                return NextResponse.json({ msg: `Order status '${action}' not found` }, { status: 400 });
            }
            statusFilter = { statusId: status.id };
        }

        const total = await prisma.order.count({ where: statusFilter });

        const orders = await prisma.order.findMany({
            where: statusFilter,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: {
                account: true,
                address: {
                    include: {
                        province: true,
                        district: true,
                        subdistrict: true
                    }
                },
                items: {
                    include: {
                        product: {
                            include: {
                                images: {
                                    take: 1 // เอารูปแรกของสินค้า
                                }
                            }
                        },
                        // เพิ่มการส่ง option ที่เลือกใน OrderItem
                        OrderItemOption: {
                            include: {
                                productOption: {
                                    select: {
                                        id: true,
                                        type: true,
                                        value: true,
                                        stock: true
                                    }
                                }
                            }
                        }
                    }
                },
                status: true,
                paymentType: true,
                slips: true
            }
        });

        // แปลงผลลัพธ์เพื่อส่ง selectedOptions ในแต่ละ OrderItem (และลบ field ดิบออก)
        const ordersWithOptions = orders.map(order => {
            const items = order.items.map(item => {
                const rawOptions = (item as any).OrderItemOption ?? [];
                // แปลงเป็น list ของ productOption (พร้อม fallback ถ้า relation ไม่ถูก include)
                const selectedOptions = rawOptions.map((o: any) => {
                    const po = o.productOption ?? null;
                    return {
                        id: po?.id ?? o.productOptionId ?? null,
                        type: po?.type ?? null,
                        value: po?.value ?? null,
                        stock: po?.stock ?? null
                    };
                });
                // สร้าง object ใหม่สำหรับ item โดยเอา OrderItemOption ออกและเพิ่ม selectedOptions
                const { OrderItemOption, ...restItem } = item as any;
                return {
                    ...restItem,
                    selectedOptions
                };
            });
            return {
                ...order,
                items
            };
        });

        const totalPages = Math.max(1, Math.ceil(total / pageSize));

        return NextResponse.json({
            page,
            pageSize,
            total,
            totalPages,
            orders: ordersWithOptions,
            msg: "success",
            status: 200
        });
    } catch (error) {
        console.error("ListOrder error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}

// {
//   "action": "preparing"
// }
    //   { name: "pending", label: "รอชำระเงิน" },
    //   { name: "verifying", label: "อยู่ระหว่างตรวจสอบ" },
    //   { name: "preparing", label: "กำลังเตรียมสินค้า" },
    //   { name: "shipping", label: "กำลังนำส่ง" },
    //   { name: "completed", label: "นำส่งสำเร็จ" },
    //   { name: "canceled", label: "ยกเลิก" }