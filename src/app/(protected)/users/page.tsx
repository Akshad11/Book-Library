"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  createdAt: string;
}

export default function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (!res.ok) throw new Error("Failed to load users");
      const data = (await res.json()) as { users: UserItem[] };
      setUsers(data.users);
    } catch {
      toast("Failed to load users", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleCreate(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Failed to create user", "error");
        return;
      }
      toast("User created", "success");
      setModalOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setRole("staff");
      void loadUsers();
    } catch {
      toast("Network error while creating user", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(user: UserItem): Promise<void> {
    if (!confirm(`Delete user "${user.name}" (${user.email})?`)) return;
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Could not delete user", "error");
        return;
      }
      toast("User deleted", "success");
      void loadUsers();
    } catch {
      toast("Network error while deleting user", "error");
    }
  }

  if (forbidden) {
    return (
      <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-6 text-sm dark:border-[#27272A] dark:bg-[#18181B]">
        Access denied. Administrator privileges are required to manage staff
        accounts.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Staff & User Accounts
          </h1>
          <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Manage administrator and circulation desk staff logins.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-[#09090B] px-4 text-sm font-medium text-[#FFFFFF] hover:opacity-90 dark:bg-[#FAFAFA] dark:text-[#09090B]"
        >
          <Plus className="h-4 w-4" />
          <span>Add User</span>
        </button>
      </div>

      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#09090B]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            Loading users...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#F4F4F5] text-xs uppercase tracking-wider text-[#09090B]/65 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]/65">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Created</th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-medium">{u.name}</td>
                    <td className="px-4 py-2.5 text-xs">{u.email}</td>
                    <td className="px-4 py-2.5 font-mono text-xs uppercase">
                      {u.role}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(u)}
                        className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                        aria-label={`Delete ${u.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Create User</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Role</label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as "admin" | "staff")
                  }
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm dark:border-[#27272A] dark:bg-[#18181B]"
                >
                  <option value="staff">Staff (Circulation & Audit)</option>
                  <option value="admin">Admin (Full Access)</option>
                </select>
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
                  {saving ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
