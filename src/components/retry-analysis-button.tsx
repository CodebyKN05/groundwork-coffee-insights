"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, RotateCw } from "lucide-react";

export function RetryAnalysisButton({ batchId }: { batchId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/batches/${batchId}/analyze`, { method: "POST" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "The analysis could not be retried.");
        router.refresh();
        return;
      }
      router.refresh();
    } catch {
      setError("We couldn’t reach the analysis service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="retry-control">
      <button className="button button-dark button-small" disabled={busy} onClick={retry} type="button">
        {busy ? <><LoaderCircle className="spin" size={15} /> Retrying…</> : <><RotateCw size={15} /> Try again</>}
      </button>
      {error && <span className="retry-error" role="alert">{error}</span>}
    </div>
  );
}
