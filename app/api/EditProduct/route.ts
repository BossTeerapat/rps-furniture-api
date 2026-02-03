import prisma from "@/app/lib/db";
import { NextResponse } from "next/server";
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const API_KEY = process.env.VITE_API_KEY;
const API_SECRET = process.env.VITE_API_SECRET;

export async function POST(req: Request) {
  const reqKey = req.headers.get("api-key");
  const reqSecret = req.headers.get("api-secret");
  const reqRole = req.headers.get("role");

  if (reqKey !== API_KEY || reqSecret !== API_SECRET) {
    return NextResponse.json({ msg: "Unauthorized" }, { status: 401 });
  }
  if (reqRole !== "admin") {
    return NextResponse.json({ msg: "Only admin can edit products" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { productId, name, description, price, cost, salePrice, categoryId, stock, size, statusId, images, options } = body;

    if (!productId) {
      return NextResponse.json({ msg: "Missing productId" }, { status: 400 });
    }

    const existing = await prisma.product.findUnique({ where: { id: Number(productId) } });
    if (!existing) {
      return NextResponse.json({ msg: "Product not found" }, { status: 404 });
    }

    // If statusId provided, validate it exists
    if (typeof statusId !== 'undefined' && statusId !== null) {
      const st = await prisma.productStatus.findUnique({ where: { id: Number(statusId) } });
      if (!st) return NextResponse.json({ msg: "product status not found" }, { status: 400 });
    }

    // Prepare update data for core fields
    const updateData: any = {};
    if (typeof name !== 'undefined') updateData.name = name;
    if (typeof description !== 'undefined') updateData.description = description;
    if (typeof price !== 'undefined') updateData.price = Number(price);
    if (typeof cost !== 'undefined') updateData.cost = Number(cost);
    if (typeof salePrice !== 'undefined') updateData.salePrice = salePrice === null ? null : Number(salePrice);
    if (typeof categoryId !== 'undefined') updateData.categoryId = Number(categoryId);
    if (typeof stock !== 'undefined') updateData.stock = Number(stock);
    if (typeof size !== 'undefined') updateData.size = size;
    if (typeof statusId !== 'undefined') updateData.statusId = statusId === null ? null : Number(statusId);

    // Start transaction if images/options need sync
    let updatedProduct: any = null;
    if ((images && Array.isArray(images)) || (options && Array.isArray(options))) {
      // perform updates in transaction: update core fields, reset images/options then recreate
      const txOperations: any[] = [];

      // core update
      txOperations.push(prisma.product.update({ where: { id: Number(productId) }, data: updateData }));

      // images: remove then create
      if (images && Array.isArray(images)) {
        txOperations.push(prisma.productImage.deleteMany({ where: { productId: Number(productId) } }));
        // ensure upload dir exists
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        await mkdir(uploadDir, { recursive: true });

        for (const img of images) {
          // img can be string (url or data URI) or object { url }
          let urlValue: string | undefined;
          const imgStr = typeof img === 'string' ? img : (img && (img.url || img));
          if (typeof imgStr === 'string') {
            const match = imgStr.match(/^data:(image\/\w+);base64,(.+)$/);
            if (match) {
              const mime = match[1];
              const b64 = match[2];
              const ext = mime.split('/')[1] || 'png';
              const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
              const filePath = path.join(uploadDir, filename);
              const buffer = Buffer.from(b64, 'base64');
              await writeFile(filePath, buffer);
              urlValue = `/uploads/${filename}`;
            } else {
              // treat as URL
              urlValue = imgStr;
            }
          }

          if (urlValue) {
            txOperations.push(prisma.productImage.create({ data: { productId: Number(productId), url: urlValue } }));
          }
        }
      }

      // options: remove then create
      if (options && Array.isArray(options)) {
        txOperations.push(prisma.productOption.deleteMany({ where: { productId: Number(productId) } }));
        for (const opt of options) {
          // expect { type: 'COLOR'|'SIZE', value: string, stock?: number }
          txOperations.push(prisma.productOption.create({ data: { productId: Number(productId), type: opt.type, value: opt.value, stock: opt.stock ?? 0 } }));
        }
      }

      const results = await prisma.$transaction(txOperations);
      // first operation result is the product update
      updatedProduct = results[0];
    } else {
      // simple update
      updatedProduct = await prisma.product.update({ where: { id: Number(productId) }, data: updateData });
    }

    // return product with images and options
    const productWithRelations = await prisma.product.findUnique({
      where: { id: Number(productId) },
      include: { images: true, options: true, category: true, status: true }
    });

    return NextResponse.json({ product: productWithRelations, msg: 'Product updated' }, { status: 200 });
  } catch (error) {
    console.error('EditProduct error:', error);
    return NextResponse.json({ msg: 'Error: ' + (error as Error).message }, { status: 500 });
  }
}
