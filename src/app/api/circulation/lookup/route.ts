import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code")?.trim() ?? "";
    const type = searchParams.get("type")?.trim() ?? "auto";

    if (!code) {
      return NextResponse.json(
        { error: "Query parameter 'code' is required" },
        { status: 400 }
      );
    }

    const now = new Date();

    if (type === "member" || type === "auto") {
      const member = await prisma.member.findUnique({
        where: { cardUid: code },
        include: {
          transactions: {
            where: { returnedAt: null },
            include: {
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true,
                  rfidUid: true,
                  barcode: true,
                  shelfLocation: true,
                },
              },
            },
            orderBy: { dueAt: "asc" },
          },
        },
      });

      if (member) {
        const activeLoans = member.transactions.map((tx) => ({
          id: tx.id,
          bookId: tx.bookId,
          issuedAt: tx.issuedAt,
          dueAt: tx.dueAt,
          isOverdue: tx.dueAt < now,
          book: tx.book,
        }));

        return NextResponse.json({
          kind: "member",
          member: {
            id: member.id,
            name: member.name,
            cardUid: member.cardUid,
            email: member.email,
            phone: member.phone,
            active: member.active,
            activeLoans,
            overdueCount: activeLoans.filter((l) => l.isOverdue).length,
          },
        });
      }

      if (type === "member") {
        return NextResponse.json(
          { error: `No member found with card UID "${code}"` },
          { status: 404 }
        );
      }
    }

    if (type === "book" || type === "auto") {
      const book = await prisma.book.findFirst({
        where: {
          OR: [{ rfidUid: code }, { barcode: code }, { isbn: code }],
        },
        include: {
          transactions: {
            where: { returnedAt: null },
            take: 1,
            orderBy: { issuedAt: "desc" },
            include: {
              member: {
                select: {
                  id: true,
                  name: true,
                  cardUid: true,
                },
              },
            },
          },
        },
      });

      if (book) {
        const activeTx = book.transactions[0] ?? null;
        return NextResponse.json({
          kind: "book",
          book: {
            id: book.id,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            rfidUid: book.rfidUid,
            barcode: book.barcode,
            status: book.status,
            shelfLocation: book.shelfLocation,
            activeTransaction: activeTx
              ? {
                  id: activeTx.id,
                  issuedAt: activeTx.issuedAt,
                  dueAt: activeTx.dueAt,
                  isOverdue: activeTx.dueAt < now,
                  member: activeTx.member,
                }
              : null,
          },
        });
      }
    }

    return NextResponse.json(
      { error: `No member or book found for code "${code}"` },
      { status: 404 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
