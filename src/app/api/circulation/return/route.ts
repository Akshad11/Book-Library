import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { circulationReturnSchema } from "@/lib/validators";

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const body: unknown = await request.json();
    const data = circulationReturnSchema.parse(body);

    const uniqueBookIds = Array.from(new Set(data.bookIds));
    const returnedAt = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const books = await tx.book.findMany({
        where: { id: { in: uniqueBookIds } },
      });

      if (books.length !== uniqueBookIds.length) {
        return {
          error: "One or more selected books were not found",
          status: 404 as const,
        };
      }

      const openTransactions = await tx.transaction.findMany({
        where: {
          bookId: { in: uniqueBookIds },
          returnedAt: null,
        },
        include: {
          book: {
            select: { id: true, title: true, rfidUid: true },
          },
          member: {
            select: { id: true, name: true, cardUid: true },
          },
        },
      });

      if (openTransactions.length === 0) {
        return {
          error: "None of the selected books have an active loan to return",
          status: 409 as const,
        };
      }

      const txIds = openTransactions.map((t) => t.id);
      const returnedBookIds = openTransactions.map((t) => t.bookId);

      await tx.transaction.updateMany({
        where: { id: { in: txIds }, returnedAt: null },
        data: { returnedAt },
      });

      await tx.book.updateMany({
        where: { id: { in: returnedBookIds } },
        data: { status: "Available" },
      });

      const overdueCount = openTransactions.filter(
        (t) => t.dueAt < returnedAt
      ).length;

      return {
        returnedCount: openTransactions.length,
        overdueCount,
        returnedTransactions: openTransactions,
        status: 200 as const,
      };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      returnedCount: result.returnedCount,
      overdueCount: result.overdueCount,
      returnedAt: returnedAt.toISOString(),
      transactions: result.returnedTransactions,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
