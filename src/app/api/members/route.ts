import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { memberCreateSchema } from "@/lib/validators";

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const activeParam = searchParams.get("active");

    const where: Prisma.MemberWhereInput = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { cardUid: { contains: q, mode: "insensitive" } },
      ];
    }

    if (activeParam === "true") {
      where.active = true;
    } else if (activeParam === "false") {
      where.active = false;
    }

    const members = await prisma.member.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            transactions: {
              where: { returnedAt: null },
            },
          },
        },
      },
    });

    return NextResponse.json({ members });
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
    const data = memberCreateSchema.parse(body);

    const member = await prisma.member.create({
      data: {
        ...data,
        email: data.email.toLowerCase(),
      },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
