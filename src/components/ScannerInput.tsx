"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Camera, Nfc, ScanBarcode, X } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface NDEFReadingEventLike {
  serialNumber?: string;
  message?: {
    records: Array<{
      recordType: string;
      data?: ArrayBuffer;
    }>;
  };
}

interface NDEFReaderLike {
  scan: (options?: { signal?: AbortSignal }) => Promise<void>;
  onreading: ((event: NDEFReadingEventLike) => void) | null;
  onreadingerror: (() => void) | null;
}

declare global {
  interface Window {
    NDEFReader?: new () => NDEFReaderLike;
  }
}

interface ScannerInputProps {
  label?: string;
  placeholder?: string;
  autoFocus?: boolean;
  keepFocus?: boolean;
  disabled?: boolean;
  onScan: (code: string) => void | Promise<void>;
}

export function ScannerInput({
  label,
  placeholder = "Scan RFID tag, barcode, or type ID and press Enter...",
  autoFocus = true,
  keepFocus = false,
  disabled = false,
  onScan,
}: ScannerInputProps) {
  const { toast } = useToast();
  const [value, setValue] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const [nfcScanning, setNfcScanning] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scannerInstanceRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(
    null
  );
  const nfcAbortRef = useRef<AbortController | null>(null);
  const lastScannedRef = useRef<{ code: string; time: number }>({
    code: "",
    time: 0,
  });
  const reactId = useId().replace(/:/g, "");
  const readerElementId = `qr-reader-${reactId}`;

  useEffect(() => {
    setNfcSupported(typeof window !== "undefined" && "NDEFReader" in window);
  }, []);

  useEffect(() => {
    if (autoFocus && !disabled && !cameraOpen) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled, cameraOpen]);

  const emitScan = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      const now = Date.now();
      if (
        lastScannedRef.current.code === code &&
        now - lastScannedRef.current.time < 1200
      ) {
        return;
      }
      lastScannedRef.current = { code, time: now };

      await onScan(code);
      setValue("");
      if (keepFocus) {
        setTimeout(() => inputRef.current?.focus(), 20);
      }
    },
    [keepFocus, onScan]
  );

  const stopCamera = useCallback(async () => {
    if (scannerInstanceRef.current) {
      try {
        await scannerInstanceRef.current.stop();
        scannerInstanceRef.current.clear();
      } catch {
        // Ignore stop errors if already stopped
      }
      scannerInstanceRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    if (!cameraOpen) return;

    let cancelled = false;

    async function startCamera(): Promise<void> {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(readerElementId);
        scannerInstanceRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 160 } },
          (decodedText) => {
            void emitScan(decodedText);
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Unable to start camera. Ensure HTTPS and camera permissions are enabled.";
        toast(msg, "error");
        setCameraOpen(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      if (scannerInstanceRef.current) {
        const inst = scannerInstanceRef.current;
        scannerInstanceRef.current = null;
        void inst.stop().then(() => inst.clear()).catch(() => undefined);
      }
    };
  }, [cameraOpen, emitScan, readerElementId, toast]);

  async function toggleNfc(): Promise<void> {
    if (nfcScanning) {
      nfcAbortRef.current?.abort();
      nfcAbortRef.current = null;
      setNfcScanning(false);
      return;
    }

    if (!window.NDEFReader) {
      toast("Web NFC is not supported on this browser.", "error");
      return;
    }

    try {
      const abortController = new AbortController();
      nfcAbortRef.current = abortController;
      const ndef = new window.NDEFReader();
      await ndef.scan({ signal: abortController.signal });
      setNfcScanning(true);
      toast("NFC reader active. Tap an RFID/NFC tag to your phone.", "info");

      ndef.onreading = (event) => {
        let extracted = "";
        const firstRecord = event.message?.records?.[0];
        if (firstRecord?.recordType === "text" && firstRecord.data) {
          extracted = new TextDecoder().decode(firstRecord.data).trim();
        } else if (event.serialNumber) {
          extracted = event.serialNumber.trim();
        }

        if (extracted) {
          void emitScan(extracted);
        } else {
          toast("NFC tag read, but no text record or serial number found.", "error");
        }
      };

      ndef.onreadingerror = () => {
        toast("Failed to read NFC tag. Try holding it steady.", "error");
      };
    } catch (err) {
      setNfcScanning(false);
      const msg =
        err instanceof Error ? err.message : "Could not start Web NFC scan.";
      toast(msg, "error");
    }
  }

  useEffect(() => {
    return () => {
      nfcAbortRef.current?.abort();
    };
  }, []);

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-medium uppercase tracking-wider text-[#09090B]/70 dark:text-[#FAFAFA]/70">
          {label}
        </label>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void emitScan(value);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#09090B]/50 dark:text-[#FAFAFA]/50" />
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            autoComplete="off"
            spellCheck={false}
            className="h-11 w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] pl-9 pr-3 font-mono text-sm text-[#09090B] placeholder:font-sans placeholder:text-[#09090B]/45 focus:border-[#09090B] focus:outline-none disabled:opacity-50 dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA] dark:placeholder:text-[#FAFAFA]/45 dark:focus:border-[#FAFAFA]"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={disabled || !value.trim()}
            className="h-11 flex-1 rounded-md bg-[#09090B] px-4 text-sm font-medium text-[#FFFFFF] hover:opacity-90 disabled:opacity-40 sm:flex-none dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            Lookup
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => (cameraOpen ? void stopCamera() : setCameraOpen(true))}
            className={`flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors ${
              cameraOpen
                ? "border-[#09090B] bg-[#09090B] text-[#FFFFFF] dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]"
                : "border-[#E4E4E7] bg-[#F4F4F5] text-[#09090B] hover:bg-[#E4E4E7] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
            }`}
            title="Scan QR or Barcode with Camera"
          >
            <Camera className="h-4 w-4" />
            <span className="sm:hidden lg:inline">Camera</span>
          </button>

          {nfcSupported && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => void toggleNfc()}
              className={`flex h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors ${
                nfcScanning
                  ? "border-[#09090B] bg-[#09090B] text-[#FFFFFF] dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]"
                  : "border-[#E4E4E7] bg-[#F4F4F5] text-[#09090B] hover:bg-[#E4E4E7] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
              }`}
              title="Read 13.56 MHz NFC Tag"
            >
              <Nfc className="h-4 w-4" />
              <span>{nfcScanning ? "Listening" : "NFC"}</span>
            </button>
          )}
        </div>
      </form>

      {cameraOpen && (
        <div className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-3 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium">
              Camera Scanner (QR / Barcode)
            </span>
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="flex items-center gap-1 rounded border border-[#E4E4E7] bg-[#FFFFFF] px-2 py-1 text-xs dark:border-[#27272A] dark:bg-[#09090B]"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
          <div
            id={readerElementId}
            className="mx-auto max-w-sm overflow-hidden rounded border border-[#E4E4E7] bg-[#09090B] dark:border-[#27272A]"
          />
          <p className="mt-2 text-xs text-[#09090B]/60 dark:text-[#FAFAFA]/60">
            Point your device camera at a book barcode or member QR code.
          </p>
        </div>
      )}
    </div>
  );
}
