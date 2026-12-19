import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bookUpdateSchema } from "@/lib/validators";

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
    const book = await prisma.book.findUnique({ where: { id } });
    if (!book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    return NextResponse.json({ book });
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
    const data = bookUpdateSchema.parse(body);

    const book = await prisma.book.update({
      where: { id },
      data,
    });

    return NextResponse.json({ book });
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
    await prisma.book.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
