"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { ScannerInput } from "@/components/ScannerInput";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

interface MemberLoan {
  id: string;
  bookId: string;
  issuedAt: string;
  dueAt: string;
  isOverdue: boolean;
  book: {
    id: string;
    title: string;
    rfidUid: string;
    barcode: string;
    shelfLocation: string;
  };
}

interface ScannedMember {
  id: string;
  name: string;
  cardUid: string;
  email: string;
  phone: string;
  active: boolean;
  activeLoans: MemberLoan[];
  overdueCount: number;
}

interface ScannedBook {
  id: string;
  title: string;
  author: string;
  isbn: string;
  rfidUid: string;
  barcode: string;
  status: "Available" | "Issued" | "Lost";
  shelfLocation: string;
  activeTransaction: {
    id: string;
    issuedAt: string;
    dueAt: string;
    isOverdue: boolean;
    member: {
      id: string;
      name: string;
      cardUid: string;
    };
  } | null;
}

type LookupResponse =
  | { kind: "member"; member: ScannedMember }
  | { kind: "book"; book: ScannedBook };

const LOAN_DAYS_STORAGE_KEY = "rfid-lib-loan-days";

export default function CirculationPage() {
  const { toast } = useToast();
  const [member, setMember] = useState<ScannedMember | null>(null);
  const [bookQueue, setBookQueue] = useState<ScannedBook[]>([]);
  const [loanDays, setLoanDays] = useState<number>(14);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(LOAN_DAYS_STORAGE_KEY);
    if (saved) {
      const parsed = Number(saved);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 90) {
        setLoanDays(parsed);
      }
    }
  }, []);

  const handleScan = useCallback(
    async (code: string) => {
      try {
        const res = await fetch(
          `/api/circulation/lookup?code=${encodeURIComponent(code)}&type=auto`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as LookupResponse & { error?: string };

        if (!res.ok) {
          toast(data.error ?? `No match found for "${code}"`, "error");
          return;
        }

        if (data.kind === "member") {
          setMember(data.member);
          if (!data.member.active) {
            toast(`Member "${data.member.name}" is inactive`, "error");
          } else if (data.member.overdueCount > 0) {
            toast(
              `Member "${data.member.name}" has ${data.member.overdueCount} overdue item(s)`,
              "error"
            );
          } else {
            toast(`Selected member: ${data.member.name}`, "success");
          }
          return;
        }

        if (data.kind === "book") {
          setBookQueue((prev) => {
            if (prev.some((b) => b.id === data.book.id)) {
              toast(`"${data.book.title}" is already in the scan queue`, "info");
              return prev;
            }
            return [data.book, ...prev];
          });
          toast(`Scanned book: ${data.book.title}`, "success");
        }
      } catch {
        toast("Network error during lookup", "error");
      }
    },
    [toast]
  );

  const issuableBooks = bookQueue.filter((b) => b.status === "Available");
  const returnableBooks = bookQueue.filter((b) => b.status === "Issued");

  const calculatedDueDate = new Date(
    Date.now() + loanDays * 24 * 60 * 60 * 1000
  ).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  async function handleIssue(): Promise<void> {
    if (!member) {
      toast("Scan a member card first before issuing books", "error");
      return;
    }
    if (!member.active) {
      toast("Cannot issue books to an inactive member", "error");
      return;
    }
    if (issuableBooks.length === 0) {
      toast("No 'Available' books in the queue to issue", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/circulation/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: member.id,
          bookIds: issuableBooks.map((b) => b.id),
          loanDays,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        issuedCount?: number;
      };
      if (!res.ok) {
        toast(data.error ?? "Failed to issue books", "error");
        return;
      }

      toast(
        `Issued ${data.issuedCount ?? issuableBooks.length} book(s) to ${member.name}`,
        "success"
      );

      // Remove issued books from queue and refresh member loans
      const issuedIds = new Set(issuableBooks.map((b) => b.id));
      setBookQueue((prev) => prev.filter((b) => !issuedIds.has(b.id)));
      await handleScan(member.cardUid);
    } catch {
      toast("Network error while issuing books", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturn(): Promise<void> {
    if (returnableBooks.length === 0) {
      toast("No 'Issued' books in the queue to return", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/circulation/return", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookIds: returnableBooks.map((b) => b.id),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        returnedCount?: number;
        overdueCount?: number;
      };
      if (!res.ok) {
        toast(data.error ?? "Failed to return books", "error");
        return;
      }

      const overdueNote =
        data.overdueCount && data.overdueCount > 0
          ? ` (${data.overdueCount} overdue)`
          : "";
      toast(
        `Returned ${data.returnedCount ?? returnableBooks.length} book(s)${overdueNote}`,
        "success"
      );

      const returnedIds = new Set(returnableBooks.map((b) => b.id));
      setBookQueue((prev) => prev.filter((b) => !returnedIds.has(b.id)));
      if (member) {
        await handleScan(member.cardUid);
      }
    } catch {
      toast("Network error while returning books", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Circulation Desk
        </h1>
        <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
          Scan a member card and one or more books using USB RFID (HID), camera
          barcode/QR, or Web NFC.
        </p>
      </div>

      {/* Unified Scan Input */}
      <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
        <ScannerInput
          label="Scan Member Card or Book Tag"
          placeholder="Scan RFID UID (e.g. RFID-1003), Barcode, or Member Card (e.g. MEM-001)..."
          autoFocus
          keepFocus
          disabled={submitting}
          onScan={handleScan}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Member Panel */}
        <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#09090B]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <UserCheck className="h-4 w-4" />
              <span>1. Patron / Member</span>
            </div>
            {member && (
              <button
                type="button"
                onClick={() => setMember(null)}
                className="rounded p-1 text-[#09090B]/60 hover:bg-[#F4F4F5] dark:text-[#FAFAFA]/60 dark:hover:bg-[#18181B]"
                aria-label="Clear member"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {!member ? (
            <div className="rounded border border-dashed border-[#E4E4E7] p-6 text-center text-xs text-[#09090B]/60 dark:border-[#27272A] dark:text-[#FAFAFA]/60">
              Scan a member card (e.g. <span className="font-mono">MEM-001</span>)
              to issue books. Returns can be scanned without a member card.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-3 dark:border-[#27272A] dark:bg-[#18181B]">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{member.name}</p>
                  <span
                    className={`rounded border px-2 py-0.5 text-xs font-medium ${
                      member.active
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                    }`}
                  >
                    {member.active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-[#09090B]/70 dark:text-[#FAFAFA]/70">
                  Card: {member.cardUid}
                </p>
                <p className="text-xs text-[#09090B]/70 dark:text-[#FAFAFA]/70">
                  {member.email} · {member.phone}
                </p>
              </div>

              {member.overdueCount > 0 && (
                <div className="flex items-center gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    {member.overdueCount} overdue book(s) currently checked out.
                  </span>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-[#09090B]/65 dark:text-[#FAFAFA]/65">
                  Active Loans ({member.activeLoans.length})
                </p>
                {member.activeLoans.length === 0 ? (
                  <p className="text-xs text-[#09090B]/55 dark:text-[#FAFAFA]/55">
                    No books currently checked out.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {member.activeLoans.map((loan) => (
                      <li
                        key={loan.id}
                        className="flex items-center justify-between gap-2 rounded border border-[#E4E4E7] px-2.5 py-1.5 text-xs dark:border-[#27272A]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {loan.book.title}
                          </p>
                          <p className="font-mono text-[11px] text-[#09090B]/60 dark:text-[#FAFAFA]/60">
                            {loan.book.rfidUid} · Due{" "}
                            {new Date(loan.dueAt).toLocaleDateString()}
                          </p>
                        </div>
                        {loan.isOverdue && <StatusBadge status="Overdue" />}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Scanned Books Queue & Actions */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] px-4 py-3 dark:border-[#27272A]">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <BookOpen className="h-4 w-4" />
                <span>2. Scanned Books Queue ({bookQueue.length})</span>
              </div>
              {bookQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBookQueue([])}
                  className="text-xs text-[#09090B]/65 hover:underline dark:text-[#FAFAFA]/65"
                >
                  Clear all
                </button>
              )}
            </div>

            {bookQueue.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
                Scan one or more books (e.g.{" "}
                <span className="font-mono">RFID-1003</span> or{" "}
                <span className="font-mono">RFID-1001</span>) to stage them for
                Issue or Return.
              </div>
            ) : (
              <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {bookQueue.map((book) => (
                  <div
                    key={book.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium">
                          {book.title}
                        </p>
                        <StatusBadge
                          status={
                            book.activeTransaction?.isOverdue
                              ? "Overdue"
                              : book.status
                          }
                        />
                      </div>
                      <p className="mt-0.5 text-xs text-[#09090B]/65 dark:text-[#FAFAFA]/65">
                        {book.author} · Shelf {book.shelfLocation} ·{" "}
                        <span className="font-mono">{book.rfidUid}</span> /{" "}
                        <span className="font-mono">{book.barcode}</span>
                      </p>
                      {book.activeTransaction && (
                        <p className="mt-0.5 text-xs text-[#09090B]/70 dark:text-[#FAFAFA]/70">
                          Issued to {book.activeTransaction.member.name} (
                          {book.activeTransaction.member.cardUid}) · Due{" "}
                          {new Date(
                            book.activeTransaction.dueAt
                          ).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBookQueue((prev) =>
                          prev.filter((item) => item.id !== book.id)
                        )
                      }
                      className="rounded p-1.5 text-[#09090B]/60 hover:bg-[#F4F4F5] dark:text-[#FAFAFA]/60 dark:hover:bg-[#18181B]"
                      aria-label={`Remove ${book.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="flex flex-col gap-3 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="flex items-center gap-3">
              <label
                htmlFor="loanDays"
                className="text-xs font-medium uppercase tracking-wider text-[#09090B]/70 dark:text-[#FAFAFA]/70"
              >
                Loan Days
              </label>
              <input
                id="loanDays"
                type="number"
                min={1}
                max={90}
                value={loanDays}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(90, Number(e.target.value) || 14));
                  setLoanDays(val);
                }}
                className="h-9 w-20 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 font-mono text-sm dark:border-[#27272A] dark:bg-[#09090B]"
              />
              <span className="text-xs text-[#09090B]/65 dark:text-[#FAFAFA]/65">
                Due: {calculatedDueDate}
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled={submitting || !member || issuableBooks.length === 0}
                onClick={() => void handleIssue()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#09090B] px-5 text-sm font-medium text-[#FFFFFF] hover:opacity-90 disabled:opacity-40 dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                <ArrowUpRight className="h-4 w-4" />
                <span>Issue ({issuableBooks.length})</span>
              </button>

              <button
                type="button"
                disabled={submitting || returnableBooks.length === 0}
                onClick={() => void handleReturn()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-5 text-sm font-medium hover:bg-[#E4E4E7]/60 disabled:opacity-40 dark:border-[#27272A] dark:bg-[#09090B] dark:hover:bg-[#27272A]"
              >
                <ArrowDownLeft className="h-4 w-4" />
                <span>Return ({returnableBooks.length})</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
