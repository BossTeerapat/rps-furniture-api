import express from 'express';
import path from 'path';
import { fileURLToPath } from "url";
import cron from "node-cron";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import cors from "cors";
// import admin from "firebase-admin";

const app = express();
const prisma = new PrismaClient();
app.use(cors());

const PORT = 9000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

cron.schedule('* * * * *', async () => {
  console.log('Checking and notifying...');
  try {
    const users = await prisma.account.findMany();
    for (const user of users) {
      const response = await fetch(`http://localhost:3000/api/msg?userID=${user.id}`);
      const result = await response.json();
      console.log(`Response for user ${user.email}:`, result);
      console.log('_____________________________________________________');
    }
  } catch (error) {
    console.error('Error fetching /api/msg:', error);
  }
});

cron.schedule("0 0 * * *", async () => {
  console.log("🔄 Running scheduled database cleanup...");
  try {
    // ดึงข้อมูลที่มี day_count > 0
    const data = await prisma.user_To_Pills.findMany();

    let deletedCount = 0;
    let updatedCount = 0;

    for (const record of data) {
      if (record.day_count === 1 || record.day_count === 0) {
        // ถ้า day_count == 1 หรือ 0 ให้ลบ record ออกจาก DB
        await prisma.user_To_Pills.delete({
          where: { id: record.id },
        });
        deletedCount++;
        console.log(`🗑️ Deleted record ID: ${record.id}`);
      } else {
        // ลดค่า day_count ลง 1
        await prisma.user_To_Pills.update({
          where: { id: record.id },
          data: { day_count: record.day_count - 1 },
        });
        updatedCount++;
        console.log(`✅ Updated record ID: ${record.id}, new day_count: ${record.day_count - 1}`);
      }
    }

    console.log(`🔄 Total records processed: ${data.length}`);
    console.log(`✅ Updated: ${updatedCount} records`);
    console.log(`🗑️ Deleted: ${deletedCount} records`);
  } catch (error) {
    console.error("❌ Error updating or deleting records:", error);
  }
});

app.get("/getFile", (req, res) => {
  const filePath = path.join(__dirname, "public", "server.mjs");

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found" });
  }

  try {
    const content = fs.readFileSync(filePath, "utf8");
    console.error("content reading file:", content); // 🐞 Log error ออกมา

    res.json({ filename: "server.mjs", content: content });
  } catch (error) {
    console.error("Error reading file:", error); // 🐞 Log error ออกมา
    res.status(500).json({ error: "Error reading file" });
  }
});

app.use("/img", express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});