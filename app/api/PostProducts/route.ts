import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
  // ตรวจสอบ API KEY/SECRET จาก header
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  const reqRole = req.headers.get("role"); // เพิ่มการอ่าน role จาก header
  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }
  // ตรวจสอบว่าเป็น admin เท่านั้น
  if (reqRole !== "admin") {
    return NextResponse.json({ msg: "Only admin can create product" }, { status: 403 });
  }

  try {
    const {
      name,
      description,
      price,
      cost,
      salePrice,
      categoryId,
      stock,
      size,
      images, // รองรับทั้ง URL และ base64
      options,
      statusId,
    } = await req.json();

    // สร้างโฟลเดอร์สำหรับเก็บรูปสินค้า
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'products');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // โฟลเดอร์มีอยู่แล้ว
    }

    // จัดการกับรูปภาพ (รองรับทั้ง URL และ base64)
    const processedImages = [];
    if (images && Array.isArray(images)) {
      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        
        if (typeof image === 'string') {
          // ถ้าเป็น base64
          if (image.startsWith('data:image/')) {
            // แปลง base64 เป็น buffer
            const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');

            // สร้างชื่อไฟล์และ path
            const fileName = `product-${Date.now()}-${i + 1}.jpg`;
            const filePath = path.join(uploadsDir, fileName);

            // เขียนไฟล์
            await writeFile(filePath, buffer);

            // URL สำหรับเข้าถึงไฟล์
            const imageUrl = `/uploads/products/${fileName}`;
            processedImages.push(imageUrl);
          } else {
            // ถ้าเป็น URL ธรรมดา
            processedImages.push(image);
          }
        }
      }
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        cost,
        salePrice: salePrice ?? null,
        categoryId,
        stock: stock || 0,
        size,
        statusId: statusId ?? null,
        images: {
          create: processedImages.map((url: string) => ({ url })),
        },
        options: {
          create:
            options?.map(
              ({ type, value, stock }: { type: "COLOR" | "SIZE"; value: string; stock?: number }) => ({
                type,
                value,
                stock: stock ?? 0,
              })
            ) || [],
        },
      },
      include: {
        images: true,
        options: true,
        status: true,
      },
    });

    return NextResponse.json({ 
      res: product, 
      msg: "Product created successfully with images uploaded", 
      status: 200 
    });
  } catch (error) {
    console.error("Product create error:", error);
    return NextResponse.json({
      msg: "Error: " + (error as Error).message,
      status: 500,
    });
  }
}