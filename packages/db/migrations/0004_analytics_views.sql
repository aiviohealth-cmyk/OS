-- Materialized Views for PLG Metrics Dashboards
-- Source of truth for activation rate, TTF, self-serve share, funnel analysis, cohort retention

-- 1. Daily Activation Rate by Tenant
-- Definition: (signups with billing_submitted in 0-30 days) / total signups per day
DO $$ BEGIN
CREATE MATERIALIZED VIEW mv_activation_rate_daily AS
SELECT
  DATE(u.created_at) as signup_date,
  t.id as tenant_id,
  t.name as tenant_name,
  t.bundesland as region,
  COUNT(DISTINCT u.id) as total_signups,
  COUNT(DISTINCT CASE
    WHEN te_billing.id IS NOT NULL
    AND EXTRACT(DAY FROM te_billing.occurred_at - u.created_at) BETWEEN 0 AND 30
    THEN u.id
  END) as activated_count,
  ROUND(100.0 * COUNT(DISTINCT CASE
    WHEN te_billing.id IS NOT NULL
    AND EXTRACT(DAY FROM te_billing.occurred_at - u.created_at) BETWEEN 0 AND 30
    THEN u.id
  END) / NULLIF(COUNT(DISTINCT u.id), 0), 2) as activation_rate_pct,
  NOW() as refreshed_at
FROM users u
LEFT JOIN tenants t ON u.tenant_id = t.id
LEFT JOIN tracking_events te_billing ON u.tenant_id = te_billing.tenant_id
  AND u.id = te_billing.user_id
  AND te_billing.event_type = 'feature.billing_submitted'
WHERE u.active = true AND t.active = true
GROUP BY DATE(u.created_at), t.id, t.name, t.bundesland
ORDER BY signup_date DESC, activation_rate_pct DESC;
EXCEPTION WHEN others THEN null;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_activation_rate_daily_signup_date_idx ON mv_activation_rate_daily(signup_date);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_activation_rate_daily_tenant_id_idx ON mv_activation_rate_daily(tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_activation_rate_daily_region_idx ON mv_activation_rate_daily(region);

-- 2. Time-to-First-Billing Distribution
-- Calculate P50, P75, P90 days from signup to billing_submitted by tenant
DO $$ BEGIN
CREATE MATERIALIZED VIEW mv_ttf_distribution_daily AS
SELECT
  DATE(u.created_at) as signup_date,
  t.id as tenant_id,
  t.name as tenant_name,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY EXTRACT(DAY FROM te_billing.occurred_at - u.created_at)) as ttf_p50_days,
  PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY EXTRACT(DAY FROM te_billing.occurred_at - u.created_at)) as ttf_p75_days,
  PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY EXTRACT(DAY FROM te_billing.occurred_at - u.created_at)) as ttf_p90_days,
  COUNT(DISTINCT CASE WHEN te_billing.id IS NOT NULL THEN u.id END) as users_with_billing,
  COUNT(DISTINCT u.id) as total_users,
  NOW() as refreshed_at
FROM users u
LEFT JOIN tenants t ON u.tenant_id = t.id
LEFT JOIN tracking_events te_billing ON u.tenant_id = te_billing.tenant_id
  AND u.id = te_billing.user_id
  AND te_billing.event_type = 'feature.billing_submitted'
WHERE u.active = true AND t.active = true
GROUP BY DATE(u.created_at), t.id, t.name
ORDER BY signup_date DESC;
EXCEPTION WHEN others THEN null;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_ttf_distribution_daily_signup_date_idx ON mv_ttf_distribution_daily(signup_date);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_ttf_distribution_daily_tenant_id_idx ON mv_ttf_distribution_daily(tenant_id);

-- 3. Self-Serve Share (signups with zero human touchpoints)
-- Definition: signups where no user.support_ticket_opened before billing_submitted
DO $$ BEGIN
CREATE MATERIALIZED VIEW mv_self_serve_share_daily AS
SELECT
  DATE(u.created_at) as signup_date,
  t.id as tenant_id,
  t.name as tenant_name,
  COUNT(DISTINCT u.id) as total_signups,
  COUNT(DISTINCT CASE
    WHEN te_billing.id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM tracking_events te_support
      WHERE te_support.tenant_id = u.tenant_id
      AND te_support.user_id = u.id
      AND te_support.event_type = 'user.support_ticket_opened'
      AND te_support.occurred_at <= te_billing.occurred_at
    )
    THEN u.id
  END) as self_serve_count,
  ROUND(100.0 * COUNT(DISTINCT CASE
    WHEN te_billing.id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM tracking_events te_support
      WHERE te_support.tenant_id = u.tenant_id
      AND te_support.user_id = u.id
      AND te_support.event_type = 'user.support_ticket_opened'
      AND te_support.occurred_at <= te_billing.occurred_at
    )
    THEN u.id
  END) / NULLIF(COUNT(DISTINCT u.id), 0), 2) as self_serve_pct,
  NOW() as refreshed_at
FROM users u
LEFT JOIN tenants t ON u.tenant_id = t.id
LEFT JOIN tracking_events te_billing ON u.tenant_id = te_billing.tenant_id
  AND u.id = te_billing.user_id
  AND te_billing.event_type = 'feature.billing_submitted'
WHERE u.active = true AND t.active = true
GROUP BY DATE(u.created_at), t.id, t.name
ORDER BY signup_date DESC;
EXCEPTION WHEN others THEN null;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_self_serve_share_daily_signup_date_idx ON mv_self_serve_share_daily(signup_date);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_self_serve_share_daily_tenant_id_idx ON mv_self_serve_share_daily(tenant_id);

-- 4. Churn Rate (30+ days inactive)
-- Definition: tenants with no events in last 30 days, but had at least one event before
DO $$ BEGIN
CREATE MATERIALIZED VIEW mv_churn_rate_daily AS
SELECT
  DATE(NOW()) as date,
  t.id as tenant_id,
  t.name as tenant_name,
  COUNT(DISTINCT t.id) as total_active_tenants,
  COUNT(DISTINCT CASE
    WHEN te_recent.id IS NULL
    AND te_any.id IS NOT NULL
    THEN t.id
  END) as churned_count,
  ROUND(100.0 * COUNT(DISTINCT CASE
    WHEN te_recent.id IS NULL
    AND te_any.id IS NOT NULL
    THEN t.id
  END) / NULLIF(COUNT(DISTINCT t.id), 0), 2) as churn_rate_pct,
  NOW() as refreshed_at
FROM tenants t
LEFT JOIN tracking_events te_recent ON t.id = te_recent.tenant_id
  AND te_recent.occurred_at > NOW() - INTERVAL '30 days'
LEFT JOIN tracking_events te_any ON t.id = te_any.tenant_id
  AND te_any.occurred_at <= NOW() - INTERVAL '30 days'
WHERE t.active = true
GROUP BY t.id, t.name;
EXCEPTION WHEN others THEN null;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_churn_rate_daily_tenant_id_idx ON mv_churn_rate_daily(tenant_id);

-- 5. Funnel Stage Counts (signup → trial → onboarding → activation)
-- Count of users at each funnel stage by signup cohort
DO $$ BEGIN
CREATE MATERIALIZED VIEW mv_funnel_stage_counts_daily AS
WITH signup_cohorts AS (
  SELECT DISTINCT
    DATE(u.created_at) as signup_date,
    u.tenant_id,
    u.id as user_id,
    -- Stage detection: reached each stage if event exists
    CASE WHEN te_trial.id IS NOT NULL THEN 1 ELSE 0 END as reached_trial,
    CASE WHEN te_onboard.id IS NOT NULL THEN 1 ELSE 0 END as reached_onboarding,
    CASE WHEN te_billing.id IS NOT NULL THEN 1 ELSE 0 END as reached_activation
  FROM users u
  LEFT JOIN tracking_events te_trial ON u.id = te_trial.user_id
    AND u.tenant_id = te_trial.tenant_id
    AND te_trial.event_type = 'trial.activated'
  LEFT JOIN tracking_events te_onboard ON u.id = te_onboard.user_id
    AND u.tenant_id = te_onboard.tenant_id
    AND te_onboard.event_type = 'onboarding.wizard_started'
  LEFT JOIN tracking_events te_billing ON u.id = te_billing.user_id
    AND u.tenant_id = te_billing.tenant_id
    AND te_billing.event_type = 'feature.billing_submitted'
  WHERE u.active = true
)
SELECT
  signup_date,
  tenant_id,
  COUNT(DISTINCT user_id) as signup_count,
  SUM(reached_trial) as trial_count,
  SUM(reached_onboarding) as onboarding_count,
  SUM(reached_activation) as activation_count,
  ROUND(100.0 * SUM(reached_trial) / NULLIF(COUNT(DISTINCT user_id), 0), 2) as trial_conv_pct,
  ROUND(100.0 * SUM(reached_onboarding) / NULLIF(SUM(reached_trial), 0), 2) as onboarding_conv_pct,
  ROUND(100.0 * SUM(reached_activation) / NULLIF(SUM(reached_onboarding), 0), 2) as activation_conv_pct,
  NOW() as refreshed_at
FROM signup_cohorts
GROUP BY signup_date, tenant_id
ORDER BY signup_date DESC;
EXCEPTION WHEN others THEN null;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_funnel_stage_counts_daily_signup_date_idx ON mv_funnel_stage_counts_daily(signup_date);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_funnel_stage_counts_daily_tenant_id_idx ON mv_funnel_stage_counts_daily(tenant_id);

-- 6. Weekly Cohort Retention (week-of-signup cohort retention curve)
-- Days active in weeks 0-8 post-signup per cohort
DO $$ BEGIN
CREATE MATERIALIZED VIEW mv_cohort_retention_weekly AS
WITH signup_cohorts AS (
  SELECT
    DATE_TRUNC('week', u.created_at)::DATE as cohort_week,
    u.tenant_id,
    u.id as user_id,
    u.created_at as signup_at
  FROM users u
  WHERE u.active = true
),
event_weeks AS (
  SELECT
    sc.cohort_week,
    sc.tenant_id,
    sc.user_id,
    FLOOR(EXTRACT(DAY FROM te.occurred_at - sc.signup_at) / 7) as week_number
  FROM signup_cohorts sc
  LEFT JOIN tracking_events te ON sc.user_id = te.user_id
    AND sc.tenant_id = te.tenant_id
  WHERE te.occurred_at IS NULL OR (te.occurred_at >= sc.signup_at AND EXTRACT(DAY FROM te.occurred_at - sc.signup_at) < 56)
)
SELECT
  cohort_week,
  tenant_id,
  COUNT(DISTINCT user_id) as cohort_size,
  COUNT(DISTINCT CASE WHEN week_number IS NOT NULL THEN user_id END) as week_0_active,
  COUNT(DISTINCT CASE WHEN week_number >= 1 THEN user_id END) as week_1_active,
  COUNT(DISTINCT CASE WHEN week_number >= 2 THEN user_id END) as week_2_active,
  COUNT(DISTINCT CASE WHEN week_number >= 4 THEN user_id END) as week_4_active,
  COUNT(DISTINCT CASE WHEN week_number >= 8 THEN user_id END) as week_8_active,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN week_number >= 1 THEN user_id END) / NULLIF(COUNT(DISTINCT user_id), 0), 2) as week_1_retention_pct,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN week_number >= 4 THEN user_id END) / NULLIF(COUNT(DISTINCT user_id), 0), 2) as week_4_retention_pct,
  NOW() as refreshed_at
FROM event_weeks
GROUP BY cohort_week, tenant_id
ORDER BY cohort_week DESC;
EXCEPTION WHEN others THEN null;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_cohort_retention_weekly_cohort_week_idx ON mv_cohort_retention_weekly(cohort_week);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS mv_cohort_retention_weekly_tenant_id_idx ON mv_cohort_retention_weekly(tenant_id);

-- Grant read access for analytics queries (non-sensitive aggregates only)
GRANT SELECT ON mv_activation_rate_daily TO PUBLIC;
GRANT SELECT ON mv_ttf_distribution_daily TO PUBLIC;
GRANT SELECT ON mv_self_serve_share_daily TO PUBLIC;
GRANT SELECT ON mv_churn_rate_daily TO PUBLIC;
GRANT SELECT ON mv_funnel_stage_counts_daily TO PUBLIC;
GRANT SELECT ON mv_cohort_retention_weekly TO PUBLIC;

-- Refresh strategy: materialized views should be refreshed daily
-- Schedule: CREATE TABLE IF NOT EXISTS refresh_log (view_name TEXT, last_refreshed_at TIMESTAMP);
-- Via cron job: REFRESH MATERIALIZED VIEW CONCURRENTLY mv_activation_rate_daily; etc.