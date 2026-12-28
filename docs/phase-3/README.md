# Phase 3 — Deterministic statistical engine

**Status:** Implemented in code; apply the Phase 3 Neon migration before using analysis with a live database.

## Delivered

- Deterministic calculation module independent of Gemini.
- Numeric descriptives: valid/missing N, sum, mean, median, mode, sample variance/SD, min/max, range, quartiles and IQR.
- Frequency tables with count, all-row percentage, valid percentage and cumulative valid percentage.
- Two-way crosstabs and chi-square independence with expected-count diagnostics and Cramér's V.
- One-sample, paired and Welch independent-samples t-tests with df, two-sided p-values, 95% confidence intervals and Cohen's d.
- One-way ANOVA with sums of squares, F statistic, df, p-value, eta-squared and group summaries.
- Pearson and Spearman correlation with coefficient, t approximation, df and p-value; Pearson Fisher-z confidence interval.
- Authenticated, organisation-scoped analysis APIs, saved analysis history and dataset-explorer interface.
- Each result records its exact dataset version, method, parameters, variables and engine version.

## Boundaries and assumptions

- Missing observations are excluded per method using complete observations for the selected variables; excluded counts are reported.
- Independent t-tests use Welch's method; equal variances are not assumed.
- ANOVA displays an assumption warning; formal residual-normality and homogeneity diagnostics are not yet implemented. Treat ANOVA as beta.
- Spearman p-values use a t approximation. Exact small-sample inference is not implemented.
- Chi-square warns when expected cell counts are below five; Fisher's exact test is not included.
- Regression, non-parametric group tests, multiple-comparison correction, data transformations and user-defined filters are deferred.
- Analysis is synchronous and limited to 25,000 rows. No background analysis worker is implemented.
- AI does not calculate or modify numerical results.

## Database setup

Apply neon/migrations/202612280003_phase3_analysis.sql after the Phase 1 and Phase 2 migrations.

## Verification

Run npm test, npm run typecheck, npm run lint and npm run build. Numerical fixtures cover descriptive statistics, frequency tables, crosstabs, chi-square, t-tests, ANOVA, correlation and invalid-input cases. Live API persistence and tenant isolation require configured Firebase/Neon credentials and the migration to be applied.
