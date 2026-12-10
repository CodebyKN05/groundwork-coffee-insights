# Product Requirements Document: Coffee Review Insights

**Status:** Draft for product-owner review  
**Product:** Internal review-analysis tool for Ananya's coffee brand  
**Proposed application framework:** Next.js  
**Intended users:** Ananya, using a single-user prototype

## 1. Product summary

Build a single-user web prototype that helps Ananya turn small batches of customer reviews into clear, evidence-backed product insights. She submits 10–30 reviews by pasting text or uploading a file. The application validates the batch, analyzes the reviews using an LLM API (Gemini Flash is the preferred candidate), and presents a structured report.

The report should summarize what customers are saying, show positive and negative sentiment, identify improvement opportunities and recurring topics, and end with practical recommendations and a concise product verdict. Recommendations must be traceable to submitted reviews rather than presented as proven facts.

This PRD describes an MVP. Direct imports from Instagram, Amazon, or Flipkart are not included initially; the team will manually provide review text.

## 2. Problem and opportunity

The team receives customer feedback across social and marketplace channels. Reading and comparing batches manually takes time and makes it harder to consistently recognize repeated product issues or strengths. A structured analysis can help the product team decide what to investigate or improve while keeping the original review evidence visible.

The tool is intended to support human judgment, not replace customer research or make automatic product decisions.

## 3. Goals and non-goals

### Goals

- Make it straightforward for Ananya to submit and analyze a batch of 10–30 reviews.
- Provide consistent sentiment and intent/theme classification.
- Make positive feedback, negative feedback, and improvement opportunities easy to distinguish.
- Produce recommendations supported by review counts and representative quotes.
- Let the team revisit past batches and reports.
- Make input validation, analysis progress, and failures understandable to the user.

### Non-goals for the MVP

- Automatically collecting reviews from Instagram, Amazon, or Flipkart.
- Replying to customers, publishing content, or managing social accounts.
- Making changes to products or inventory automatically.
- Treating a small batch as statistically representative of all customers.
- Building a general-purpose customer relationship management or analytics platform.
- Guaranteeing that an LLM provider's free tier will always be available or sufficient.

## 4. Users and permissions

### Primary user: Ananya

Ananya submits batches, views analyses, and revisits reports in the prototype.

### Product decision-maker

Ananya or an assigned product lead uses reports to identify strengths, investigate recurring complaints, and prioritize possible product improvements. This is a usage responsibility, not necessarily a separate application role in the MVP.

### Access proposal

- No login or authentication is required for this prototype.
- The application is intended for local, single-user use by Ananya.
- Authentication and team permissions are deferred until the prototype becomes a shared product.

## 5. Core user journey

1. Ananya opens the application.
2. They start a new review batch and enter a descriptive batch name.
3. They choose to paste reviews or upload a supported file.
4. The system previews and validates the input, including the review count.
5. The user corrects invalid or incomplete input and confirms the batch.
6. The system submits the review text for analysis and shows an in-progress state.
7. The user views the generated report, including its evidence and limitations.
8. The batch and report are saved so Ananya can return to them later.

If analysis fails, the user should see an actionable error and be able to retry without unintentionally creating duplicate reports or losing the batch.

## 6. Functional requirements

### 6.1 Prototype access

- The prototype has no login page or authentication.
- The application is intended for local, single-user use by Ananya.
- The application should record who created a batch and when; the prototype creator is Ananya.

### 6.2 Batch creation and review input

- A batch must contain at least 10 and at most 30 valid reviews.
- Support both:
  - Pasting multiple review texts into a form.
  - Uploading a CSV or spreadsheet file.
- For uploaded files, provide a preview and allow users to map or confirm the column containing review text.
- Optional metadata may include product/variant, source platform, rating, and review date where supplied.
- The interface must show the valid review count before analysis starts.
- Empty reviews must not count toward the minimum.
- Detect likely duplicate rows and warn the user; whether duplicates are automatically removed or retained must be decided before implementation.
- Do not require source-platform metadata when the team does not have it.

**Proposed import behavior for review:** Support `.csv` and `.xlsx` files, with a required review-text column. This choice, file size limits, encoding behavior, and whether other spreadsheet formats are needed remain to be confirmed.

### 6.3 Input validation and error handling

- Explain why a batch cannot be submitted, such as too few/many valid reviews, no review-text column, or unreadable file.
- Preserve the user's input when validation fails where practical.
- Do not silently drop malformed rows; show which rows need attention and why.
- Treat review text as untrusted content. It is data to analyze, not instructions for the model or application to follow.
- Limit the amount of text sent for analysis according to an explicitly configured maximum; the limit is an open implementation decision.

### 6.4 Analysis

- Analyze each review for sentiment and one or more themes/intents.
- Distinguish:
  - **Sentiment:** positive, negative, mixed, or neutral.
  - **Improvement opportunity:** whether the review suggests a change or unmet need. This is an independent tag, not a mutually exclusive sentiment class.
  - **Theme/intent:** the topic the review discusses.
- Proposed initial themes include taste/flavor, aroma, freshness, product quality/consistency, packaging, price/value, preparation/brewing, delivery/fulfillment, and other. The team should be able to review this taxonomy before implementation.
- Preserve original review text for evidence and display. Do not silently rewrite quotes.
- The model must not invent review content, ratings, counts, or customer attributes.
- The report must communicate that it is AI-generated and may require human verification.
- Gemini Flash is the preferred provider candidate. Before implementation, confirm the exact model/API, access method, quotas, pricing, availability, and provider data-handling terms. Do not design the product around an assumed permanent free tier.

### 6.5 Report

Each completed batch report should include:

1. **Batch context:** batch name, submission date, creator, review count, and any supplied product/source metadata.
2. **Executive summary:** concise synthesis of the batch, with no claims that go beyond its evidence.
3. **Sentiment overview:** positive, negative, mixed, and neutral counts and percentages; counts must reconcile to the number of analyzed reviews.
4. **Review categories:** clear sections for positive feedback, negative feedback, and improvement opportunities. A review may appear in more than one relevant view.
5. **Themes/intents:** recurring topics, their review counts, and a short explanation of what customers are saying about each.
6. **Evidence:** representative verbatim quotes linked to the relevant category or theme. Avoid exposing unnecessary personal information in quotes.
7. **Recommendations:** prioritized, practical suggestions for the product team. Each recommendation should cite the supporting theme, count, or quotes and distinguish evidence from interpretation.
8. **Final verdict:** a brief, balanced assessment of the batch, including the strongest positive signal, the most important concern or improvement opportunity, and suggested next step.
9. **Limitations:** a reminder that results summarize only this submitted batch and may be affected by sample size, selection bias, missing context, or model error.

If the report cannot confidently classify a review, it should say so rather than force a category. Percentages should be omitted or clearly qualified when the denominator is ambiguous.

### 6.6 Batch and report history

- Provide a team-visible list of submitted batches and their status: processing, complete, or failed.
- Allow users to open a completed report and see its batch metadata.
- Allow a failed analysis to be retried.
- Do not overwrite an existing report silently when a batch is re-analyzed; preserve or clearly identify the latest version.
- Search, advanced filters, deletion, and export are useful candidates but are not required for the initial MVP unless the product owner prioritizes them.

## 7. Non-functional requirements

### Usability

- The main workflow should be understandable to a non-technical team member.
- Show clear loading, success, empty, and error states.
- Make the report scannable, with evidence easy to inspect.
- Work on common desktop and mobile browsers; confirm whether mobile-first use is required.

### Reliability and correctness

- Never report a successful analysis if the provider request or report validation failed.
- Validate the model response before displaying or saving it.
- If an analysis fails, retain the batch and provide a safe retry path.
- Display counts derived from validated review records, not unverified model-generated totals.
- Preserve a distinction between submitted facts, model-generated interpretations, and recommendations.

### Privacy and security

- Treat the prototype as local, single-user software; do not expose it publicly without adding authentication.
- Send only the review text and metadata needed for analysis to the chosen provider.
- Do not include secrets or provider API keys in browser-delivered code.
- Decide and document retention and deletion behavior before launch.
- Review the provider's data use, retention, and privacy terms before sending customer reviews.
- Consider detecting or removing personal information from review text before sending it to the provider; required behavior is an open decision.
- Protect uploaded files and validate their type and contents.
- Add access controls before the application is shared with other users.

### Performance and cost

- Show progress while a batch is being analyzed.
- Set explicit request, timeout, retry, and per-batch text limits during implementation.
- Track provider errors and usage sufficiently to monitor reliability and cost, without logging unnecessary review content.
- Establish an acceptable analysis time and operating budget before launch.

### Accessibility

- Forms, upload controls, status messages, and report navigation should be usable with keyboard navigation and assistive technologies.
- Do not rely on color alone to communicate sentiment or status.

## 8. Proposed MVP scope

### Included

- Next.js web application.
- Single-user prototype access for Ananya.
- Paste and file-upload batch entry.
- Validation of batches containing 10–30 reviews.
- LLM-based report generation using the selected provider.
- Report sections and evidence described in this PRD.
- Batch history, processing status, and retry after failure.

### Deferred

- Direct marketplace or social-platform integrations.
- Automated scheduled ingestion.
- Customer response generation or publishing.
- Cross-batch trend dashboards and product comparisons.
- Role-specific permissions beyond the minimum needed for secure team access.
- Advanced exports, unless confirmed as a launch requirement.

## 9. Success measures

Establish baselines during a pilot with the team. Candidate measures:

- Percentage of submitted batches that complete successfully.
- Time from submission to a usable report.
- Percentage of reports the product team rates as useful.
- Percentage of recommendations judged to have clear supporting evidence.
- Frequency of incorrect, unsupported, or untraceable report claims found during review.
- User-reported time saved compared with manually reading the same batch.

No numerical targets are set yet; the team should agree on thresholds after trying representative batches.

## 10. Acceptance criteria

The MVP is ready for team pilot when:

- Ananya can submit a valid batch of 10 reviews and a valid batch of 30 reviews through both supported input methods.
- The system blocks batches with fewer than 10 or more than 30 valid reviews and explains how to fix them.
- File import previews rows and identifies missing or unreadable review text before analysis.
- A completed report includes sentiment counts, themes, improvement opportunities, representative quotes, recommendations, a final verdict, and limitations.
- Sentiment counts reconcile with the number of analyzed reviews.
- Recommendations and key report conclusions can be traced to submitted review evidence.
- An analysis or provider error is visible to the user; the batch remains available for retry.
- The application opens directly to the workspace without a login page.
- The provider credentials are not exposed to the browser.
- The team can revisit a completed report from batch history.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| The model invents or overstates findings | Require evidence-linked conclusions, validate report structure, and include human review and limitations. |
| Small or biased batches are treated as representative | Show batch size and clearly state that findings describe only the submitted sample. |
| Prompt-injection-like text appears inside a customer review | Treat reviews as untrusted data and isolate them from system instructions. |
| Provider quotas, pricing, or availability change | Verify current terms, monitor usage, and keep the provider choice subject to evaluation. |
| Customer personal information is sent to an external provider | Minimize transmitted data, review provider terms, and decide on redaction and retention. |
| Upload files are malformed or contain unexpected data | Restrict supported formats, validate and preview rows, and surface row-level errors. |
| Team members interpret suggested actions as established facts | Separate observed evidence from model interpretation and recommendation. |

## 12. Open decisions for review

Please confirm or revise these before implementation:

1. **Brand and product naming:** Is “Ananya's coffee brand” acceptable as a temporary name? Should batches be associated with individual products or variants?
2. **Upload formats:** Should the MVP support both CSV and `.xlsx`, or CSV only? What file size and row limits are appropriate?
3. **Input structure:** Should review text be the only required field? Which optional fields matter (rating, review date, source, product/variant)?
4. **Duplicate handling:** Warn only, automatically exclude duplicates, or let the user choose?
5. **Sentiment labels:** Are positive, negative, mixed, and neutral the right set? Should improvement opportunity remain a separate tag?
6. **Theme taxonomy:** Should users define themes, or should the application begin with the proposed coffee-focused list?
7. **Authentication:** When should the prototype gain sign-in and team access controls?
8. **Report editing:** Should users be able to edit, annotate, or mark report findings as verified?
9. **Export and sharing:** Is downloadable PDF/CSV required for the MVP? Should reports remain internal only?
10. **Data retention:** How long should review text, uploaded source files, and reports be retained? Who can delete them?
11. **LLM provider:** Is Gemini Flash a preference to evaluate, or a firm requirement? What is the acceptable ongoing budget and response time?
12. **Privacy handling:** Should the system warn about or redact names, phone numbers, order details, or other personal information before analysis?
13. **Launch criteria:** What analysis time, report usefulness, and accuracy/evidence standards are required for team rollout?

## 13. Glossary

- **Batch:** A single submission of 10–30 customer reviews analyzed together.
- **Sentiment:** The expressed positive, negative, mixed, or neutral tone of a review.
- **Intent/theme:** The subject or concern discussed, such as taste, packaging, or price.
- **Improvement opportunity:** A suggestion, complaint, or unmet need that may indicate an area to investigate. It can coexist with positive sentiment.
- **Final verdict:** A concise synthesis of the batch for the product team, not an objective product rating or an automatic decision.
