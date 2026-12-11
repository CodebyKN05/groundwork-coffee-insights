import Link from "next/link";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import { BatchList } from "@/components/batch-list";
import { listBatches } from "@/lib/database";

export const metadata: Metadata = { title: "All batches" };

export default async function BatchesPage() {
  const batches = await listBatches();

  return (
    <div className="page-stack">
      <Link className="back-link" href="/dashboard"><ArrowLeft size={15} /> Back to overview</Link>
      <section className="welcome-row">
        <div>
          <span className="eyebrow">YOUR FEEDBACK LIBRARY</span>
          <h1>All review batches</h1>
          <p>Every batch your team has submitted, ready to revisit.</p>
        </div>
        <Link className="button button-dark" href="/batches/new"><Plus size={17} /> New analysis</Link>
      </section>
      {batches.length ? (
        <BatchList batches={batches} />
      ) : (
        <section className="empty-library">
          <div>
            <h3>No batches yet.</h3>
            <p>Create your first batch to start finding customer insights.</p>
          </div>
          <Link className="button button-outline" href="/batches/new">Create a batch <ArrowRight size={15} /></Link>
        </section>
      )}
    </div>
  );
}
