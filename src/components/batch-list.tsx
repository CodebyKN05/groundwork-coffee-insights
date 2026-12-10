import Link from "next/link";
import { ArrowRight, Coffee } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { BatchRecord } from "@/lib/domain";

function StatusBadge({ status }: { status: BatchRecord["status"] }) {
  const label =
    status === "complete" ? "Ready" : status === "failed" ? "Needs attention" : "In progress";
  return <span className={`status-badge status-${status}`}><span />{label}</span>;
}

export function BatchList({ batches }: { batches: BatchRecord[] }) {
  return (
    <section className="batch-table-wrap" aria-label="Review batches">
      <div className="batch-table batch-table-header">
        <span>Batch</span><span>Reviews</span><span>Created</span><span>Status</span><span />
      </div>
      {batches.map((batch) => (
        <Link className="batch-table batch-table-row" href={`/batches/${batch.id}`} key={batch.id}>
          <span className="batch-title-cell">
            <span className="batch-icon"><Coffee size={16} /></span>
            <span><strong>{batch.title}</strong><small>{batch.product || batch.source || "Coffee review batch"}</small></span>
          </span>
          <span className="table-count">{batch.reviews.length} reviews</span>
          <span className="table-date">{formatDate(batch.createdAt)}</span>
          <span><StatusBadge status={batch.status} /></span>
          <span className="table-arrow"><ArrowRight size={16} /></span>
        </Link>
      ))}
    </section>
  );
}
