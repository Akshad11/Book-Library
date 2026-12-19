"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

interface BookItem {
  id: string;
  title: string;
  author: string;
  isbn: string;
  rfidUid: string;
  barcode: string;
  status: "Available" | "Issued" | "Lost";
  shelfLocation: string;
  updatedAt: string;
}

interface BookFormState {
  title: string;
  author: string;
  isbn: string;
  rfidUid: string;
  barcode: string;
  status: "Available" | "Issued" | "Lost";
  shelfLocation: string;
}

const EMPTY_FORM: BookFormState = {
  title: "",
  author: "",
  isbn: "",
  rfidUid: "",
  barcode: "",
  status: "Available",
  shelfLocation: "",
};

export default function CatalogPage() {
  const { toast } = useToast();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BookFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadRole = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = (await res.json()) as { user: { role: string } };
        setIsAdmin(data.user.role === "admin");
      }
    } catch {
      // Ignore
    }
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/books?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load books");
      const data = (await res.json()) as { books: BookItem[] };
      setBooks(data.books);
    } catch {
      toast("Failed to load book catalog", "error");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, toast]);

  useEffect(() => {
    void loadRole();
  }, [loadRole]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadBooks();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadBooks]);

  function openCreate(): void {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(book: BookItem): void {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      rfidUid: book.rfidUid,
      barcode: book.barcode,
      status: book.status,
      shelfLocation: book.shelfLocation,
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/books/${editingId}` : "/api/books";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Failed to save book", "error");
        return;
      }

      toast(editingId ? "Book updated" : "Book added to catalog", "success");
      setModalOpen(false);
      void loadBooks();
    } catch {
      toast("Network error while saving book", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book: BookItem): Promise<void> {
    if (!confirm(`Delete "${book.title}" from the catalog?`)) return;
    try {
      const res = await fetch(`/api/books/${book.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Could not delete book", "error");
        return;
      }
      toast("Book deleted", "success");
      void loadBooks();
    } catch {
      toast("Network error while deleting book", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Book Catalog & Tag Mapping
          </h1>
          <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Search books by title, author, ISBN, RFID UID, or barcode.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-[#09090B] px-4 text-sm font-medium text-[#FFFFFF] hover:opacity-90 dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Book</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#09090B]/50 dark:text-[#FAFAFA]/50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, author, ISBN, RFID UID, or barcode..."
            className="h-10 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] pl-9 pr-3 text-sm focus:border-[#09090B] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:focus:border-[#FAFAFA]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#09090B]"
        >
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Issued">Issued</option>
          <option value="Lost">Lost</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            Loading books...
          </div>
        ) : books.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            No matching books found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#F4F4F5] text-xs uppercase tracking-wider text-[#09090B]/65 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]/65">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Title & Author</th>
                  <th className="px-4 py-2.5 font-medium">ISBN</th>
                  <th className="px-4 py-2.5 font-medium">RFID UID</th>
                  <th className="px-4 py-2.5 font-medium">Barcode</th>
                  <th className="px-4 py-2.5 font-medium">Shelf</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  {isAdmin && (
                    <th className="px-4 py-2.5 text-right font-medium">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {books.map((book) => (
                  <tr
                    key={book.id}
                    className="hover:bg-[#F4F4F5]/60 dark:hover:bg-[#18181B]/60"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{book.title}</p>
                      <p className="text-xs text-[#09090B]/65 dark:text-[#FAFAFA]/65">
                        {book.author}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.isbn}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.rfidUid}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.barcode}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {book.shelfLocation}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={book.status} />
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(book)}
                            className="rounded p-1.5 hover:bg-[#E4E4E7] dark:hover:bg-[#27272A]"
                            aria-label={`Edit ${book.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(book)}
                            className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                            aria-label={`Delete ${book.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {editingId ? "Edit Book" : "Add Book"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Author
                  </label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) =>
                      setForm({ ...form, author: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">ISBN</label>
                  <input
                    type="text"
                    required
                    value={form.isbn}
                    onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    RFID UID (Scan or Type)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.rfidUid}
                    onChange={(e) =>
                      setForm({ ...form, rfidUid: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Barcode (Scan or Type)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.barcode}
                    onChange={(e) =>
                      setForm({ ...form, barcode: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Shelf Location
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A1"
                    value={form.shelfLocation}
                    onChange={(e) =>
                      setForm({ ...form, shelfLocation: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as BookFormState["status"],
                      })
                    }
                    className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                  >
                    <option value="Available">Available</option>
                    <option value="Issued">Issued</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 rounded-md border border-[#E4E4E7] px-4 text-sm font-medium dark:border-[#27272A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-md bg-[#09090B] px-4 text-sm font-medium text-[#FFFFFF] disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
                >
                  {saving ? "Saving..." : "Save Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
