"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  ClipboardCheck,
  RefreshCw,
  Users,
} from "lucide-react";
import { StatusBadge, type BadgeStatus } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

interface DashboardStats {
  totalBooks: number;
  currentlyIssued: number;
  overdueToday: number;
  activeMembers: number;
}

interface RecentTransaction {
  id: string;
  issuedAt: string;
  dueAt: string;
  returnedAt: string | null;
  book: {
    id: string;
    title: string;
    rfidUid: string;
    barcode: string;
    shelfLocation: string;
  };
  member: {
    id: string;
    name: string;
    cardUid: string;
  };
  handledByUser: {
    id: string;
    name: string;
  };
}

function getTxStatus(tx: RecentTransaction): BadgeStatus {
  if (tx.returnedAt) return "Returned";
  if (new Date(tx.dueAt) < new Date()) return "Overdue";
  return "Issued";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function DashboardPage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [transactions, setTransactions] = useState<RecentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to load dashboard");
      }
      const data = (await res.json()) as {
        stats: DashboardStats;
        recentTransactions: RecentTransaction[];
      };
      setStats(data.stats);
      setTransactions(data.recentTransactions);
    } catch {
      toast("Could not load dashboard metrics", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Library inventory overview and recent circulation activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/circulation"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#09090B] px-3.5 text-sm font-medium text-[#FFFFFF] hover:opacity-90 dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>Circulation Desk</span>
          </Link>
          <Link
            href="/audit"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm font-medium hover:bg-[#E4E4E7] dark:border-[#27272A] dark:bg-[#18181B] dark:hover:bg-[#27272A]"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Shelf Audit</span>
          </Link>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm font-medium hover:bg-[#F4F4F5] disabled:opacity-50 dark:border-[#27272A] dark:bg-[#09090B] dark:hover:bg-[#18181B]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            <span>Total Books</span>
            <BookOpen className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">
            {loading || !stats ? "—" : stats.totalBooks}
          </p>
        </div>

        <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            <span>Currently Issued</span>
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">
            {loading || !stats ? "—" : stats.currentlyIssued}
          </p>
        </div>

        <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            <span>Overdue Today</span>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">
            {loading || !stats ? "—" : stats.overdueToday}
          </p>
        </div>

        <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            <span>Active Members</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">
            {loading || !stats ? "—" : stats.activeMembers}
          </p>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="border-b border-[#E4E4E7] px-4 py-3 dark:border-[#27272A]">
          <h2 className="text-sm font-semibold">Recent Circulation Activity</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            No circulation transactions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#F4F4F5] text-xs uppercase tracking-wider text-[#09090B]/65 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]/65">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Book</th>
                  <th className="px-4 py-2.5 font-medium">Tag</th>
                  <th className="px-4 py-2.5 font-medium">Member</th>
                  <th className="px-4 py-2.5 font-medium">Issued</th>
                  <th className="px-4 py-2.5 font-medium">Due</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Handled By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-[#F4F4F5]/60 dark:hover:bg-[#18181B]/60"
                  >
                    <td className="px-4 py-2.5 font-medium">{tx.book.title}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#09090B]/70 dark:text-[#FAFAFA]/70">
                      {tx.book.rfidUid}
                    </td>
                    <td className="px-4 py-2.5">
                      <span>{tx.member.name}</span>
                      <span className="ml-1.5 font-mono text-xs text-[#09090B]/55 dark:text-[#FAFAFA]/55">
                        ({tx.member.cardUid})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {formatDate(tx.issuedAt)}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {formatDate(tx.dueAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={getTxStatus(tx)} />
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#09090B]/70 dark:text-[#FAFAFA]/70">
                      {tx.handledByUser.name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
