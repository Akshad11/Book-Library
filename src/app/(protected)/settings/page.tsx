"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";

const LOAN_DAYS_STORAGE_KEY = "rfid-lib-loan-days";

export default function SettingsPage() {
  const { toast } = useToast();
  const [defaultLoanDays, setDefaultLoanDays] = useState(14);
  const [isSecureContext, setIsSecureContext] = useState(true);
  const [nfcAvailable, setNfcAvailable] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(LOAN_DAYS_STORAGE_KEY);
    if (saved) {
      const parsed = Number(saved);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 90) {
        setDefaultLoanDays(parsed);
      }
    }
    setIsSecureContext(window.isSecureContext);
    setNfcAvailable("NDEFReader" in window);
  }, []);

  function handleSave(e: FormEvent): void {
    e.preventDefault();
    localStorage.setItem(LOAN_DAYS_STORAGE_KEY, String(defaultLoanDays));
    toast("Circulation settings saved", "success");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-[#09090B]/65 dark:text-[#FAFAFA]/65">
          Configure circulation defaults and inspect hardware/browser scanner
          capabilities.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="max-w-lg space-y-4 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
      >
        <div>
          <label
            htmlFor="default-loan-days"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#09090B]/70 dark:text-[#FAFAFA]/70"
          >
            Default Loan Period (Days)
          </label>
          <input
            id="default-loan-days"
            type="number"
            min={1}
            max={90}
            value={defaultLoanDays}
            onChange={(e) =>
              setDefaultLoanDays(
                Math.max(1, Math.min(90, Number(e.target.value) || 14))
              )
            }
            className="h-10 w-32 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 font-mono text-sm dark:border-[#27272A] dark:bg-[#09090B]"
          />
          <p className="mt-1.5 text-xs text-[#09090B]/65 dark:text-[#FAFAFA]/65">
            Applied automatically on the Circulation Desk when calculating due
            dates.
          </p>
        </div>

        <button
          type="submit"
          className="h-9 rounded-md bg-[#09090B] px-4 text-sm font-medium text-[#FFFFFF] hover:opacity-90 dark:bg-[#FAFAFA] dark:text-[#09090B]"
        >
          Save Settings
        </button>
      </form>

      <div className="max-w-lg rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
        <h2 className="mb-3 text-sm font-semibold">
          Scanner & Browser Diagnostics
        </h2>
        <dl className="space-y-2 text-xs">
          <div className="flex justify-between border-b border-[#E4E4E7] pb-2 dark:border-[#27272A]">
            <dt className="text-[#09090B]/70 dark:text-[#FAFAFA]/70">
              USB RFID (HID Keyboard Wedge)
            </dt>
            <dd className="font-mono font-medium">Ready (Enter-terminated)</dd>
          </div>
          <div className="flex justify-between border-b border-[#E4E4E7] pb-2 dark:border-[#27272A]">
            <dt className="text-[#09090B]/70 dark:text-[#FAFAFA]/70">
              HTTPS Secure Context (Camera & NFC)
            </dt>
            <dd className="font-mono font-medium">
              {isSecureContext ? "Yes (Enabled)" : "No (HTTPS required)"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#09090B]/70 dark:text-[#FAFAFA]/70">
              Web NFC API (13.56 MHz NDEF)
            </dt>
            <dd className="font-mono font-medium">
              {nfcAvailable ? "Supported" : "Not supported on this browser"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
