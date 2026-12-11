import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CalendarDays, Coffee, FileText, RotateCw, Sparkles } from "lucide-react";
import { PrintReportButton } from "@/components/print-report-button";
import { RetryAnalysisButton } from "@/components/retry-analysis-button";
import { getBatch } from "@/lib/database";
import { formatDate, sentimentLabels } from "@/lib/format";
import { themeLabels } from "@/lib/domain";
import type { Sentiment } from "@/lib/domain";

type RouteProps = {
  params: Promise<{ batchId: string }>;
};

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { batchId } = await params;
  const batch = await getBatch(batchId);
  return { title: batch?.title ?? "Review report" };
}

const sentimentOrder: Sentiment[] = ["positive", "negative", "mixed", "neutral"];

export default async function BatchReportPage({ params }: RouteProps) {
  const { batchId } = await params;
  const batch = await getBatch(batchId);
  if (!batch) notFound();

  const report = batch.report;
  const reviewById = new Map(batch.reviews.map((review) => [review.id, review]));
  const counts = report?.sentimentCounts;

  return (
    <div className="page-stack">
      <div className="report-toolbar">
        <Link className="back-link" href="/dashboard"><ArrowLeft size={15} /> All batches</Link>
        {batch.status === "complete" && <PrintReportButton />}
      </div>
      <section className="report-heading">
        <div className="report-heading-icon"><Coffee size={22} /></div>
        <div className="report-heading-copy">
          <span className="eyebrow">CUSTOMER REVIEW REPORT</span>
          <h1>{batch.title}</h1>
          <div className="report-meta">
            <span><CalendarDays size={14} /> {formatDate(batch.createdAt)}</span>
            <span><FileText size={14} /> {batch.reviews.length} reviews</span>
            {batch.product && <span><Coffee size={14} /> {batch.product}</span>}
            {batch.source && <span>{batch.source}</span>}
          </div>
        </div>
        <span className={`status-badge status-${batch.status}`}><span />{batch.status === "complete" ? "Ready" : batch.status === "failed" ? "Needs attention" : "In progress"}</span>
      </section>

      {batch.status === "failed" && (
        <section className="analysis-state analysis-state-error" role="alert">
          <div className="analysis-state-icon"><RotateCw size={19} /></div>
          <div className="analysis-state-copy">
            <h2>We couldn’t finish this analysis.</h2>
            <p>{batch.error || "Something went wrong while analyzing this batch."}</p>
          </div>
          <RetryAnalysisButton batchId={batch.id} />
        </section>
      )}
      {batch.status === "processing" && (
        <section className="analysis-state analysis-state-loading" role="status">
          <div className="loading-orb"><Sparkles size={19} /></div>
          <div className="analysis-state-copy">
            <h2>Finding the signal in these reviews…</h2>
            <p>We’re reading the details and looking for patterns. If this takes more than a few minutes, check the batch again.</p>
          </div>
          <RetryAnalysisButton batchId={batch.id} />
        </section>
      )}

      {report && counts && (
        <>
          <section className="verdict-card">
            <div className="verdict-topline"><span className="verdict-icon"><Sparkles size={15} /></span><span>THE SHORT OF IT</span><span className="verdict-rule" /></div>
            <h2>{report.verdict.headline}</h2>
            <p>{report.verdict.summary}</p>
            <div className="verdict-signals">
              <div><span className="signal-label"><span className="signal-bullet signal-bullet-positive" />WHAT’S WORKING</span><p>{report.verdict.strongestPositive}</p></div>
              <div><span className="signal-label"><span className="signal-bullet signal-bullet-concern" />WORTH A CLOSER LOOK</span><p>{report.verdict.mainConcern}</p></div>
              <div><span className="signal-label"><span className="signal-bullet signal-bullet-next" />A GOOD NEXT STEP</span><p>{report.verdict.nextStep}</p></div>
            </div>
          </section>

          <section className="report-section">
            <div className="section-heading section-heading-report">
              <div><span className="eyebrow">THE BIG PICTURE</span><h2>What customers are saying</h2></div>
              <span className="section-note">{batch.reviews.length} reviews in this batch</span>
            </div>
            <div className="summary-card">
              <div className="summary-card-icon"><FileText size={18} /></div>
              <p>{report.summary}</p>
            </div>
            <div className="sentiment-grid">
              {sentimentOrder.map((sentiment) => {
                const count = counts[sentiment];
                const percent = Math.round((count / batch.reviews.length) * 100);
                return (
                  <article className={`sentiment-card sentiment-card-${sentiment}`} key={sentiment}>
                    <div className="sentiment-card-top"><span>{sentimentLabels[sentiment]}</span><strong>{count}</strong></div>
                    <div className="sentiment-meter"><span style={{ width: `${percent}%` }} /></div>
                    <small>{percent}% of this batch</small>
                  </article>
                );
              })}
            </div>
            <div className="improvement-callout">
              <span className="improvement-icon"><Sparkles size={16} /></span>
              <span><strong>{report.improvementCount} {report.improvementCount === 1 ? "review flagged" : "reviews flagged"} with improvement opportunities</strong><small>These may coexist with positive feedback; they’re a signal to explore, not a verdict.</small></span>
            </div>
          </section>

          <section className="report-section">
            <div className="section-heading section-heading-report">
              <div><span className="eyebrow">THE DETAILS</span><h2>Patterns worth noticing</h2></div>
              <span className="section-note">{report.themes.length} themes identified</span>
            </div>
            {report.themes.length ? (
              <div className="theme-grid">
                {report.themes.map((theme) => {
                  const quotes = theme.reviewIds.slice(0, 2).flatMap((id) => {
                    const review = reviewById.get(id);
                    return review ? [review] : [];
                  });
                  return (
                    <article className="theme-card" key={theme.name}>
                      <div className="theme-card-heading"><span className="theme-icon"><Coffee size={16} /></span><span className="theme-count">{theme.count} {theme.count === 1 ? "mention" : "mentions"}</span></div>
                      <h3>{themeLabels[theme.name]}</h3>
                      <p>{theme.summary}</p>
                      {quotes.length > 0 && <div className="quote-stack">{quotes.map((review) => <blockquote key={review.id}>“{review.text}”</blockquote>)}</div>}
                    </article>
                  );
                })}
              </div>
            ) : <p className="quiet-empty">No clear themes were identified in this batch.</p>}
          </section>

          <section className="report-section">
            <div className="section-heading section-heading-report">
              <div><span className="eyebrow">POSSIBLE NEXT MOVES</span><h2>Ideas for the product team</h2></div>
              <span className="section-note">Grounded in customer feedback</span>
            </div>
            <div className="recommendation-list">
              {report.recommendations.map((recommendation, index) => {
                const evidence = recommendation.reviewIds
                  .slice(0, 2)
                  .flatMap((id) => {
                    const review = reviewById.get(id);
                    return review ? [review] : [];
                  });
                return (
                  <article className="recommendation-card" key={`${recommendation.title}-${index}`}>
                    <span className={`priority-pill priority-${recommendation.priority}`}>{recommendation.priority} priority</span>
                    <h3>{recommendation.title}</h3>
                    <p>{recommendation.rationale}</p>
                    {evidence.length > 0 && <div className="recommendation-evidence">{evidence.map((review) => <span key={review.id}>“{review.text}”</span>)}</div>}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="report-section">
            <div className="section-heading section-heading-report">
              <div><span className="eyebrow">EVERY VOICE, ACCOUNTED FOR</span><h2>Review-by-review readout</h2></div>
              <span className="section-note">{report.reviews.length} reviewed</span>
            </div>
            <div className="review-list">
              {report.reviews.map((review) => (
                <article className="review-row" key={review.id}>
                  <div className="review-row-labels">
                    <span className={`sentiment-pill sentiment-pill-${review.sentiment}`}>{sentimentLabels[review.sentiment]}</span>
                    {review.improvementOpportunity && <span className="opportunity-pill">Improvement idea</span>}
                    {review.themes.map((theme) => <span className="review-theme-pill" key={theme}>{themeLabels[theme]}</span>)}
                  </div>
                  <p>“{review.text}”</p>
                  <div className="review-row-meta">
                    {review.rating && <span>Rating: {review.rating}</span>}
                    {review.platform && <span>{review.platform}</span>}
                    {review.date && <span>{review.date}</span>}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="report-limitations">
            <span className="limitations-mark">i</span>
            <p><strong>A note on this report</strong>This is an AI-generated summary of the {batch.reviews.length} reviews submitted in this batch. It may miss context or misread nuance; use the original feedback and your team’s judgment before making product decisions.</p>
          </aside>
        </>
      )}
    </div>
  );
}
