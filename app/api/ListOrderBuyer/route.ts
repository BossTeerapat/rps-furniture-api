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
        return NextResponse.json({ msg: "Only buyer can view their orders", status: 403 });
    }

    try {
        const body = await req.json().catch(() => ({}));
        const accountId = Number(body.accountId || 0);
        const statusNames = body.statusNames;
        const page = Math.max(1, Number(body.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 10));

        if (!accountId) {
            return NextResponse.json({ msg: "Missing accountId" }, { status: 400 });
        }

        // สร้าง filter conditions
        let whereCondition: any = { accountId };

        // กรองตาม statusNames (ถ้ามี)
        if (statusNames && Array.isArray(statusNames) && statusNames.length > 0) {
            const orderStatuses = await prisma.orderStatus.findMany({
                where: { name: { in: statusNames } }
            });

            if (orderStatuses.length === 0) {
                return NextResponse.json({ msg: "No valid order status found" }, { status: 404 });
            }

            whereCondition.statusId = { in: orderStatuses.map(status => status.id) };
        }

        const total = await prisma.order.count({ where: whereCondition });

        const orders = await prisma.order.findMany({
            where: whereCondition,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: {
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
                        OrderItemOption: {                      // เพิ่มการส่ง option ที่เลือกใน OrderItem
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
                slips: true,
                deliveryEmployee: { // เพิ่มข้อมูลพนักงานส่งของ
                    select: {
                        id: true,
                        firstname: true,
                        lastname: true,
                        phone: true,
                        role: {
                            select: {
                                name: true
                            }
                        }
                    }
                }
            }
        });

        // แปลงผลลัพธ์เพื่อส่ง selectedOptions ในแต่ละ OrderItem (และลบ field ดิบออก)
        const ordersWithOptions = orders.map(order => {
            const items = order.items.map(item => {
                const rawOptions = (item as any).OrderItemOption ?? [];
                const selectedOptions = rawOptions.map((o: any) => {
                    const po = o.productOption ?? null;
                    return {
                        id: po?.id ?? o.productOptionId ?? null,
                        type: po?.type ?? null,
                        value: po?.value ?? null,
                        stock: po?.stock ?? null
                    };
                });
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

        // สร้าง response message
        let responseMsg = "success";
        let filterInfo: any = {};

        if (statusNames && statusNames.length > 0) {
            const statuses = await prisma.orderStatus.findMany({
                where: { name: { in: statusNames } }
            });
            filterInfo.statuses = statuses.map(s => s.label);
        }

        const totalPages = Math.max(1, Math.ceil(total / pageSize));

        return NextResponse.json({
            filterInfo,
            page,
            pageSize,
            total,
            totalPages,
            orders: ordersWithOptions,
            count: ordersWithOptions.length,
            msg: responseMsg,
            status: 200
        });
    } catch (error) {
        console.error("ListOrderBuyer error:", error);
        return NextResponse.json({
            msg: "Error: " + (error as Error).message,
            status: 500,
        });
    }
}