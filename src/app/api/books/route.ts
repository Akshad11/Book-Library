import { BookStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bookCreateSchema } from "@/lib/validators";

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const shelf = searchParams.get("shelf")?.trim() ?? "";

    const where: Prisma.BookWhereInput = {};

    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { author: { contains: q, mode: "insensitive" } },
        { isbn: { contains: q, mode: "insensitive" } },
        { rfidUid: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
      ];
    }

    if (status === "Available" || status === "Issued" || status === "Lost") {
      where.status = status as BookStatus;
    }

    if (shelf) {
      where.shelfLocation = shelf;
    }

    const books = await prisma.book.findMany({
      where,
      orderBy: [{ shelfLocation: "asc" }, { title: "asc" }],
    });

    return NextResponse.json({ books });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireAdmin();
  if (auth.error) {
    return auth.error;
  }

  try {
    const body: unknown = await request.json();
    const data = bookCreateSchema.parse(body);

    const book = await prisma.book.create({
      data,
    });

    return NextResponse.json({ book }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
