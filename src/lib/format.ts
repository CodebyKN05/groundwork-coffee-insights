import type { BatchRecord, Sentiment } from "@/lib/domain";

export const sentimentLabels: Record<Sentiment, string> = {
  positive: "Positive",
  negative: "Negative",
  mixed: "Mixed",
  neutral: "Neutral",
};

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function reviewCountForBatch(batch: BatchRecord): number {
  return batch.reviews.length;
}
