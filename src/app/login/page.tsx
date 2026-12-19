"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error ?? "Login failed", "error");
        return;
      }

      toast("Signed in successfully", "success");
      router.push("/");
      router.refresh();
    } catch {
      toast("Network error while signing in", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-4 text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <div className="absolute right-4 top-4">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-3 py-1.5 text-xs font-medium dark:border-[#27272A] dark:bg-[#18181B]"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span>Dark</span>
            </>
          )}
        </button>
      </div>

      <div className="w-full max-w-sm rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="mb-6">
          <h1 className="text-lg font-semibold tracking-tight">
            RFID Book Library
          </h1>
          <p className="mt-1 text-xs text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Sign in with your staff or administrator credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#09090B]/70 dark:text-[#FAFAFA]/70"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@library.local"
              className="h-10 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm focus:border-[#09090B] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:focus:border-[#FAFAFA]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#09090B]/70 dark:text-[#FAFAFA]/70"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-sm focus:border-[#09090B] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:focus:border-[#FAFAFA]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-md bg-[#09090B] text-sm font-medium text-[#FFFFFF] hover:opacity-90 disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 border-t border-[#E4E4E7] pt-4 text-xs text-[#09090B]/65 dark:border-[#27272A] dark:text-[#FAFAFA]/65">
          <p className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
            Demo Accounts
          </p>
          <p className="mt-1 font-mono">Admin: admin@library.local / Admin123!</p>
          <p className="font-mono">Staff: staff@library.local / Staff123!</p>
        </div>
      </div>
    </div>
  );
}
