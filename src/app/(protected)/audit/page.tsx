"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { ScannerInput } from "@/components/ScannerInput";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

interface AuditBook {
  id: string;
  title: string;
  author: string;
  isbn: string;
  rfidUid: string;
  barcode: string;
  status: "Available" | "Issued" | "Lost";
  shelfLocation: string;
}

type AuditTab = "verified" | "misplaced" | "missing";

export default function AuditPage() {
  const { toast } = useToast();
  const [books, setBooks] = useState<AuditBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [targetShelf, setTargetShelf] = useState<string>("ALL");
  const [scannedIds, setScannedIds] = useState<string[]>([]);
  const [unknownScans, setUnknownScans] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<AuditTab>("missing");

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/books", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load catalog");
      const data = (await res.json()) as { books: AuditBook[] };
      setBooks(data.books);
    } catch {
      toast("Failed to load catalog for audit", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  const shelves = useMemo(() => {
    const unique = Array.from(new Set(books.map((b) => b.shelfLocation)));
    return unique.sort();
  }, [books]);

  const handleScan = useCallback(
    (code: string) => {
      const normalized = code.trim().toLowerCase();
      const match = books.find(
        (b) =>
          b.rfidUid.toLowerCase() === normalized ||
          b.barcode.toLowerCase() === normalized ||
          b.isbn.toLowerCase() === normalized
      );

      if (!match) {
        setUnknownScans((prev) =>
          prev.includes(code) ? prev : [code, ...prev]
        );
        toast(`Unrecognized tag/code: "${code}"`, "error");
        return;
      }

      setScannedIds((prev) => {
        if (prev.includes(match.id)) {
          toast(`Already scanned: ${match.title}`, "info");
          return prev;
        }
        return [match.id, ...prev];
      });

      const wrongShelf =
        targetShelf !== "ALL" && match.shelfLocation !== targetShelf;
      if (wrongShelf || match.status !== "Available") {
        toast(
          `Misplaced/Status mismatch: ${match.title} (Shelf ${match.shelfLocation}, ${match.status})`,
          "error"
        );
      } else {
        toast(`Verified: ${match.title}`, "success");
      }
    },
    [books, targetShelf, toast]
  );

  const scannedSet = useMemo(() => new Set(scannedIds), [scannedIds]);

  const { verified, misplaced, missing } = useMemo(() => {
    const verifiedList: AuditBook[] = [];
    const misplacedList: AuditBook[] = [];
    const missingList: AuditBook[] = [];

    for (const book of books) {
      const isScanned = scannedSet.has(book.id);
      const onTargetShelf =
        targetShelf === "ALL" || book.shelfLocation === targetShelf;

      if (isScanned) {
        if (onTargetShelf && book.status === "Available") {
          verifiedList.push(book);
        } else {
          misplacedList.push(book);
        }
      } else if (onTargetShelf && book.status === "Available") {
        missingList.push(book);
      }
    }

    return {
      verified: verifiedList,
      misplaced: misplacedList,
      missing: missingList,
    };
  }, [books, scannedSet, targetShelf]);

  function resetAudit(): void {
    setScannedIds([]);
    setUnknownScans([]);
    toast("Audit session reset", "info");
  }

  function exportCsv(): void {
    const rows = [
      ["AuditResult", "Title", "Author", "RFID_UID", "Barcode", "Shelf", "CatalogStatus"],
      ...verified.map((b) => [
        "Verified",
        b.title,
        b.author,
        b.rfidUid,
        b.barcode,
        b.shelfLocation,
        b.status,
      ]),
      ...misplaced.map((b) => [
        "Misplaced",
        b.title,
        b.author,
        b.rfidUid,
        b.barcode,
        b.shelfLocation,
        b.status,
      ]),
      ...missing.map((b) => [
        "Missing",
        b.title,
        b.author,
        b.rfidUid,
        b.barcode,
        b.shelfLocation,
        b.status,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shelf-audit-${targetShelf}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const displayedList =
    activeTab === "verified"
      ? verified
      : activeTab === "misplaced"
        ? misplaced
        : missing;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Inventory / Shelf Audit
          </h1>
          <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Continuously scan shelf tags to verify physical inventory and detect
            missing or misplaced books.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetAudit}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm font-medium hover:bg-[#F4F4F5] dark:border-[#27272A] dark:bg-[#09090B] dark:hover:bg-[#18181B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={books.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#09090B] px-3.5 text-sm font-medium text-[#FFFFFF] hover:opacity-90 disabled:opacity-40 dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Controls & Scanner */}
      <div className="space-y-4 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <label
              htmlFor="shelf-select"
              className="text-xs font-medium uppercase tracking-wider text-[#09090B]/70 dark:text-[#FAFAFA]/70"
            >
              Target Shelf
            </label>
            <select
              id="shelf-select"
              value={targetShelf}
              onChange={(e) => setTargetShelf(e.target.value)}
              className="h-9 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 text-sm dark:border-[#27272A] dark:bg-[#09090B]"
            >
              <option value="ALL">All Shelves</option>
              {shelves.map((s) => (
                <option key={s} value={s}>
                  Shelf {s}
                </option>
              ))}
            </select>
          </div>
          <p className="font-mono text-xs text-[#09090B]/70 dark:text-[#FAFAFA]/70">
            Scanned this session: {scannedIds.length}
            {unknownScans.length > 0 ? ` · Unknown: ${unknownScans.length}` : ""}
          </p>
        </div>

        <ScannerInput
          label="Continuous Rapid Scan"
          placeholder="Scan book RFID UID or barcode continuously..."
          autoFocus
          keepFocus
          disabled={loading}
          onScan={handleScan}
        />
      </div>

      {/* Summary Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("verified")}
          className={`rounded-md border p-3 text-left transition-colors ${
            activeTab === "verified"
              ? "border-[#09090B] bg-[#F4F4F5] dark:border-[#FAFAFA] dark:bg-[#18181B]"
              : "border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]"
          }`}
        >
          <div className="text-xs font-medium text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Verified
          </div>
          <div className="mt-1 font-mono text-xl font-semibold">
            {verified.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("misplaced")}
          className={`rounded-md border p-3 text-left transition-colors ${
            activeTab === "misplaced"
              ? "border-[#09090B] bg-[#F4F4F5] dark:border-[#FAFAFA] dark:bg-[#18181B]"
              : "border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]"
          }`}
        >
          <div className="text-xs font-medium text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Misplaced / Mismatch
          </div>
          <div className="mt-1 font-mono text-xl font-semibold">
            {misplaced.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("missing")}
          className={`rounded-md border p-3 text-left transition-colors ${
            activeTab === "missing"
              ? "border-[#09090B] bg-[#F4F4F5] dark:border-[#FAFAFA] dark:bg-[#18181B]"
              : "border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]"
          }`}
        >
          <div className="text-xs font-medium text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Missing / Unscanned
          </div>
          <div className="mt-1 font-mono text-xl font-semibold">
            {missing.length}
          </div>
        </button>
      </div>

      {/* Audit Results Table */}
      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            Loading catalog...
          </div>
        ) : displayedList.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            No items in the {activeTab} list.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#F4F4F5] text-xs uppercase tracking-wider text-[#09090B]/65 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]/65">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Audit State</th>
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-4 py-2.5 font-medium">Shelf</th>
                  <th className="px-4 py-2.5 font-medium">RFID UID</th>
                  <th className="px-4 py-2.5 font-medium">Barcode</th>
                  <th className="px-4 py-2.5 font-medium">Catalog Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {displayedList.map((book) => (
                  <tr key={book.id}>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        status={
                          activeTab === "verified"
                            ? "Verified"
                            : activeTab === "misplaced"
                              ? "Misplaced"
                              : "Missing"
                        }
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{book.title}</p>
                      <p className="text-xs text-[#09090B]/60 dark:text-[#FAFAFA]/60">
                        {book.author}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.shelfLocation}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.rfidUid}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.barcode}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={book.status} />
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
