import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

// ตารางเรทค่าส่ง
const shippingRates: { min: number; rates: Record<string, number> }[] = [
  {
    min: 5000,
    rates: {
      "เมืองชัยนาท": 0,
      "มโนรมย์": 0,
      "สรรคบุรี": 0,
      "วัดสิงห์": 0,
      "หันคา": 0,
      "หนองมะโมง": 0,
      "เนินขาม": 0,
    },
  },
  {
    min: 4000,
    rates: {
      "เมืองชัยนาท": 0,
      "มโนรมย์": 0,
      "สรรคบุรี": 0,
      "วัดสิงห์": 100,
      "หันคา": 100,
      "หนองมะโมง": 200,
      "เนินขาม": 250,
    },
  },
  {
    min: 2000,
    rates: {
      "เมืองชัยนาท": 0,
      "มโนรมย์": 0,
      "สรรคบุรี": 0,
      "วัดสิงห์": 100,
      "หันคา": 150,
      "หนองมะโมง": 300,
      "เนินขาม": 300,
    },
  },
  {
    min: 1000,
    rates: {
      "เมืองชัยนาท": 0,
      "มโนรมย์": 0,
      "สรรคบุรี": 50,
      "วัดสิงห์": 200,
      "หันคา": 300,
      "หนองมะโมง": 400,
      "เนินขาม": 400,
    },
  },
];

export async function POST(req: Request) {
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  const reqRole = req.headers.get("role");
  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }
  if (reqRole !== "buyer") {
    return NextResponse.json({ msg: "Only buyer can calculate price" }, { status: 403 });
  }

  try {
    const { accountId, addressId, cartItemIds } = await req.json();
    if (!accountId || !addressId || !Array.isArray(cartItemIds) || cartItemIds.length === 0) {
      return NextResponse.json({ msg: "Missing required fields" }, { status: 400 });
    }

    // ดึง cart items ที่เลือก
    const cartItems = await prisma.cartItem.findMany({
      where: {
        id: { in: cartItemIds },
        cart: { accountId }
      },
      include: { product: true }
    });

    if (!cartItems.length) {
      return NextResponse.json({ msg: "No selected items found", status: 400 });
    }

    // คำนวณราคารวมสินค้า (ใช้ salePrice หากมี ถ้าไม่มีใช้ price)
    const productTotal = cartItems.reduce(
      (sum, item) => {
        // ใช้ salePrice หากมี ถ้าไม่มีใช้ price
        const itemPrice = item.product.salePrice ?? item.product.price;
        return sum + (itemPrice * item.quantity);
      },
      0
    );

    // ดึง address
    const address = await prisma.address.findUnique({
      where: { id: addressId },
      include: { district: true },
    });

    if (!address) {
      return NextResponse.json({ msg: "Address not found", status: 404 });
    }

    // หาชื่ออำเภอ
    const districtName = address.district.name;

    // หาเรทค่าส่ง
    let shipping = 0;
    for (const rate of shippingRates) {
      if (productTotal >= rate.min) {
        shipping = rate.rates[districtName] ?? 0;
        break;
      }
    }

    const total = productTotal + shipping;

    return NextResponse.json({
      productTotal,
      shipping,
      total,
      msg: "success",
      status: 200,
    });
  } catch (error) {
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}