import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewBatchForm } from "@/components/new-batch-form";

export const metadata: Metadata = { title: "New analysis" };

export default function NewBatchPage() {
  return (
    <div className="page-stack page-stack-narrow">
      <Link className="back-link" href="/dashboard"><ArrowLeft size={15} /> Back to overview</Link>
      <div className="page-title-block">
        <span className="eyebrow">A FRESH LOOK AT CUSTOMER FEEDBACK</span>
        <h1>Start a new analysis</h1>
        <p>Bring 10–30 reviews together. We’ll find the themes, sentiment, and opportunities worth a closer look.</p>
      </div>
      <NewBatchForm />
    </div>
  );
}
