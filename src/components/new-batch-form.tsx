"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { readSheet } from "read-excel-file/browser";
import {
  AlertCircle,
  ArrowRight,
  Check,
  FileSpreadsheet,
  Info,
  LoaderCircle,
  Sparkles,
  Upload,
} from "lucide-react";
import type { ReviewInput } from "@/lib/domain";

type ReviewRow = Record<string, string>;
type DraftReview = Omit<ReviewInput, "id">;
type InputMode = "paste" | "upload";

const reviewColumnNames = ["review", "review text", "review_text", "text", "comment", "content", "feedback"];
const productOptions = [
  "House Blend",
  "Medium Roast",
  "Dark Roast",
  "Light Roast",
  "Espresso Blend",
  "Decaf",
  "Mixed / Multiple Products",
  "Other",
] as const;
const sourceOptions = [
  "Amazon",
  "Instagram",
  "Flipkart",
  "Direct Website",
  "Mixed",
  "Other",
] as const;

function findColumn(headers: string[], aliases: string[]): string | undefined {
  return headers.find((header) =>
    aliases.includes(header.trim().toLowerCase().replace(/[\s-]+/g, "_")),
  );
}

function normalizeReview(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function parseCsv(file: File): Promise<string[][]> {
  return new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: "greedy",
      complete: (result) => {
        if (result.errors.length > 0) {
          reject(new Error("The CSV has malformed rows. Check the file and upload it again."));
          return;
        }
        resolve(result.data);
      },
      error: (error) => reject(error),
    });
  });
}

export function NewBatchForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<InputMode>("paste");
  const [title, setTitle] = useState("");
  const [product, setProduct] = useState("");
  const [source, setSource] = useState("");
  const [pastedReviews, setPastedReviews] = useState("");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [fileRows, setFileRows] = useState<ReviewRow[]>([]);
  const [reviewColumn, setReviewColumn] = useState("");
  const [ratingColumn, setRatingColumn] = useState("");
  const [platformColumn, setPlatformColumn] = useState("");
  const [dateColumn, setDateColumn] = useState("");
  const [excludeDuplicates, setExcludeDuplicates] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const draftReviews = useMemo<DraftReview[]>(() => {
    if (mode === "paste") {
      return pastedReviews
        .split(/\r?\n/)
        .map((text) => text.trim())
        .filter(Boolean)
        .map((text) => ({ text }));
    }
    if (!reviewColumn) return [];
    return fileRows
      .map((row) => ({
        text: row[reviewColumn]?.trim() ?? "",
        rating: ratingColumn ? row[ratingColumn]?.trim() : undefined,
        platform: platformColumn ? row[platformColumn]?.trim() : undefined,
        date: dateColumn ? row[dateColumn]?.trim() : undefined,
      }))
      .filter((review) => review.text.length > 0);
  }, [dateColumn, fileRows, mode, pastedReviews, platformColumn, ratingColumn, reviewColumn]);

  const duplicateCount = useMemo(() => {
    const seen = new Set<string>();
    let duplicates = 0;
    for (const review of draftReviews) {
      const normalized = normalizeReview(review.text);
      if (seen.has(normalized)) duplicates += 1;
      else seen.add(normalized);
    }
    return duplicates;
  }, [draftReviews]);

  const acceptedReviews = useMemo(() => {
    if (!excludeDuplicates) return draftReviews;
    const seen = new Set<string>();
    return draftReviews.filter((review) => {
      const normalized = normalizeReview(review.text);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
  }, [draftReviews, excludeDuplicates]);

  const count = acceptedReviews.length;
  const countIsValid = count >= 10 && count <= 30;
  const emptyReviewRows =
    mode === "upload" && reviewColumn
      ? fileRows.filter((row) => !row[reviewColumn]?.trim()).length
      : 0;
  const optionalColumns: Array<{
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
  }> = [
    { id: "rating-column", label: "Rating", value: ratingColumn, onChange: setRatingColumn },
    { id: "platform-column", label: "Platform", value: platformColumn, onChange: setPlatformColumn },
    { id: "date-column", label: "Review date", value: dateColumn, onChange: setDateColumn },
  ];

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setFileName("");
    setHeaders([]);
    setFileRows([]);
    setReviewColumn("");
    setRatingColumn("");
    setPlatformColumn("");
    setDateColumn("");
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      setError("Choose a CSV or Excel .xlsx file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("This file is larger than 2 MB. Try a smaller file.");
      return;
    }

    try {
      const matrix: unknown[][] = /\.csv$/i.test(file.name)
        ? await parseCsv(file)
        : await readSheet(file);
      const firstRow = matrix[0];
      if (!firstRow || firstRow.length === 0) {
        setError("This file is empty.");
        return;
      }

      const nextHeaders = firstRow.map((value, index) => {
        const label = String(value ?? "").trim();
        return label || `Column ${index + 1}`;
      });
      const nextRows = matrix.slice(1).map((cells) =>
        Object.fromEntries(
          nextHeaders.map((header, index) => [header, String(cells[index] ?? "").trim()]),
        ),
      );
      const detectedReviewColumn =
        findColumn(nextHeaders, reviewColumnNames) ?? nextHeaders[0] ?? "";
      setHeaders(nextHeaders);
      setFileRows(nextRows);
      setReviewColumn(detectedReviewColumn);
      setRatingColumn(findColumn(nextHeaders, ["rating", "stars", "score"]) ?? "");
      setPlatformColumn(findColumn(nextHeaders, ["platform", "source", "channel"]) ?? "");
      setDateColumn(findColumn(nextHeaders, ["date", "review_date", "created_at"]) ?? "");
      setFileName(file.name);
      setExcludeDuplicates(false);
    } catch {
      setError("We couldn’t read this file. Check that it is a valid CSV or .xlsx file.");
    }
  }

  async function submitBatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!countIsValid) {
      setError(`A batch needs 10–30 valid reviews. You currently have ${count}.`);
      return;
    }

    setBusy(true);
    try {
      const submission = {
        title: title.trim(),
        product: product.trim() || undefined,
        source: source.trim() || undefined,
        reviews: acceptedReviews.map((review) => ({ id: crypto.randomUUID(), ...review })),
      };
      const createResponse = await fetch("/api/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submission),
      });
      const created = (await createResponse.json()) as { id?: string; error?: string };
      if (!createResponse.ok || !created.id) {
        setError(created.error ?? "We couldn’t save this batch. Please check the details and try again.");
        return;
      }

      try {
        await fetch(`/api/batches/${created.id}/analyze`, { method: "POST" });
      } finally {
        router.push(`/batches/${created.id}`);
      }
    } catch {
      setError("We couldn’t save this batch. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="batch-form" onSubmit={submitBatch}>
      <section className="form-card">
        <div className="form-card-heading">
          <span className="step-number">01</span>
          <div><h2>Name this batch</h2><p>Give it a name your team will recognize later.</p></div>
        </div>
        <div className="form-fields-grid">
          <div className="form-field form-field-wide">
            <label className="field-label" htmlFor="batch-title">Batch name <span className="required-mark">*</span></label>
            <input className="text-input" id="batch-title" maxLength={100} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Monsoon Blend — November feedback" required value={title} />
          </div>
          <div className="form-field">
            <label className="field-label" htmlFor="product">Product or variant <span className="optional-mark">OPTIONAL</span></label>
            <select className="text-input select-input" id="product" onChange={(event) => setProduct(event.target.value)} value={product}>
              <option value="">Select product or variant</option>
              {productOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="field-label" htmlFor="source">Where these came from <span className="optional-mark">OPTIONAL</span></label>
            <select className="text-input select-input" id="source" onChange={(event) => setSource(event.target.value)} value={source}>
              <option value="">Select review source</option>
              {sourceOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="form-card">
        <div className="form-card-heading">
          <span className="step-number">02</span>
          <div><h2>Bring in the reviews</h2><p>Paste one review per line or upload a file with a review-text column.</p></div>
        </div>
        <div className="input-mode-tabs" aria-label="Review input method" role="group">
          <button aria-pressed={mode === "paste"} className={`input-mode-tab ${mode === "paste" ? "input-mode-active" : ""}`} onClick={() => setMode("paste")} type="button">Paste reviews</button>
          <button aria-pressed={mode === "upload"} className={`input-mode-tab ${mode === "upload" ? "input-mode-active" : ""}`} onClick={() => setMode("upload")} type="button">Upload CSV / Excel</button>
        </div>

        {mode === "paste" ? (
          <div className="form-field">
            <label className="field-label" htmlFor="reviews">Customer reviews</label>
            <textarea
              className="text-input review-textarea"
              id="reviews"
              onChange={(event) => { setPastedReviews(event.target.value); setExcludeDuplicates(false); }}
              placeholder={"The aroma is amazing, and it makes my whole kitchen smell lovely.\nGreat coffee, but the pouch is difficult to reseal.\nSmooth and mellow. I would love a decaf option too."}
              value={pastedReviews}
            />
            <div className="input-help"><Info size={14} /> One review per line. Blank lines are ignored.</div>
          </div>
        ) : (
          <div className="form-field">
            <input aria-label="Choose a CSV or Excel .xlsx file" accept=".csv,.xlsx" className="visually-hidden" onChange={(event) => { void handleFile(event.target.files?.[0]); event.currentTarget.value = ""; }} ref={fileInput} type="file" />
            <button className={`upload-zone ${fileName ? "upload-zone-ready" : ""}`} onClick={() => fileInput.current?.click()} type="button">
              <span className="upload-icon">{fileName ? <FileSpreadsheet size={22} /> : <Upload size={22} />}</span>
              <strong>{fileName || "Choose a CSV or Excel file"}</strong>
              <span>{fileRows.length ? `${fileRows.length} spreadsheet rows found` : "First row should contain column headings · up to 2 MB"}</span>
              <span className="upload-action">{fileName ? "Choose a different file" : "Browse files"}</span>
            </button>
            {headers.length > 0 && (
              <div className="column-mapping">
                <div className="mapping-heading"><Check size={15} /> Preview and confirm columns</div>
                <div className="form-fields-grid">
                  <div className="form-field form-field-wide">
                    <label className="field-label" htmlFor="review-column">Review text <span className="required-mark">*</span></label>
                    <select className="text-input select-input" id="review-column" onChange={(event) => setReviewColumn(event.target.value)} value={reviewColumn}>
                      {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                    </select>
                  </div>
                  {optionalColumns.map(({ id, label, value, onChange }) => (
                    <div className="form-field" key={String(id)}>
                      <label className="field-label" htmlFor={String(id)}>{String(label)} <span className="optional-mark">OPTIONAL</span></label>
                      <select className="text-input select-input" id={id} onChange={(event) => onChange(event.target.value)} value={value}>
                        <option value="">Not included</option>
                        {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                <div className="file-preview">
                  {fileRows.slice(0, 3).map((row, index) => <div className="file-preview-row" key={`${fileName}-${index}`}><span>{index + 1}</span><p>{row[reviewColumn] || <em>Empty review</em>}</p></div>)}
                  {fileRows.length > 3 && <span className="file-preview-more">And {fileRows.length - 3} more rows…</span>}
                </div>
                {emptyReviewRows > 0 && <p className="row-warning">{emptyReviewRows} {emptyReviewRows === 1 ? "row has" : "rows have"} no review text and won’t count toward the batch.</p>}
              </div>
            )}
          </div>
        )}

        {duplicateCount > 0 && (
          <div className="duplicate-notice">
            <AlertCircle size={16} />
            <span>{duplicateCount} likely duplicate {duplicateCount === 1 ? "review" : "reviews"} found. They’re included unless you choose otherwise.</span>
            <label><input checked={excludeDuplicates} onChange={(event) => setExcludeDuplicates(event.target.checked)} type="checkbox" /> Exclude duplicates</label>
          </div>
        )}

        <div className={`review-count ${countIsValid ? "review-count-valid" : ""}`}>
          <span className="review-count-icon">{countIsValid ? <Check size={16} /> : <FileSpreadsheet size={16} />}</span>
          <span><strong>{count} {count === 1 ? "review" : "reviews"}</strong><small>{countIsValid ? "You’re in the sweet spot." : "A batch needs 10–30 valid reviews."}</small></span>
          <span className="review-count-range">10 — 30</span>
        </div>
      </section>

      <div className="privacy-note"><Info size={16} /><p><strong>A note on customer privacy</strong>Only review text and selected details are sent to Gemini for analysis. Avoid including names, order numbers, or other personal information.</p></div>
      {error && <div className="form-error form-error-block" role="alert"><AlertCircle size={16} />{error}</div>}
      <div className="form-submit-row">
        <p><Sparkles size={15} /> Your team can revisit this report anytime.</p>
        <button className="button button-dark" disabled={busy || !countIsValid || !title.trim()} type="submit">
          {busy ? <><LoaderCircle className="spin" size={17} /> Saving & analyzing…</> : <>Analyze {count || ""} reviews <ArrowRight size={16} /></>}
        </button>
      </div>
    </form>
  );
}
