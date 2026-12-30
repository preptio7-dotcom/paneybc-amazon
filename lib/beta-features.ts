export const BETA_FEATURE_KEYS = [
  'faq',
  'studentFeedback',
  'blog',
  'performanceAnalytics',
  'aiRecommendations',
  'homepageFeatureShowcase',
  'institutionalEnrollment',
] as const

export type BetaFeatureKey = (typeof BETA_FEATURE_KEYS)[number]
export type BetaFeatureVisibility = 'public' | 'beta'
export type BetaFeatureSettings = Record<BetaFeatureKey, BetaFeatureVisibility>

export const DEFAULT_BETA_FEATURE_SETTINGS: BetaFeatureSettings = {
  faq: 'beta',
  studentFeedback: 'beta',
  blog: 'beta',
  performanceAnalytics: 'public',
  aiRecommendations: 'beta',
  homepageFeatureShowcase: 'beta',
  institutionalEnrollment: 'beta',
}

function asRecord(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return value as Record<string, unknown>
}

export function normalizeBetaFeatureVisibility(value: unknown): BetaFeatureVisibility {
  return value === 'public' ? 'public' : 'beta'
}

export function extractBetaFeatureSettings(testSettings: unknown): BetaFeatureSettings {
  const source = asRecord(asRecord(testSettings).betaFeatures)
  const faqFallback = asRecord(asRecord(testSettings).faq).visibility
  const studentFeedbackFallback = asRecord(asRecord(testSettings).studentFeedback).visibility
  const blogFallback = asRecord(asRecord(testSettings).blog).visibility
  const performanceAnalyticsFallback =
    asRecord(asRecord(testSettings).performanceAnalytics).visibility ??
    asRecord(asRecord(testSettings).analytics).visibility
  const aiRecommendationsFallback =
    asRecord(asRecord(testSettings).aiRecommendations).visibility ??
    asRecord(asRecord(testSettings).recommendations).visibility
  const homepageFeatureShowcaseFallback =
    asRecord(asRecord(testSettings).homepageFeatureShowcase).visibility
  const institutionalEnrollmentFallback =
    asRecord(asRecord(testSettings).institutionalEnrollment).visibility ??
    asRecord(asRecord(testSettings).institutions).visibility

  return {
    faq: normalizeBetaFeatureVisibility(source.faq ?? faqFallback ?? DEFAULT_BETA_FEATURE_SETTINGS.faq),
    studentFeedback: normalizeBetaFeatureVisibility(
      source.studentFeedback ??
        studentFeedbackFallback ??
        DEFAULT_BETA_FEATURE_SETTINGS.studentFeedback
    ),
    blog: normalizeBetaFeatureVisibility(source.blog ?? blogFallback ?? DEFAULT_BETA_FEATURE_SETTINGS.blog),
    performanceAnalytics: normalizeBetaFeatureVisibility(
      source.performanceAnalytics ??
        performanceAnalyticsFallback ??
        DEFAULT_BETA_FEATURE_SETTINGS.performanceAnalytics
    ),
    aiRecommendations: normalizeBetaFeatureVisibility(
      source.aiRecommendations ?? aiRecommendationsFallback ?? DEFAULT_BETA_FEATURE_SETTINGS.aiRecommendations
    ),
    homepageFeatureShowcase: normalizeBetaFeatureVisibility(
      source.homepageFeatureShowcase ??
        homepageFeatureShowcaseFallback ??
        DEFAULT_BETA_FEATURE_SETTINGS.homepageFeatureShowcase
    ),
    institutionalEnrollment: normalizeBetaFeatureVisibility(
      source.institutionalEnrollment ??
        institutionalEnrollmentFallback ??
        DEFAULT_BETA_FEATURE_SETTINGS.institutionalEnrollment
    ),
  }
}

export function canAccessBetaFeature(visibility: BetaFeatureVisibility) {
  return visibility === 'public'
}
