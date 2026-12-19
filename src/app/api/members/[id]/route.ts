import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { memberUpdateSchema } from "@/lib/validators";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  { params }: RouteParams
): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const { id } = await params;
    const member = await prisma.member.findUnique({
      where: { id },
      include: {
        transactions: {
          where: { returnedAt: null },
          include: { book: true },
          orderBy: { dueAt: "asc" },
        },
      },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json({ member });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteParams
): Promise<NextResponse> {
  const auth = await requireAdmin();
  if (auth.error) {
    return auth.error;
  }

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const data = memberUpdateSchema.parse(body);

    const member = await prisma.member.update({
      where: { id },
      data: {
        ...data,
        ...(data.email ? { email: data.email.toLowerCase() } : {}),
      },
    });

    return NextResponse.json({ member });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteParams
): Promise<NextResponse> {
  const auth = await requireAdmin();
  if (auth.error) {
    return auth.error;
  }

  try {
    const { id } = await params;
    await prisma.member.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
