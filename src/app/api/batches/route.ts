import { NextResponse } from "next/server";
import { createBatch } from "@/lib/database";
import { batchSubmissionSchema } from "@/lib/domain";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The submitted batch was not valid JSON." }, { status: 400 });
  }

  const submission = batchSubmissionSchema.safeParse(body);
  if (!submission.success) {
    const firstIssue = submission.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Check the batch details and review text." },
      { status: 400 },
    );
  }

  const batch = await createBatch(submission.data, "Ananya");
  return NextResponse.json({ id: batch.id }, { status: 201 });
}
