import { z } from "zod";

export const sentimentValues = ["positive", "negative", "mixed", "neutral"] as const;
export const themeValues = [
  "taste",
  "aroma",
  "freshness",
  "quality_consistency",
  "packaging",
  "price_value",
  "preparation",
  "delivery",
  "other",
] as const;

export const themeLabels: Record<(typeof themeValues)[number], string> = {
  taste: "Taste & flavor",
  aroma: "Aroma",
  freshness: "Freshness",
  quality_consistency: "Quality & consistency",
  packaging: "Packaging",
  price_value: "Price & value",
  preparation: "Preparation",
  delivery: "Delivery",
  other: "Other",
};

export const reviewInputSchema = z.object({
  id: z.string().uuid(),
  text: z.string().trim().min(1).max(4000),
  rating: z.string().trim().max(40).optional(),
  platform: z.string().trim().max(80).optional(),
  date: z.string().trim().max(80).optional(),
});

export const batchSubmissionSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    product: z.string().trim().max(120).optional(),
    source: z.string().trim().max(80).optional(),
    reviews: z.array(reviewInputSchema).min(10).max(30),
  })
  .superRefine(({ reviews }, context) => {
    const ids = new Set<string>();
    let totalCharacters = 0;

    reviews.forEach((review, index) => {
      totalCharacters += review.text.length;
      if (ids.has(review.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["reviews", index, "id"],
          message: "Review IDs must be unique.",
        });
      }
      ids.add(review.id);
    });

    if (totalCharacters > 60_000) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reviews"],
        message: "The combined review text must be 60,000 characters or fewer.",
      });
    }
  });

export const analyzedReviewSchema = reviewInputSchema.extend({
  sentiment: z.enum(sentimentValues),
  themes: z.array(z.enum(themeValues)).min(1).max(themeValues.length),
  improvementOpportunity: z.boolean(),
});

export const reportSchema = z.object({
  summary: z.string().min(1).max(1800),
  sentimentCounts: z.object({
    positive: z.number().int().nonnegative(),
    negative: z.number().int().nonnegative(),
    mixed: z.number().int().nonnegative(),
    neutral: z.number().int().nonnegative(),
  }),
  improvementCount: z.number().int().nonnegative(),
  reviews: z.array(analyzedReviewSchema).min(10).max(30),
  themes: z.array(
    z.object({
      name: z.enum(themeValues),
      count: z.number().int().positive(),
      summary: z.string().min(1).max(500),
      reviewIds: z.array(z.string().uuid()).min(1).max(30),
    }),
  ),
  recommendations: z
    .array(
      z.object({
        title: z.string().min(1).max(160),
        rationale: z.string().min(1).max(600),
        priority: z.enum(["high", "medium", "low"]),
        reviewIds: z.array(z.string().uuid()).min(1).max(30),
      }),
    )
    .min(1)
    .max(5),
  verdict: z.object({
    headline: z.string().min(1).max(160),
    summary: z.string().min(1).max(700),
    strongestPositive: z.string().min(1).max(350),
    mainConcern: z.string().min(1).max(350),
    nextStep: z.string().min(1).max(350),
  }),
});

export type Sentiment = (typeof sentimentValues)[number];
export type Theme = (typeof themeValues)[number];
export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type AnalyzedReview = z.infer<typeof analyzedReviewSchema>;
export type ReviewReport = z.infer<typeof reportSchema>;
export type BatchSubmission = z.infer<typeof batchSubmissionSchema>;
export type BatchStatus = "processing" | "complete" | "failed";

export type BatchRecord = {
  id: string;
  title: string;
  product: string | null;
  source: string | null;
  createdBy: string;
  createdAt: string;
  status: BatchStatus;
  reviews: ReviewInput[];
  report: ReviewReport | null;
  error: string | null;
};
