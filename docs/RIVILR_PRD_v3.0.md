**  
  
RIVILR  
**

**PRODUCT REQUIREMENTS DOCUMENT**

Version 3.0 \| Development-Ready Specification  
  
Turn Data Into Decisions.  
  
Supersedes PRD v2.0  
28 December 2026

# Document control

| **Field**          | **Value**                                                            |
|--------------------|----------------------------------------------------------------------|
| Product            | RIVILR                                                               |
| Category           | AI Data Intelligence SaaS                                            |
| Tagline            | Turn Data Into Decisions.                                            |
| Core promise       | Upload your data. Ask anything. Get answers you can trust.           |
| Product philosophy | Don’t just chat with your data. Investigate it.                      |
| Status             | Proposed development baseline                                        |
| Audience           | Product, design, engineering, analytics, QA, security and operations |

## What changed in v3.0

- Converted broad aspirations into testable requirements and release
  gates.

- Separated MVP, V1, V2 and long-term scope.

- Defined statistical methods, result metadata, assumptions and
  reproducibility.

- Expanded survey lifecycle, branching, response management and
  analytics.

- Made visualisation editing and evidence first-class requirements.

- Defined voice as an interaction channel over the same analysis
  services.

- Clarified tenancy, data lineage, APIs, jobs, security, failure states
  and acceptance criteria.

“Must” indicates a release requirement. “Should” indicates a strong
requirement that may be deferred only with an explicit decision. “May”
indicates optional capability. A visible screen or button does not make
a feature complete.

# 1. Executive summary

RIVILR is an AI-powered data intelligence platform for collecting,
importing, understanding, analysing, visualising and communicating data.
It combines survey creation and response collection with
spreadsheet-style data exploration, professional statistical analysis
and conversational intelligence.

Users can create a survey or upload a supported dataset, inspect its
structure and quality, ask questions in natural language or by voice,
run deterministic calculations, and receive interactive charts and
explanations traceable to the underlying data.

## 1.1 Product outcomes

- Create surveys, publish them and turn responses into analysis-ready
  datasets.

- Upload supported files and understand their structure, quality and
  limitations.

- Run defined descriptive and inferential analyses without writing code.

- Request, edit, save and export visualisations based on actual
  analytical results.

- Investigate data through text and voice using a shared analysis
  context.

- Inspect sources, filters, transformations, methods and sample sizes
  behind important results.

## 1.2 Positioning

RIVILR is not simply a chatbot, form builder or charting tool. It is a
unified data workspace connecting data collection, preparation,
statistical computation, conversational investigation and
evidence-backed visual communication.

# 2. Vision, users and core journeys

## 2.1 Vision

Build a trustworthy conversational data intelligence platform that makes
rigorous analysis accessible to people who do not want to become data
scientists.

| **User group**              | **Primary job**                                                          |
|-----------------------------|--------------------------------------------------------------------------|
| SME owners and teams        | Understand performance, customers, revenue and operations.               |
| Researchers and students    | Prepare datasets, run statistical tests and present defensible findings. |
| Data analysts               | Accelerate exploration, repeatable analysis and reporting.               |
| Product and marketing teams | Understand behaviour, feedback, experiments and campaigns.               |
| Educators and NGOs          | Collect responses and assess programme or community outcomes.            |
| Executives and consultants  | Get concise, evidence-backed answers and communicate decisions.          |

## 2.2 Core journeys

1.  Create project → upload data → inspect profile and quality → ask a
    question → inspect evidence → create chart → save/export.

2.  Create survey → configure questions and logic → preview → publish →
    collect responses → analyse → convert responses to dataset →
    visualise.

3.  Ask by text or voice → clarify ambiguity → execute validated
    analysis → explain result and offer relevant follow-ups.

4.  Select datasets → inspect suggested relationships → confirm join
    keys/type → create versioned unified dataset → analyse across
    sources.

# 3. Non-negotiable product principles

| **Principle**                 | **Requirement**                                                                                          |
|-------------------------------|----------------------------------------------------------------------------------------------------------|
| Trust over fluency            | Correctness and evidence outrank confident-sounding answers.                                             |
| AI plans; engines calculate   | LLMs interpret intent and orchestrate approved tools; deterministic engines calculate numerical outputs. |
| Preserve source data          | Original uploads and raw survey responses are immutable; changes create derived versions.                |
| Visible uncertainty           | Ambiguous fields, weak mappings, small samples and unmet assumptions are disclosed.                      |
| No silent destructive actions | No destructive cleaning, ambiguous joins or source overwrites without approval.                          |
| Reproducibility               | Save dataset version, method, variables, filters, parameters and result metadata.                        |
| Accessibility                 | Core workflows support keyboard, screen readers, responsive layouts and clear contrast.                  |
| Honest states                 | Features are labelled functional, beta, planned or unavailable; demo data is never presented as live.    |

## 3.1 Analysis contract

Every numerical or data-derived claim must be reproducible from a
recorded analytical operation. Where applicable, expose source datasets
and versions, columns, filters, transformations, missing-data handling,
method, parameters, sample size, statistics, confidence intervals,
effect size, warnings, result and lineage.

If a result cannot be calculated or validated, say so and explain what
is missing. Never fabricate a value, denominator or causal explanation.
Correlation must not be presented as causation.

# 4. Release strategy and scope

| **Release** | **Scope**                                                                                                                                                                                                                          | **Deferred**                                                                                                       |
|-------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| MVP         | Accounts, projects, CSV/XLSX ingestion, profiling, data table, core descriptive statistics, frequencies/crosstabs, selected inferential tests, basic AI Analyst, core charts, survey builder, public responses and evidence trace. | PDF/image extraction, complex joins, advanced survey logic, live voice, broad integrations and advanced modelling. |
| V1          | Reliable PDF text/table extraction where provenance is available, cleaning workflows, expanded survey logic/analytics, dashboards, reports/export, voice input/output and richer analysis trace.                                   | Enterprise connector ecosystem and autonomous agents.                                                              |
| V2          | Google Sheets and selected database/API connectors, advanced statistics, forecasting, collaboration, scheduled reports and live sync.                                                                                              | Unbounded autonomous execution.                                                                                    |
| V3+         | Scheduled investigations, anomaly monitoring, research agents, executive briefings and enterprise governance.                                                                                                                      | Requires separate specifications and validation.                                                                   |

MVP promise: deliver reliable end-to-end workflows for supported
CSV/XLSX datasets and RIVILR surveys. Do not claim full Google Forms or
SPSS parity. Ship a defined, tested subset.

## 4.1 Explicit MVP gate

- No non-functional navigation items or controls in production paths.

- No hardcoded chart values, fictional user metrics or seeded analytical
  claims in production.

- Every critical workflow has loading, empty, success, failure and
  permission states.

- All claimed capabilities pass their acceptance tests.

# 5. Workspace and projects

- Navigation: Home, Projects, Datasets, Surveys, AI Analyst,
  Visualisations/Dashboards, Reports (V1), Data Sources/Integrations
  (progressively enabled), Settings and Billing.

- Home shows recent projects, datasets, surveys, analyses, saved
  visualisations, data-health alerts and useful quick actions.

- Projects group datasets, surveys, analyses, visualisations and
  reports.

- Users can create, rename, archive and delete projects subject to
  permissions and documented deletion rules.

- Use modern cards and compact status pills without hiding essential
  information or creating decorative non-functional controls.

- Clearly identify the active project and provide meaningful empty
  states.

# 6. Data ingestion and dataset management

## 6.1 MVP formats

| **Format**       | **Required behaviour**                                                                      | **Limitations**                                                             |
|------------------|---------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------|
| CSV              | Upload, delimiter/encoding detection, header selection, type inference, preview and import. | Explain parsing assumptions and reject malformed files clearly.             |
| XLSX             | List sheets, preview selected sheet, select header row and import tabular content.          | Do not promise perfect formula recalculation or merged-cell reconstruction. |
| Survey responses | Convert structured responses into a dataset with question metadata and response IDs.        | Preserve raw answers and survey/question versions.                          |

PDF and image ingestion are deferred from MVP. V1 may add extraction
only when page/cell provenance and confidence can be exposed.

## 6.2 Ingestion pipeline

5.  Validate file type, size and permissions.

6.  Store original securely and calculate checksum.

7.  Scan for malware where supported.

8.  Parse and preview without mutating the original.

9.  Detect headers, sheets, columns and candidate types.

10. Profile row/column counts, missingness, uniqueness and
    distributions.

11. Present warnings and user choices for ambiguous parsing.

12. Create a versioned dataset and record source lineage.

13. Mark job complete or failed with a recoverable status.

## 6.3 Dataset requirements

- Persist dataset ID, project/source IDs, source type, checksum,
  version, schema, row/column counts and timestamps.

- Give columns stable IDs independent of mutable display names.

- Support search, sort, filter, pagination and column inspection.

- Show data types, missing counts and summaries.

- Exports must respect permissions and selected view semantics.

- Never overwrite original source data through table editing.

## 6.4 Data quality

Show explainable completeness, validity, consistency, uniqueness and
type-conformance measures where measurable. Every percentage must state
its denominator and rule.

- Identify missing values, duplicate candidates, invalid dates,
  inconsistent categories and mixed formats.

- Let users inspect affected rows and columns; distinguish detected
  issue from confirmed error.

- Cleaning creates a derived dataset version and records the
  transformation.

- Never automatically delete, impute or normalise values without
  approval.

# 7. Semantic mapping and multi-source data

- Suggest canonical meanings using headers, synonyms, types, sample
  values, distributions and metadata.

- Preserve original column names and store canonical field,
  transformation, mapping method, confidence and confirmation status.

- High-confidence, low-risk suggestions may be preselected but remain
  reviewable; medium mappings require confirmation before material
  analysis; low-confidence mappings require user choice.

- Do not apply universal confidence thresholds without calibration
  against labelled examples.

- Detect candidate join keys using type, uniqueness, value overlap,
  cardinality and null rates.

- Before a join, show keys, join type, match rate, unmatched rows,
  duplicate keys and expected cardinality.

- Require explicit confirmation; warn about many-to-many joins and row
  multiplication.

- Create derived, versioned unified datasets; preserve sources and
  lineage.

- If cross-source joins are not implemented, mark cross-source analysis
  unavailable rather than simulating it.

# 8. Statistical and analytical engine

RIVILR provides SPSS-inspired analytical workflows, but must state
exactly which methods are implemented. The AI Analyst is not a
statistical engine.

| **Category**     | **MVP methods**                                                                                                                          | **Required output**                                                                        |
|------------------|------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------|
| Descriptive      | Count, valid/missing count, sum, mean, median, mode where meaningful, min, max, range, variance, SD, quartiles and selected percentiles. | Statistic, valid N, missing N, units and definition.                                       |
| Categorical      | Frequency, percentage, valid percentage, cumulative percentage, one-way and two-way crosstabs.                                           | Counts, denominators, percentages and missing treatment.                                   |
| Group comparison | One-sample, independent and paired t-tests; one-way ANOVA only if assumptions and implementation are supported.                          | Group N, mean/SD, statistic, df, p-value, CI and effect size where applicable.             |
| Association      | Pearson/Spearman correlation; chi-square independence test.                                                                              | N, coefficient/statistic, df where applicable, p-value and effect size/CI where supported. |
| Regression       | Simple/multiple linear regression only if diagnostics and categorical encoding are implemented; otherwise V1.                            | Coefficients, SE, intervals, p-values, fit metrics, N and diagnostics.                     |

## 8.1 V1/V2 methods

- V1: Mann–Whitney U, Wilcoxon signed-rank, Kruskal–Wallis, Cronbach’s
  alpha and item-total statistics, normality diagnostics, skewness,
  kurtosis and outlier methods.

- V2: logistic regression, PCA, factor analysis, clustering, time-series
  analysis and forecasting, each with a separate method specification
  and validation.

## 8.2 Execution rules

- Validate variable types and test eligibility before execution.

- Define missing-data handling and exclusions explicitly; never silently
  change the sample.

- Check relevant assumptions and show diagnostics/warnings.

- Distinguish statistical from practical significance.

- Show effect sizes and confidence intervals when supported.

- Warn when multiple-comparison correction is needed but not applied.

- Do not claim causation from observational association.

- Handle small samples, zero variance, sparse cells, separation and
  singular models clearly.

- Record engine/library version and method parameters.

## 8.3 Saved statistical result

Persist analysis ID, dataset/version IDs, method ID/version, variables,
filters, transformations, missing-data policy, parameters, sample sizes,
outputs, diagnostics, warnings, engine version, execution timestamp and
evidence/lineage references.

Present structured tables with plain-language interpretation. Do not
reduce a test to a p-value alone.

# 9. AI Analyst

- Modes: Ask, Explore, Analyze, Visualize, Clean, Explain; Forecast
  appears only when implemented.

- Resolve active project/dataset context; parse intent and required
  variables; validate support and data sufficiency.

- Ask for clarification when field, filter, population or method is
  ambiguous.

- Plan only through an allowlisted, schema-validated tool catalogue.

- Execute deterministic tools in authorised, resource-limited services.

- Validate outputs, sample sizes, warnings and lineage before
  explanation.

- Persist analysis and evidence trace; explain only returned validated
  results.

- Follow-ups retain context and visibly identify changes in
  dataset/version/filter.

- On failure, state which operation failed, whether anything was saved
  and how to retry.

- Never expose secrets, internal prompts, cross-tenant data or
  unrestricted execution.

## 9.1 Execution flow

14. User question → intent detection.

15. Resolve project, dataset and variables.

16. Check data sufficiency and method eligibility.

17. Clarify ambiguity or unsafe assumptions.

18. Create structured plan and select approved tools.

19. Execute and validate deterministic operations.

20. Persist result, trace and lineage.

21. LLM explains validated output and limitations.

# 10. Visualisation Studio

| **MVP type**    | **Suitable use**                  | **Minimum behaviour**                                            |
|-----------------|-----------------------------------|------------------------------------------------------------------|
| Bar/grouped bar | Category comparisons              | Category/value axes, labels, sort and aggregation.               |
| Line            | Ordered/time trends               | Correct x ordering, date handling and missing-period disclosure. |
| Pie/donut       | Part-to-whole with few categories | Values and denominator; warn for too many categories.            |
| Scatter         | Two numeric variables             | Axis selection, point count and optional grouping.               |
| Table           | Exact values and crosstabs        | Readable headers, totals where relevant.                         |

## 10.1 Later visual types

- V1: histogram, box plot, heatmap/correlation matrix, stacked charts
  and dashboard composition.

- V2: geographic maps, regression diagnostics, distribution plots and
  advanced statistical charts.

## 10.2 Chart creation and editing

- Generate charts from typed requests; voice uses the same service when
  released.

- Suggest chart type and field mapping from data types and intent.

- Allow editing of chart type, axes, grouping, aggregation, filters,
  sorting, labels and title where applicable.

- Store chart configuration separately from rendered output.

- Generate only from actual query/analysis results, never hardcoded
  production values.

- Support empty, insufficient-data, loading and error states.

- Saved charts retain dataset version and query definition; mark stale
  when source changes.

## 10.3 Evidence

Each chart exposes dataset, variables, filters, aggregation and record
count. Statistical charts link to the relevant analysis and diagnostics.

# 11. Survey Studio

## 11.1 Lifecycle

Draft → Build → Preview → Publish → Collect responses → Pause/close →
Review responses → Analyse → Convert to dataset → Visualise/report.

## 11.2 MVP question types

- Short text, long text, number, single choice, multiple choice,
  dropdown, rating, Likert, yes/no and date.

V1 may add ranking, matrix, file upload and specialised types after
validation and security review.

## 11.3 Builder

- Create manually or generate a draft with AI; users review and approve
  all generated content.

- Edit title, description, introduction, labels, options, order and
  required status.

- Duplicate, delete and reorder questions.

- Configure validation for supported types.

- Preview respondent experience on desktop and mobile.

- Save drafts and publish versioned surveys.

- Display non-guessable public URL and survey state.

- Anonymous collection is configurable and its privacy implications are
  explained.

## 11.4 Branching and logic

If branching is claimed in MVP, it must be deterministic and testable.
Conditions use defined operators and types, reference valid prior
questions, and cannot create unreachable loops. Preview each path and
version logic with the survey. If deferred, do not show a non-functional
Logic tab.

## 11.5 Publishing and responses

- States: draft, published, paused and closed.

- Validate responses server-side; prevent submission after close or
  response limit.

- Provide completion confirmation, rate limiting and abuse controls.

- Store only metadata disclosed in the privacy notice.

- List/search/filter responses and inspect individual submissions
  according to permissions.

- Do not silently edit respondent answers; corrections are audited or
  stored as annotations.

- Link each answer to survey version and question ID.

- Support export and deletion according to access and retention rules.

## 11.6 Survey analytics

- Total submitted responses and response trend.

- Completion rate only when starts and completions are reliably
  measured.

- Average completion time only when start/end timestamps exist.

- Per-question counts, distributions and valid denominators.

- Demographic summaries only when relevant questions exist and
  disclosure thresholds are met.

- Sentiment/themes/topic clustering are V1+; show supporting response
  excerpts and avoid unsupported generalisation.

## 11.7 AI survey generation

Generated surveys are drafts, not validated research instruments. Users
must approve questions, options, logic, consent and privacy language. Do
not claim generated scales are scientifically validated.

# 12. Voice Analyst

Voice is an interaction channel over the same project, dataset, analysis
and visualisation services used by text. It is not a separate
calculation engine.

- V1 speech-to-text with visible, editable transcript where practical.

- Text-to-speech for explanations and key status messages.

- Follow-up questions use current analysis context.

- Users can interrupt/stop speech and re-request responses.

- Voice commands modify supported charts/filters through validated
  tools.

- Clear microphone permission, listening, processing, speaking and error
  states.

- Keyboard/text alternatives; respect mute and accessibility settings.

- Confirm ambiguous or destructive actions; do not execute them on
  uncertain transcription.

- Document audio retention and consent; do not retain audio beyond
  disclosed policy.

# 13. Dashboards, reports and exports

- MVP: generated charts and basic saved analysis history; no full
  drag/drop dashboard builder requirement.

- V1 dashboards: create, rename, duplicate, delete, add charts/metric
  cards, rearrange/resize, apply defined filters, save layouts.

- Sharing requires explicit permissions; public sharing is off by
  default.

- V1 reports: executive summary, dataset description, methodology,
  findings, tables/charts, limitations and evidence.

- PDF/XLSX exports preserve labels, units and source context.

- Every numerical report claim links to a saved analysis.

# 14. Identity, organisations and permissions

- Support email/password and Google sign-in in MVP when provider
  configuration is available.

- Support email verification, password reset, secure sessions and
  logout.

- Define user, organisation, membership, project and resource ownership
  explicitly.

- Enforce authorisation on every server read/write, export and
  background job.

- MVP may use owner/member roles; enterprise RBAC is deferred.

- Never trust client-supplied organisation IDs without checking
  membership and resource access.

| **Role**    | **Baseline permission**                                        |
|-------------|----------------------------------------------------------------|
| Owner       | Manage organisation, members, billing, projects and resources. |
| Member      | Access assigned projects and perform permitted actions.        |
| Viewer (V1) | Read permitted resources; cannot modify/delete.                |

# 15. Technical architecture and contracts

## 15.1 Reference stack

- Frontend: Next.js, TypeScript, Tailwind CSS, shadcn/ui, TanStack
  Query, accessible data grid and chart components.

- Backend API: Python/FastAPI.

- Analytics: Pandas/Polars, NumPy, SciPy and statsmodels; scikit-learn
  for supported ML workflows.

- Database: PostgreSQL.

- Storage: private S3-compatible object storage and short-lived signed
  URLs.

- Background jobs: Redis-backed queue/workers where long-running tasks
  require them.

- AI: LLM with structured tool calling through restricted orchestration.

This is a proposed baseline, not a mandate to introduce every dependency
at once. Engineering must document selected versions, hosting topology,
operational cost and alternatives before implementation.

## 15.2 Service boundaries

| **Domain**            | **Responsibility**                                                |
|-----------------------|-------------------------------------------------------------------|
| Identity/organisation | Authentication, membership, authorisation and tenant context.     |
| Projects/assets       | Project lifecycle and resource ownership.                         |
| Ingestion             | Upload validation, parsing, profiling and version creation.       |
| Dataset               | Schema, rows, views, quality and lineage.                         |
| Survey                | Versions, questions, logic, publishing and responses.             |
| Analysis              | Method validation, deterministic execution, results and evidence. |
| AI orchestration      | Intent, clarification, tool planning and explanation.             |
| Visualisation         | Chart specs, query definitions, rendering data and saved charts.  |
| Jobs/notifications    | Progress, retries, cancellation and status.                       |

## 15.3 API and job rules

- Version APIs; validate server-side; use structured errors and OpenAPI
  contracts.

- Paginate lists and bound preview/result sizes.

- Use idempotency keys for retryable operations where duplicates are
  harmful.

- Use job IDs for long-running ingestion, joins, reports and analyses.

- Expose status, measurable progress, result reference, failure reason
  and cancellation.

- Store timestamps in UTC; present explicit local time zones.

- Job lifecycle: queued → running → succeeded/failed/cancelled; enforce
  tenant scope, retries and resource limits.

- Retries must not create duplicate datasets, responses or analyses.

## 15.4 Data model additions

- OrganisationMembership and role records.

- DatasetVersion, source-file metadata/checksum and stable DatasetColumn
  IDs.

- Transformation and lineage records.

- SurveyVersion, SurveyQuestionVersion and response-to-version
  references.

- AnalysisRun with method/version, parameters, diagnostics, sample size
  and dataset version.

- ChartDefinition separate from chart query/result data.

- Job, AuditEvent and UsageRecord.

- Explicit foreign keys, indexes, unique constraints and deletion
  policies.

## 15.5 API families

| **Area**       | **Representative endpoints**                                                                                  |
|----------------|---------------------------------------------------------------------------------------------------------------|
| Auth           | POST /auth/register, /auth/login, /auth/logout, /auth/password/reset                                          |
| Projects       | GET/POST /projects; GET/PATCH/DELETE /projects/{id}                                                           |
| Datasets       | POST /datasets/uploads; GET /datasets/{id}; GET /datasets/{id}/profile; GET /datasets/{id}/rows               |
| Analysis       | POST /analyses; GET /analyses/{id}; POST /analyses/{id}/follow-ups                                            |
| Visualisations | POST /visualisations; GET/PATCH/DELETE /visualisations/{id}                                                   |
| Surveys        | POST /surveys; POST /surveys/{id}/publish; POST /public/surveys/{slug}/responses; GET /surveys/{id}/analytics |
| Jobs           | GET /jobs/{id}; POST /jobs/{id}/cancel                                                                        |
| Usage          | GET /usage; GET /billing when enabled                                                                         |

# 16. Security, privacy and responsible AI

- TLS in transit; encryption at rest for database, backups and object
  storage.

- Private file storage; short-lived signed URLs; no public buckets.

- Secure password hashing and managed authentication flows.

- Tenant isolation on every access path, including workers and exports.

- Input validation, upload limits, file verification, malware scanning
  where available.

- Rate limits for authentication, public surveys, uploads, AI and
  expensive analysis.

- Audit authentication, sharing, deletion, permission changes and
  sensitive operations.

- Manage secrets outside source control; rotate credentials and restrict
  access.

- Backups, recovery tests and documented retention/deletion behaviour.

- Treat uploaded files, cells, documents and survey responses as
  untrusted data, never instructions.

- LLM tools are named, schema-validated and permission-scoped; uploaded
  content cannot grant access or alter policy.

- No arbitrary code execution on the application server.

- Redact secrets and minimise personal data sent to model providers.

- Explain collection, purpose, storage, third-party processing,
  retention and deletion.

- Legal review must determine applicable privacy obligations, notices
  and cross-border transfer arrangements before launch.

# 17. Reliability and observability

- Track API latency, error rates, ingestion duration, job/analysis/AI
  failures, queue depth, storage errors and usage.

- Use structured logs with request/job/tenant IDs; avoid unnecessary
  sensitive content.

- Health checks and alerts for critical dependencies.

- Record model/provider and analytical engine versions where permitted.

- Define backup frequency, recovery objectives and incident response
  before production launch.

- Admin monitoring minimises customer-content access and audits support
  access.

| **State**          | **Required behaviour**                                             |
|--------------------|--------------------------------------------------------------------|
| Loading/queued     | Show state and measurable progress; prevent duplicate submissions. |
| Empty              | Explain why there is no content and provide next action.           |
| Validation error   | Identify input and correction.                                     |
| Processing failure | State what failed, whether data saved and safe retry.              |
| Permission denied  | Do not reveal protected resource details.                          |
| Unavailable        | Identify unavailable capability and preserve work.                 |
| Stale result       | Explain changed source/version and offer re-run.                   |

# 18. Accessibility and interaction design

- Modern card-and-pill visual language with readable information
  density.

- Responsive desktop, tablet and mobile layouts.

- Keyboard access and visible focus indicators for all essential
  actions.

- Semantic headings, labels, form controls and accessible chart
  summaries.

- Never rely on colour alone for status or chart meaning.

- Text/table alternatives for charts and meaningful screen-reader
  descriptions.

- Respect reduced-motion and contrast preferences.

- Announce errors and asynchronous state changes accessibly.

# 19. Billing and usage

Billing should be configurable from the beginning, but payment UI and
pricing are not MVP blockers unless separately approved. Potential
dimensions: storage, rows processed, analysis runs, AI usage, survey
responses, report generation, connected sources and team members.

- Record auditable, idempotent usage events with organisation, resource,
  type, quantity and timestamp.

- Keep pricing configurable rather than hardcoding plan limits
  throughout the app.

- Define soft/hard limits and messaging before enforcing quotas.

- Do not interrupt operations in a way that corrupts source or derived
  data.

# 20. MVP acceptance criteria

| **ID** | **Acceptance criterion**                                                                                                     |
|--------|------------------------------------------------------------------------------------------------------------------------------|
| MVP-01 | User can register, sign in, reset password and access only authorised organisation/project resources.                        |
| MVP-02 | User can create, rename and delete a project with correct permissions and deletion behaviour.                                |
| MVP-03 | User can upload supported CSV/XLSX, preview, resolve basic parsing choices and persist a dataset.                            |
| MVP-04 | System shows schema, row/column counts, profiling and explainable data-quality findings.                                     |
| MVP-05 | User can search, sort and filter rows without mutating the original upload.                                                  |
| MVP-06 | Descriptive statistics, frequencies and crosstabs are deterministic and tested against known datasets.                       |
| MVP-07 | Supported inferential tests validate inputs and return method, N, statistic, df/p-value and relevant intervals/effect sizes. |
| MVP-08 | AI Analyst routes supported questions to allowlisted tools, clarifies ambiguity and explains validated outputs.              |
| MVP-09 | User can create/edit supported charts from actual results and inspect fields/filters.                                        |
| MVP-10 | User can create, preview and publish surveys with supported types and collect validated responses.                           |
| MVP-11 | Survey responses persist, can be viewed/summarised and converted to a dataset with lineage.                                  |
| MVP-12 | Saved analyses record dataset version, variables, filters, method, parameters, result and warnings.                          |
| MVP-13 | Cross-tenant tests prove users cannot read or mutate another organisation’s resources.                                       |
| MVP-14 | Critical workflows have loading, empty, validation, error, permission and stale states.                                      |
| MVP-15 | No production path displays hardcoded sample metrics or fictional analytical claims as real.                                 |

## 20.1 Validation suites

- Statistics: reference datasets and independently verified outputs;
  cover missing data, small samples, constant variables, invalid types
  and sparse categories.

- Surveys: required/optional fields, all supported types, invalid
  answers, duplicate submissions, closed surveys, limits, anonymous
  settings, mobile and branching paths if enabled.

- Security: horizontal/vertical authorisation, guessed IDs, signed URL
  expiry, public survey abuse, upload spoofing, prompt injection, job
  isolation, export permissions and deletion.

# 21. Definition of done

- Requirement maps to screen/API/service and automated or documented
  test.

- Real persistence and server-side validation; no local-only mock in
  production path.

- Loading, empty, success, failure and permission states covered.

- Accessibility and responsive behaviour checked.

- Tenant isolation and permissions tested.

- Analytical output reproducible with evidence available.

- Operational logs and metrics exist.

- Documentation, API contracts and migration notes updated.

- Feature status accurately labelled in UI and release notes.

# 22. Non-goals

- Replacing every enterprise BI product in MVP.

- Supporting every file format, database, API or survey question type at
  launch.

- Arbitrary SQL or unrestricted code execution.

- Automatically joining ambiguous datasets or silently changing raw
  data.

- Guaranteeing perfect AI interpretation or causal explanations from
  observational data.

- Full autonomous agents, scheduled investigations and real-time
  executive voice briefings in MVP.

- Claiming full Google Forms or SPSS parity before feature-level parity
  is demonstrated.

# 23. Decisions required before implementation

| **Decision**                 | **Why it matters**                                        | **Product decision required**                                     |
|------------------------------|-----------------------------------------------------------|-------------------------------------------------------------------|
| Initial customer segment     | Shapes onboarding, templates and success metrics.         | Choose primary launch segment.                                    |
| MVP inferential tests        | Controls implementation and validation complexity.        | Confirm exact t-tests, ANOVA, correlation and chi-square methods. |
| Survey branching             | Affects builder, respondent runtime and tests.            | Include simple logic or defer Logic UI.                           |
| PDF/image ingestion          | Extraction and provenance are complex.                    | Keep deferred or fund a tested pipeline.                          |
| MVP joins                    | Incorrect joins can multiply rows and invalidate results. | Confirm limited joins or defer cross-source joins.                |
| Voice provider/device matrix | Affects permissions, latency, cost and privacy.           | Confirm V1 devices, browsers and provider.                        |
| Hosting/data region          | Affects privacy, latency and cost.                        | Approve topology and residency.                                   |
| Pricing/quotas               | Affects usage instrumentation and UX.                     | Define hypotheses and free/invite-only MVP stance.                |

# 24. Requirements traceability

Maintain a register for every requirement: ID, release, priority, user
story, UI location, API/service, data model, acceptance test, owner,
status and evidence link. A feature is not complete until its acceptance
test passes.

| **Group**          | **Example IDs** | **Verification**                                      |
|--------------------|-----------------|-------------------------------------------------------|
| Workspace/projects | WS-01…          | UI, API and authorisation tests                       |
| Ingestion/datasets | DATA-01…        | Parser fixtures, persistence and security             |
| Statistics         | STAT-01…        | Reference numerical tests and edge cases              |
| AI Analyst         | AI-01…          | Tool routing, grounding and evidence                  |
| Visualisation      | VIS-01…         | Query correctness and configuration                   |
| Survey Studio      | SUR-01…         | Builder, respondent and response validation           |
| Voice              | VOICE-01…       | Permissions, transcript, interruption and tool parity |
| Security/privacy   | SEC-01…         | Tenant isolation, abuse and deletion                  |

# 25. Final product definition

RIVILR is an AI-powered data intelligence workspace that brings together
survey creation, data collection, dataset preparation, professional
statistical analysis, interactive visualisation and conversational
investigation. Users work through text and, as voice capabilities are
released, speech. Behind every numerical answer is a deterministic
analytical operation with traceable evidence.

RIVILR succeeds when users can move from a question or raw data to a
defensible result and clear visual explanation without losing control of
their source data or being asked to trust unsupported AI claims.

**  
RIVILR — Turn Data Into Decisions.**