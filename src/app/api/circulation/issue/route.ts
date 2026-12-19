import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { circulationIssueSchema } from "@/lib/validators";

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const body: unknown = await request.json();
    const data = circulationIssueSchema.parse(body);

    const uniqueBookIds = Array.from(new Set(data.bookIds));
    const envDefaultDays = Number(process.env.DEFAULT_LOAN_DAYS ?? "14");
    const loanDays =
      data.loanDays ?? (Number.isFinite(envDefaultDays) && envDefaultDays > 0 ? envDefaultDays : 14);

    const issuedAt = new Date();
    const dueAt = new Date(issuedAt.getTime() + loanDays * 24 * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.member.findUnique({
        where: { id: data.memberId },
      });

      if (!member) {
        return { error: "Member not found", status: 404 as const };
      }

      if (!member.active) {
        return {
          error: `Member "${member.name}" is inactive and cannot borrow books`,
          status: 400 as const,
        };
      }

      const books = await tx.book.findMany({
        where: { id: { in: uniqueBookIds } },
      });

      if (books.length !== uniqueBookIds.length) {
        return {
          error: "One or more selected books were not found",
          status: 404 as const,
        };
      }

      const unavailable = books.filter((b) => b.status !== "Available");
      if (unavailable.length > 0) {
        const titles = unavailable.map((b) => `${b.title} (${b.status})`).join(", ");
        return {
          error: `Cannot issue unavailable books: ${titles}`,
          status: 409 as const,
        };
      }

      const updateResult = await tx.book.updateMany({
        where: {
          id: { in: uniqueBookIds },
          status: "Available",
        },
        data: { status: "Issued" },
      });

      if (updateResult.count !== uniqueBookIds.length) {
        return {
          error: "Concurrent modification detected. Please re-scan and try again.",
          status: 409 as const,
        };
      }

      const transactions = await Promise.all(
        uniqueBookIds.map((bookId) =>
          tx.transaction.create({
            data: {
              bookId,
              memberId: member.id,
              issuedAt,
              dueAt,
              handledByUserId: auth.user.sub,
            },
            include: {
              book: {
                select: { id: true, title: true, rfidUid: true, barcode: true },
              },
            },
          })
        )
      );

      return { transactions, status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      {
        issuedCount: result.transactions.length,
        dueAt: dueAt.toISOString(),
        transactions: result.transactions,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
