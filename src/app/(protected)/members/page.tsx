"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface MemberItem {
  id: string;
  name: string;
  cardUid: string;
  phone: string;
  email: string;
  active: boolean;
  createdAt: string;
  _count?: {
    transactions: number;
  };
}

interface MemberFormState {
  name: string;
  cardUid: string;
  phone: string;
  email: string;
  active: boolean;
}

const EMPTY_FORM: MemberFormState = {
  name: "",
  cardUid: "",
  phone: "",
  email: "",
  active: true,
};

export default function MembersPage() {
  const { toast } = useToast();
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MemberFormState>(EMPTY_FORM);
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

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (activeFilter) params.set("active", activeFilter);

      const res = await fetch(`/api/members?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load members");
      const data = (await res.json()) as { members: MemberItem[] };
      setMembers(data.members);
    } catch {
      toast("Failed to load members", "error");
    } finally {
      setLoading(false);
    }
  }, [activeFilter, query, toast]);

  useEffect(() => {
    void loadRole();
  }, [loadRole]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMembers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadMembers]);

  function openCreate(): void {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(member: MemberItem): void {
    setEditingId(member.id);
    setForm({
      name: member.name,
      cardUid: member.cardUid,
      phone: member.phone,
      email: member.email,
      active: member.active,
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/members/${editingId}` : "/api/members";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Failed to save member", "error");
        return;
      }

      toast(editingId ? "Member updated" : "Member added", "success");
      setModalOpen(false);
      void loadMembers();
    } catch {
      toast("Network error while saving member", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(member: MemberItem): Promise<void> {
    if (!confirm(`Delete member "${member.name}"?`)) return;
    try {
      const res = await fetch(`/api/members/${member.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Could not delete member", "error");
        return;
      }
      toast("Member deleted", "success");
      void loadMembers();
    } catch {
      toast("Network error while deleting member", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Members & Patrons
          </h1>
          <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Manage patron accounts and RFID/QR library cards.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-[#09090B] px-4 text-sm font-medium text-[#FFFFFF] hover:opacity-90 dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Member</span>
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
            placeholder="Search name, email, phone, or card UID..."
            className="h-10 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] pl-9 pr-3 text-sm focus:border-[#09090B] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:focus:border-[#FAFAFA]"
          />
        </div>

        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          className="h-10 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#09090B]"
        >
          <option value="">All Members</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            Loading members...
          </div>
        ) : members.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            No matching members found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#F4F4F5] text-xs uppercase tracking-wider text-[#09090B]/65 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]/65">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Card UID</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Phone</th>
                  <th className="px-4 py-2.5 font-medium">Open Loans</th>
                  <th className="px-4 py-2.5 font-medium">State</th>
                  {isAdmin && (
                    <th className="px-4 py-2.5 text-right font-medium">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {members.map((member) => (
                  <tr
                    key={member.id}
                    className="hover:bg-[#F4F4F5]/60 dark:hover:bg-[#18181B]/60"
                  >
                    <td className="px-4 py-2.5 font-medium">{member.name}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {member.cardUid}
                    </td>
                    <td className="px-4 py-2.5 text-xs">{member.email}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {member.phone}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {member._count?.transactions ?? 0}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
                          member.active
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                        }`}
                      >
                        {member.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(member)}
                            className="rounded p-1.5 hover:bg-[#E4E4E7] dark:hover:bg-[#27272A]"
                            aria-label={`Edit ${member.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(member)}
                            className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                            aria-label={`Delete ${member.name}`}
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

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {editingId ? "Edit Member" : "Add Member"}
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
                <label className="mb-1 block text-xs font-medium">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Card UID (RFID / QR)
                </label>
                <input
                  type="text"
                  required
                  value={form.cardUid}
                  onChange={(e) =>
                    setForm({ ...form, cardUid: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Phone</label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm({ ...form, active: e.target.checked })
                  }
                  className="h-4 w-4"
                />
                <span>Active membership (allowed to borrow books)</span>
              </label>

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
                  {saving ? "Saving..." : "Save Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
