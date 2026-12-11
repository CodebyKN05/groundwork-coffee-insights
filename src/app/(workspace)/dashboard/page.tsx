import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Coffee, FileText, Plus, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { BatchList } from "@/components/batch-list";
import { listBatches } from "@/lib/database";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const batches = await listBatches();
  const completed = batches.filter((batch) => batch.status === "complete" && batch.report);
  const reviewCount = completed.reduce((total, batch) => total + batch.reviews.length, 0);
  const opportunityCount = completed.reduce(
    (total, batch) => total + (batch.report?.improvementCount ?? 0),
    0,
  );
  const positiveCount = completed.reduce(
    (total, batch) => total + (batch.report?.sentimentCounts.positive ?? 0),
    0,
  );
  const processingCount = batches.filter((batch) => batch.status === "processing").length;
  const failedCount = batches.filter((batch) => batch.status === "failed").length;
  const positiveShare = reviewCount ? Math.round((positiveCount / reviewCount) * 100) : null;
  const recentBatches = batches.slice(0, 5);

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">YOUR TEAM, IN THE KNOW</span>
          <h1>Good to see you, Ananya.</h1>
          <p>Here’s what your customers are telling you.</p>
        </div>
        <Link className="button button-dark" href="/batches/new">
          <Plus size={17} /> Start an analysis
        </Link>
      </section>

      <section className="hero-card">
        <div className="hero-copy">
          <span className="hero-kicker"><Sparkles size={14} /> A LITTLE MORE CLARITY, IN EVERY BATCH</span>
          <h2>Make every review<br />count for <em>something.</em></h2>
          <p>Bring 10–30 customer reviews together. See the patterns, hear the details, know what to do next.</p>
          <Link className="button button-cream" href="/batches/new">
            Turn reviews into insights <ArrowRight size={16} />
          </Link>
        </div>
        <div className="hero-illustration" aria-hidden="true">
          <div className="hero-ring hero-ring-one" />
          <div className="hero-ring hero-ring-two" />
          <div className="hero-note hero-note-one"><span className="note-dot note-dot-green" />“Lovely smooth finish”</div>
          <div className="hero-note hero-note-two"><span className="note-dot note-dot-amber" />“Seal could be stronger”</div>
          <div className="hero-cup"><Coffee size={55} strokeWidth={1.3} /></div>
          <div className="hero-bean hero-bean-a" />
          <div className="hero-bean hero-bean-b" />
          <div className="hero-sparkle">✳</div>
        </div>
      </section>

      <section className="stat-grid" aria-label="Workspace statistics">
        <article className="stat-card">
          <span className="stat-label">BATCHES ANALYZED</span>
          <div className="stat-value">{completed.length}<span className="stat-icon stat-icon-coffee"><Coffee size={17} /></span></div>
          <span className="stat-caption">{batches.length === completed.length ? "Your insights library" : `${processingCount} processing · ${failedCount} need attention`}</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">CUSTOMER VOICES</span>
          <div className="stat-value">{reviewCount}<span className="stat-icon stat-icon-sand"><FileText size={17} /></span></div>
          <span className="stat-caption">Reviews thoughtfully heard</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">POSITIVE SIGNAL</span>
          <div className="stat-value">{positiveShare === null ? "—" : `${positiveShare}%`}<span className="stat-icon stat-icon-green"><ArrowUpRight size={18} /></span></div>
          <span className="stat-caption">{positiveCount} positive {positiveCount === 1 ? "review" : "reviews"}</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">IDEAS TO EXPLORE</span>
          <div className="stat-value">{opportunityCount}<span className="stat-icon stat-icon-rose"><ArrowDownRight size={18} /></span></div>
          <span className="stat-caption">Improvement opportunities found</span>
        </article>
      </section>

      <section className="section-heading">
        <div>
          <span className="eyebrow">YOUR FEEDBACK LIBRARY</span>
          <h2>Recent batches</h2>
        </div>
        {batches.length > 5 && <Link className="text-link" href="/batches">View all <ArrowRight size={15} /></Link>}
      </section>

      {recentBatches.length ? (
        <BatchList batches={recentBatches} />
      ) : (
        <section className="empty-library">
          <div className="empty-cup"><Coffee size={26} /></div>
          <div>
            <h3>Your first insight starts here.</h3>
            <p>Add a batch of 10–30 reviews and we’ll help surface the signals inside.</p>
          </div>
          <Link className="button button-outline" href="/batches/new">Create your first batch <ArrowRight size={15} /></Link>
        </section>
      )}
      <p className="dashboard-footnote">AI-generated insights are a starting point for your team’s judgment, not a substitute for it.</p>
    </div>
  );
}
