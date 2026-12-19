import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const now = new Date();

    const [totalBooks, currentlyIssued, overdueToday, activeMembers, recentTransactions] =
      await Promise.all([
        prisma.book.count(),
        prisma.book.count({ where: { status: "Issued" } }),
        prisma.transaction.count({
          where: {
            returnedAt: null,
            dueAt: { lt: now },
          },
        }),
        prisma.member.count({ where: { active: true } }),
        prisma.transaction.findMany({
          take: 15,
          orderBy: { issuedAt: "desc" },
          include: {
            book: {
              select: {
                id: true,
                title: true,
                rfidUid: true,
                barcode: true,
                shelfLocation: true,
              },
            },
            member: {
              select: {
                id: true,
                name: true,
                cardUid: true,
              },
            },
            handledByUser: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        }),
      ]);

    return NextResponse.json({
      stats: {
        totalBooks,
        currentlyIssued,
        overdueToday,
        activeMembers,
      },
      recentTransactions,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
