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
  if (reqRole !== "admin") {
    return NextResponse.json({ msg: "Only admin can delete accounts" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id || 0);
    const action = String(body.action || "").trim();
    if (!id) {
      return NextResponse.json({ msg: "Missing account id" }, { status: 400 });
    }
    if (!action) {
      return NextResponse.json({ msg: "Missing action (deleteBuyer|deleteEmployee)" }, { status: 400 });
    }

    // Find account and its role
    const acc = await prisma.account.findUnique({ where: { id }, include: { role: true } });
    if (!acc) {
      return NextResponse.json({ msg: "Account not found" }, { status: 404 });
    }

    // Prevent deleting admin accounts in any case
    if (acc.role?.name === "admin") {
      return NextResponse.json({ msg: "Cannot delete admin account" }, { status: 403 });
    }

    // Validate requested action against target account role
    if (action === "deleteBuyer") {
      if (acc.role?.name !== "buyer") {
        return NextResponse.json({ msg: "Target account is not a buyer" }, { status: 400 });
      }
    } else if (action === "deleteEmployee") {
      if (acc.role?.name !== "employee") {
        return NextResponse.json({ msg: "Target account is not an employee" }, { status: 400 });
      }
    } else {
      return NextResponse.json({ msg: "Unknown action" }, { status: 400 });
    }

    // Perform delete (hard delete). Wrap in transaction for future extensibility.
    await prisma.$transaction([prisma.account.delete({ where: { id } })]);

    return NextResponse.json({ msg: "Account deleted", id, action }, { status: 200 });
  } catch (error) {
    console.error("DeleteAccount error:", error);
    return NextResponse.json({ msg: "Error: " + (error as Error).message }, { status: 500 });
  }
}
