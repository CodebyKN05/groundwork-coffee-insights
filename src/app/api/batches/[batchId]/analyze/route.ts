import { NextResponse } from "next/server";
import { AnalysisError, analyzeReviews } from "@/lib/analyzer";
import { claimBatchAnalysis, getBatch, saveBatchReport, setBatchStatus } from "@/lib/database";

export const runtime = "nodejs";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ batchId: string }>;
};

export async function POST(_request: Request, { params }: RouteContext) {
  const { batchId } = await params;
  const batch = await getBatch(batchId);
  if (!batch) {
    return NextResponse.json({ error: "This review batch could not be found." }, { status: 404 });
  }
  if (batch.status === "complete") {
    return NextResponse.json(
      { error: "This batch already has a completed report." },
      { status: 409 },
    );
  }

  if (!(await claimBatchAnalysis(batch.id))) {
    return NextResponse.json(
      { error: "This batch is already being analyzed. Refresh the report in a moment." },
      { status: 409 },
    );
  }

  try {
    const report = await analyzeReviews(batch.reviews);
    await saveBatchReport(batch.id, report);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof AnalysisError
        ? error.message
        : "The analysis could not be completed. Please retry this batch.";
    await setBatchStatus(batch.id, "failed", message);
    console.error(`Review analysis failed for batch ${batch.id}.`);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
