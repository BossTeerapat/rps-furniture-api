const { PrismaClient } = require('@prisma/client');
const bcryptjs = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  // ลบข้อมูลเก่า
  await prisma.review.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productOption.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.account.deleteMany();
  await prisma.role.deleteMany();

  // สร้าง role
  await prisma.role.createMany({
    data: [
      { name: 'admin' },
      { name: 'employee' },
      { name: 'buyer' },
    ],
    skipDuplicates: true,
  });

  // เข้ารหัส password
  const saltRounds = 10;
  const hashedPassword = await bcryptjs.hash('1234', saltRounds);

  // Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
  // ts-node prisma/seed.ts

  // สร้างบัญชี admin และ buyer
  const admin = await prisma.account.create({
    data: {
      firstname: 'Admin',
      lastname: 'แอดมิน',
      phone: '0999999999',
      username: 'admin',
      password: hashedPassword, // ใช้ password ที่เข้ารหัสแล้ว
      roleId: 1, // admin
    },
  });

  const employee = await prisma.account.create({
    data: {
      firstname: 'employee',
      lastname: 'พนักงาน',
      phone: '0888888888',
      username: 'employee',
      password: hashedPassword, // ใช้ password ที่เข้ารหัสแล้ว
      roleId: 2, // employee
    },
  });

  const buyer = await prisma.account.create({
    data: {
      firstname: 'buyer',
      lastname: 'ลูกค้า',
      phone: '0777777777',
      username: 'buyer',
      password: hashedPassword, // ใช้ password ที่เข้ารหัสแล้ว
      roleId: 3, // buyer
    },
  });

  // สร้างหมวดหมู่
  const categories = await prisma.category.createMany({
    data: [
      { name: 'เตียงนอน' },
      { name: 'ตู้เสื้อผ้า' },
      { name: 'โต๊ะอาหาร' },
      { name: 'ที่นอน' },
      { name: 'โซฟา' },
      { name: 'ตู้กับข้าว' },
      { name: 'เก้าอี้' },
      { name: 'ชั้นวางของ' },
      { name: 'ซิ้งล้างจาน' },
    ],
    skipDuplicates: true,
  });

  // สร้าง status
  const statuses = await prisma.productStatus.createMany({
    data: [
      { name: 'new', label: 'สินค้าใหม่' },
      { name: 'bestseller', label: 'สินค้าขายดี' },
      { name: 'sale', label: 'สินค้าลดราคา' },
      { name: 'recommend', label: 'สินค้าแนะนำ' },
    ],
    skipDuplicates: true,
  });

  // สร้างจังหวัดชัยนาท พร้อมอำเภอและตำบลตัวอย่าง
  const chainat = await prisma.province.upsert({
    where: { name: "ชัยนาท" },
    update: {},
    create: {
      name: "ชัยนาท",
      districts: {
        create: [
          {
            name: "เมืองชัยนาท",
            subdistricts: {
              create: [
                { name: "ชัยนาท" },
                { name: "ท่าชัย" },
                { name: "ธรรมามูล" },
                { name: "นางลือ" },
                { name: "บ้านกล้วย" },
                { name: "หาดท่าเสา" },
                { name: "เขาท่าพระ" },
                { name: "เสือโฮก" },
                { name: "ในเมือง" }
              ]
            }
          },
          {
            name: "มโนรมย์",
            subdistricts: {
              create: [
                { name: "คุ้งสำเภา" },
                { name: "ท่าฉนวน" },
                { name: "วัดโคก" },
                { name: "ศิลาดาน" },
                { name: "หางน้ำสาคร" },
                { name: "อู่ตะเภา" },
                { name: "ไร่พัฒนา" }
              ]
            }
          },
          {
            name: "วัดสิงห์",
            subdistricts: {
              create: [
                { name: "บ่อแร่" },
                { name: "มะขามเฒ่า" },
                { name: "วังหมัน" },
                { name: "วัดสิงห์" },
                { name: "หนองขุ่น" },
                { name: "หนองน้อย" },
                { name: "หนองบัว" }
              ]
            }
          },
          {
            name: "สรรคบุรี",
            subdistricts: {
              create: [
                { name: "ดงคอน" },
                { name: "ดอนกำ" },
                { name: "บางขุด" },
                { name: "ห้วยกรด" },
                { name: "ห้วยกรดพัฒนา" },
                { name: "เที่ยงแท้" },
                { name: "แพรกศรีราชา" },
                { name: "โพงาม" }
              ]
            }
          },
          {
            name: "สรรพยา",
            subdistricts: {
              create: [
                { name: "ตลุก" },
                { name: "บางหลวง" },
                { name: "สรรพยา" },
                { name: "หาดอาษา" },
                { name: "เขาแก้ว" },
                { name: "โพนางดำตก" },
                { name: "โพนางดำออก" }

              ]
            }
          },
          {
            name: "หนองมะโมง",
            subdistricts: {
              create: [
                { name: "กุดจอก" },
                { name: "วังตะเคียน" },
                { name: "สะพานหิน" },
                { name: "หนองมะโมง" }
              ]
            }
          },
          {
            name: "หันคา",
            subdistricts: {
              create: [
                { name: "บ้านเชี่ยน" },
                { name: "วังไก่เถื่อน" },
                { name: "สามง่ามท่าโบสถ์" },
                { name: "หนองแซง" },
                { name: "หันคา" },
                { name: "ห้วยงู" },
                { name: "เด่นใหญ่" },
                { name: "ไพรนกยูง" }
              ]
            }
          },

          {
            name: "เนินขาม",
            subdistricts: {
              create: [
                { name: "กะบกเตี้ย" },
                { name: "สุขเดือนห้า" },
                { name: "เนินขาม" }

              ]
            }
          }
        ]
      }
    }
  });

  // ตัวอย่างการเพิ่ม address ที่อ้างถึง district/province/subdistrict
  const buyerDistrict = await prisma.district.findFirst({
    where: { name: "เมืองชัยนาท", provinceId: chainat.id }
  });
  const buyerSubdistrict = await prisma.subdistrict.findFirst({
    where: { name: "ในเมือง", districtId: buyerDistrict.id }
  });

  await prisma.address.create({
    data: {
      accountId: 3,
      fullName: "สมชาย ใจดี",
      phone: "0812345678",
      address: "123/45 หมู่บ้านสุขใจ ถนนสุขสันต์",
      provinceId: chainat.id,
      districtId: buyerDistrict.id,
      subdistrictId: buyerSubdistrict.id,
      isDefault: true
    }
  });

  await prisma.orderStatus.createMany({
    data: [
      { name: "pending", label: "รอชำระเงิน" },
      { name: "verifying", label: "อยู่ระหว่างตรวจสอบ" },
      { name: "preparing", label: "กำลังเตรียมสินค้า" },
      { name: "shipping", label: "กำลังนำส่ง" },
      { name: "completed", label: "นำส่งสำเร็จ" },
      { name: "canceled", label: "ยกเลิก" },
      { name: "success", label: "สำเร็จ" }
    ]
  });
  await prisma.paymentType.createMany({
    data: [
      { name: "COD", label: "เก็บเงินปลายทาง" },
      { name: "QR", label: "โอนผ่าน Qr code" }
    ]
  });


  // ดึง categories ที่สร้างไว้
  const allCategories = await prisma.category.findMany();

  const products = [
    {
      name: "เตียงนอน 6 ฟุต",
      description: "เตียงนอนขนาด 6 ฟุต โครงไม้แท้ แข็งแรง",
      price: 1500,
      cost: 500,
      salePrice: 1000,
      categoryId: 1,
      stock: 45,
      size: "6 ฟุต",
      statusId: 1, // new
      images: {
        create: [
          { url: "https://thumbs.dreamstime.com/b/d%C3%A9mo-des-textes-de-timbre-64762629.jpg" },
          { url: "https://thumbs.dreamstime.com/b/d%C3%A9mo-des-textes-de-timbre-64762629.jpg" }
        ]
      },
      options: {
        create: [
          { type: "COLOR", value: "แดง", stock: 5 },
          { type: "COLOR", value: "น้ำเงิน", stock: 5 },
          { type: "COLOR", value: "เทาเข้ม", stock: 5 },
          { type: "COLOR", value: "ชมพู", stock: 5 },
          { type: "COLOR", value: "น้ำตาล", stock: 5 },
          { type: "COLOR", value: "ฟ้า", stock: 5 },
          { type: "COLOR", value: "เขียวอ่อน", stock: 5 },
          { type: "COLOR", value: "ขาว", stock: 5 },
          { type: "COLOR", value: "ดำ", stock: 5 }
        ]
      }
    },
    {
      name: "ตู้เสื้อผ้าไม้สัก",
      description: "ตู้เสื้อผ้าไม้สัก 2 บาน แข็งแรง ทนทาน",
      price: 2500,
      cost: 1000,
      salePrice: 2000,
      categoryId: 2,
      stock: 10,
      size: "120x60x200 ซม.",
      statusId: 2, // bestseller
      images: {
        create: [
          { url: "https://thumbs.dreamstime.com/b/d%C3%A9mo-des-textes-de-timbre-64762629.jpg" }
        ]
      },
      options: {
        create: [
          { type: "COLOR", value: "ลายปลาทอง", stock: 5 },
          { type: "COLOR", value: "ลายดอกไม้", stock: 5 }
        ]
      }
    },
    {
      name: "โต๊ะอาหาร 4 ที่นั่ง",
      description: "โต๊ะอาหารไม้ พร้อมเก้าอี้ 4 ตัว",
      price: 4600,
      cost: 2000,
      salePrice: 4000,
      categoryId: 3,
      stock: 12,
      size: "90x90x75 ซม.",
      statusId: 3, // sale
      images: {
        create: [
          { url: "https://thumbs.dreamstime.com/b/d%C3%A9mo-des-textes-de-timbre-64762629.jpg" }
        ]
      },
      options: {
        create: [
          { type: "COLOR", value: "โอ๊ค", stock: 5 },
          { type: "COLOR", value: "ขาว", stock: 5 }
        ]
      }
    },
    {
      name: "ที่นอนยางพารา 5 ฟุต",
      description: "ที่นอนยางพาราแท้ หนานุ่ม รองรับสรีระ",
      price: 9000,
      cost: 4000,
      salePrice: 8000,
      categoryId: 4,
      stock: 45,
      size: "5 ฟุต",
      statusId: 1, // new
      images: {
        create: [
          { url: "https://thumbs.dreamstime.com/b/d%C3%A9mo-des-textes-de-timbre-64762629.jpg" }
        ]
      },
      options: {
        create: [
          { type: "COLOR", value: "แดง", stock: 5 },
          { type: "COLOR", value: "น้ำเงิน", stock: 5 },
          { type: "COLOR", value: "เทาเข้ม", stock: 5 },
          { type: "COLOR", value: "ชมพู", stock: 5 },
          { type: "COLOR", value: "น้ำตาล", stock: 5 },
          { type: "COLOR", value: "ฟ้า", stock: 5 },
          { type: "COLOR", value: "เขียวอ่อน", stock: 5 },
          { type: "COLOR", value: "ขาว", stock: 5 },
          { type: "COLOR", value: "ดำ", stock: 5 }
        ]
      }
    },
    {
      name: "โซฟาเบดปรับนอนได้",
      description: "โซฟาเบด 3 ที่นั่ง ปรับนอนได้ ผ้ากำมะหยี่",
      price: 16000,
      cost: 8000,
      salePrice: 5500,
      categoryId: 5,
      stock: 25,
      size: "200x90x80 ซม.",
      statusId: 4, // recommend
      images: {
        create: [
          { url: "https://thumbs.dreamstime.com/b/d%C3%A9mo-des-textes-de-timbre-64762629.jpg" }
        ]
      },
      options: {
        create: [
          { type: "COLOR", value: "แดง", stock: 5 },
          { type: "COLOR", value: "น้ำเงิน", stock: 5 },
          { type: "COLOR", value: "เทาเข้ม", stock: 5 },
          { type: "COLOR", value: "ชมพู", stock: 5 },
          { type: "COLOR", value: "น้ำตาล", stock: 5 },
        ]
      }
    }
  ];

  // เพิ่มหรืออัปเดตสินค้าแต่ละตัว (idempotent)
  for (const product of products) {
    // upsert by unique name
    const existing = await prisma.product.findUnique({ where: { name: product.name } });
    if (existing) {
      // update core fields
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          price: product.price,
          cost: product.cost,
          salePrice: product.salePrice,
          categoryId: product.categoryId,
          stock: product.stock,
          size: product.size,
          statusId: product.statusId,
        },
      });

      // sync images: remove existing and recreate
      await prisma.productImage.deleteMany({ where: { productId: existing.id } });
      if (product.images && product.images.create) {
        for (const img of product.images.create) {
          await prisma.productImage.create({ data: { productId: existing.id, url: img.url } });
        }
      }

      // sync options: remove existing options then recreate
      await prisma.productOption.deleteMany({ where: { productId: existing.id } });
      if (product.options && product.options.create) {
        for (const opt of product.options.create) {
          await prisma.productOption.create({ data: { productId: existing.id, type: opt.type, value: opt.value, stock: opt.stock || 0 } });
        }
      }
    } else {
      await prisma.product.create({ data: product });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

