/**
 * Request and response types for the Leadsets API v1.
 *
 * Response objects are plain JSON from the API. Every response also carries a
 * non-enumerable `lastResponse` with the HTTP status, headers and rate-limit info.
 */

// ---- Vocabularies --------------------------------------------------------------------------

export type Seniority = 'c_level' | 'vp' | 'head' | 'director' | 'manager' | 'ic'
export type PersonFunction = 'revenue' | 'marketing' | 'engineering' | 'product' | 'ops' | 'finance' | 'hr'
export type Plan = 'free' | 'solo' | 'pro' | 'team' | 'max'
/** Status of an email attached to a person. Invalid emails are never returned. */
export type EmailStatus = 'verified' | 'catch_all' | 'unknown'
/** Status from `emails.verify`. */
export type VerificationStatus = 'verified' | 'catch_all' | 'unknown' | 'invalid'

/** A value or a list of values. */
export type OneOrMany<T> = T | T[]

// ---- Shared response parts -----------------------------------------------------------------

/** When a field was last seen and how confident we are in it. */
export interface FieldSource {
  seen_at: string | null
  confidence: number | null
}

export interface Location {
  country: string | null
  region: string | null
  city: string | null
}

/**
 * What this call counted and what is left. Which keys appear depends on the endpoint and
 * the plan: paid plans get the eight-hour and weekly meters, Free gets the one-time balances,
 * scrape endpoints get scrape units.
 */
export interface Usage {
  search_records_counted?: number
  search_records_left_8h?: number
  search_requests_left_8h?: number
  search_records_left_week?: number
  free_search_records_left?: number
  enrich_records_counted?: number
  enrich_records_left_8h?: number
  enrich_requests_left_8h?: number
  enrich_records_left_week?: number
  free_enrich_records_left?: number
  free_calls_left?: number
  scrape_units_counted?: number
  /** Scrape units available now: included left plus purchased left. */
  scrape_units_left?: number
  /** Included scrape units left (used first). */
  scrape_included_left?: number
  /** The plan's included scrape units: Free 50 for life, paid plans per billing month. */
  scrape_included?: number
  /** When paid included units start again (ISO 8601). `null` on Free. */
  scrape_included_resets_at?: string | null
  /** Scrape units left from purchased packs (paid plans). */
  scrape_purchased_left?: number
  /** Paid plans: length of the rolling window behind the `*_window` numbers, in hours (8). */
  /** True when limits could not be checked for this call. */
  degraded?: boolean
  /** Paid plans: the limits behind the `*_left_*` numbers, e.g. `search_records_8h`, `concurrent_searches`. */
  limits?: Record<string, number>
  /** Paid plans: when the oldest usage leaves each window (ISO 8601), e.g. `search_8h`, `search_week`. */
  resets_at?: Record<string, string | null>
  [key: string]: number | boolean | string | null | Record<string, number> | Record<string, string | null> | undefined
}

/** Rate-limit headers of a response, parsed. `null` when the header was absent. */
export interface RateLimitInfo {
  /** `X-Leadsets-Records-Remaining`: records left in this kind's eight-hour window. */
  recordsRemaining: number | null
  /** `X-Leadsets-Requests-Remaining`: requests left in this kind's eight-hour window. */
  requestsRemaining: number | null
  /** `X-Leadsets-Weekly-Remaining`: records left in this kind's weekly window. */
  weeklyRemaining: number | null
  /** `X-Leadsets-Free-Remaining`: Free plan only, free records left. */
  freeRemaining: number | null
  /** `Retry-After` in seconds. */
  retryAfter: number | null
}

/** HTTP details of a response. Available as the non-enumerable `lastResponse` on every result. */
export interface ResponseMeta {
  status: number
  headers: Headers
  requestId: string | null
  /** The Idempotency-Key that was sent, if any. */
  idempotencyKey: string | null
  /** True when the API replayed a stored result for this Idempotency-Key (nothing was counted again). */
  idempotentReplayed: boolean
  rateLimit: RateLimitInfo
  /** How many HTTP attempts the call took (1 = no retries). */
  attempts: number
}

export interface APIResponse {
  /** Quote it to support: we can see exactly what happened. */
  request_id: string
  usage: Usage
  /** HTTP status, headers and rate-limit info. Not serialized by JSON.stringify. */
  readonly lastResponse: ResponseMeta
}

// ---- People --------------------------------------------------------------------------------

export interface Email {
  address: string
  status: EmailStatus
  type: 'business' | 'personal' | string
  confidence: number
  checked_at: string | null
  mx_provider: string | null
}

export interface PersonCompany {
  company_id: string | null
  name: string | null
  domain: string | null
  /** The domain the company's work emails use, when known. */
  email_domain?: string | null
  industry: string | null
  employees: number | null
  employee_range: string | null
}

export interface Person {
  person_id: string
  full_name: string | null
  first_name: string | null
  last_name: string | null
  title: string | null
  /** LinkedIn headline, when known. */
  headline?: string | null
  seniority: Seniority | null
  /** Finer-grained seniority, e.g. "founder" or "senior". */
  seniority_detail: string | null
  function: PersonFunction | null
  /** Finer-grained function, e.g. "sales" or "revops". */
  function_detail: string | null
  linkedin_url: string | null
  location: Location
  /** Absent when left out with `include_company: false`. */
  company?: PersonCompany | null
  /** On `people.search`, present only with `include_emails` or `has_verified_email`. */
  email?: Email | null
  /** Present on `people.enrich` with `include_personal_email`. */
  personal_email?: Email | null
  /** Which filters this record matched (search results only). */
  match_reasons?: string[]
  /** With `priorities`: which priority found this person (1 for the first group). */
  priority?: number
  refreshed_at: string | null
  confirmed_at: string | null
  stale_after_at: string | null
  stale: boolean
  /** Source, last-seen date and confidence for every field that has a value. */
  sources: Record<string, FieldSource>
}

/** One group of titles for `PeopleSearchParams.priorities`, best first. */
export interface PeoplePriority {
  /** Titles for this priority, fuzzy-matched like `title`. */
  title: OneOrMany<string>
  /** Titles that rule a person out of this priority, e.g. ["assistant", "intern"]. */
  exclude_title?: OneOrMany<string>
  /** Replaces the top-level `seniority` for this priority. */
  seniority?: OneOrMany<Seniority>
  /** Replaces the top-level `function` for this priority. */
  function?: OneOrMany<PersonFunction>
  /** Replaces the top-level `country` for this priority. */
  country?: OneOrMany<string>
  /** Also match these titles against the LinkedIn headline. */
  match_headline?: boolean
}

export interface PeopleSearchParams {
  /** Job titles. Fuzzy-matched: "VP Sales" also finds "Vice President, Sales". */
  title?: OneOrMany<string>
  /** Also match title words against the LinkedIn headline. */
  match_headline?: boolean
  seniority?: OneOrMany<Seniority>
  function?: OneOrMany<PersonFunction>
  /** Only people at these companies (domains). */
  company_domain?: OneOrMany<string>
  /** With `priorities`: the company by its LinkedIn page, instead of `company_domain`. */
  company_linkedin_url?: string
  /** What their company does, e.g. ["clay", "gtm engineering"]: whole words in its name, description and specialties. */
  company_keywords?: OneOrMany<string>
  /** Leave out people whose company mentions any of these. */
  exclude_company_keywords?: OneOrMany<string>
  /**
   * Best contacts at ONE company (one `company_domain` or `company_linkedin_url`): 1–10 groups of
   * titles, best first. Results fill from the first group, never repeat a person and carry
   * `priority`. `limit` 1–25 (default 5); no cursor, no top-level `title`.
   */
  priorities?: PeoplePriority[]
  /** Company headcount range, e.g. "50-200", "1000+" or "<50". */
  employees?: string
  /** Leadsets industry slugs, e.g. "saas". */
  industry?: OneOrMany<string>
  /** ISO 3166-1 alpha-2 country codes, e.g. "US". */
  country?: OneOrMany<string>
  /** Only people with a verified work email. */
  has_verified_email?: boolean
  /** Company details on each person (default true): the company is one more search record per person. */
  include_company?: boolean
  /** The work email on each person when one is found (default false, on with `has_verified_email`): 1 enrichment record each. */
  include_emails?: boolean
  /** Only records refreshed within this many days. */
  max_age_days?: number
  /** Leave out records flagged stale. */
  exclude_stale?: boolean
  /** 1–100. Default 25. Free plan: at most 10. */
  limit?: number
  /** `next_cursor` from the previous page. */
  cursor?: string
  /** Optional: the request in plain language, kept with your request log. */
  prompt?: string
}

export interface PeopleSearchResponse extends APIResponse {
  items: Person[]
  next_cursor: string | null
  /** With `priorities`: the company that was matched, or null when none is on file. */
  company?: {
    company_id: string | null
    name: string | null
    domain: string | null
    email_domain: string | null
    linkedin_url: string | null
  } | null
  /** What was left out when records ran short, or (with `priorities`) that no company is on file. */
  note?: string
}

/** `people.count` / `companies.count`: how many records match. Uses no records. */
export interface CountResponse extends APIResponse {
  count: number
  /** True when counting stopped at 10,000: there are at least `count` matches. */
  count_capped: boolean
}

export interface PersonEnrichParams {
  /** LinkedIn profile URL (strongest identifier). */
  linkedin_url?: string
  /** A known work email. */
  email?: string
  /** Full name; use with `company_domain`. */
  full_name?: string
  first_name?: string
  last_name?: string
  /** Company domain; use with a name. */
  company_domain?: string
  /** Also return a personal email when there is one (paid plans). */
  include_personal_email?: boolean
  prompt?: string
}

export interface PersonEnrichResponse extends APIResponse {
  person: Person
  matched_by: 'linkedin_url' | 'email' | 'name_and_domain'
  /** Why a requested personal email was left out. */
  personal_email_note?: string
}

// ---- Companies -----------------------------------------------------------------------------

export interface Company {
  company_id: string
  name: string | null
  domain: string | null
  /** The domain its work emails use, when known (may differ from `domain`). */
  email_domain?: string | null
  linkedin_url: string | null
  industry: string | null
  naics: string | null
  employees: number | null
  employee_range: string | null
  revenue_range: string | null
  location: Location
  founded_year: number | null
  description: string | null
  technologies: string[]
  /** What the company says it does (LinkedIn specialties). */
  specialties?: string[]
  match_reasons?: string[]
  refreshed_at: string | null
  confirmed_at: string | null
  stale_after_at: string | null
  stale: boolean
  sources: Record<string, FieldSource>
}

export interface CompaniesSearchParams {
  /** What the company does, e.g. ["lead generation", "appointment setting"]: whole words in its name, description and specialties; any matches. */
  keywords?: OneOrMany<string>
  /** Leave out companies that mention any of these, e.g. ["pottery"]. */
  exclude_keywords?: OneOrMany<string>
  industry?: OneOrMany<string>
  /** Headcount range, e.g. "50-200" or "1000+". */
  employees?: string
  country?: OneOrMany<string>
  /** Technologies the company uses, e.g. "hubspot". Matches any. */
  technology?: OneOrMany<string>
  /** Only these domains (website or email domain). */
  domain?: OneOrMany<string>
  max_age_days?: number
  exclude_stale?: boolean
  /** 1–100. Default 25. Free plan: at most 10. */
  limit?: number
  cursor?: string
  prompt?: string
}

export interface CompaniesSearchResponse extends APIResponse {
  items: Company[]
  next_cursor: string | null
}

export interface CompanyEnrichParams {
  /** Company domain or website URL, e.g. "example.com". */
  domain?: string
  /** LinkedIn company page URL. */
  linkedin_url?: string
  prompt?: string
}

export interface CompanyEnrichResponse extends APIResponse {
  company: Company
}

// ---- Emails --------------------------------------------------------------------------------

export interface EmailVerifyParams {
  /** One email to verify. */
  email?: string
  /** Up to 100 emails to verify. */
  emails?: string[]
}

export interface EmailVerification {
  email: string
  /** `null` when the email was not checked (see `reason`); nothing was counted for it. */
  status: VerificationStatus | null
  confidence: number | null
  checked_at: string | null
  mx_provider: string | null
  /** Why the email was not checked, e.g. "not_checked: limit reached". */
  reason?: string
}

export interface EmailVerifySummary {
  verified: number
  catch_all: number
  unknown: number
  invalid: number
  not_checked: number
}

export interface EmailVerifyResponse extends APIResponse {
  results: EmailVerification[]
  summary: EmailVerifySummary
}

// ---- Scrape --------------------------------------------------------------------------------

export interface ScrapeParams {
  /** Company domain, e.g. "example.com". */
  domain?: string
  /** A specific page to start from (overrides domain). */
  url?: string
  /** Pages to read, 1–10. 1 scrape unit per page read. */
  max_pages?: number
}

/** `scrape.jobs` takes the company website only. */
export interface ScrapeJobsParams {
  /** The company website, e.g. "example.com" or "https://example.com". */
  domain: string
  /** Open roles to return at most, 1–500. Default 25. 1 scrape unit per role returned; once this many are found, no more pages are read. */
  limit?: number
  /** Pages to read across every source (careers page, job board, LinkedIn), 1–10. Default 3. Not charged. */
  max_pages?: number
}

export interface ScrapedPage {
  url: string
  title: string | null
  description: string | null
  /** Page text as Markdown, truncated. */
  text: string
}

export interface ScrapeCompanyResponse extends APIResponse {
  domain: string
  url: string
  name: string | null
  description: string | null
  headings: string[]
  /** e.g. pricing, about, customers, careers, contact, blog, docs, product, login, signup. */
  key_links: Record<string, string>
  /** e.g. linkedin, x, github, youtube, facebook, instagram. */
  social: Record<string, string>
  pages: ScrapedPage[]
  units_used: number
  scraped_at: string
}

export interface Job {
  title: string
  url: string
  location: string | null
  team: string | null
  posted: string | null
  /** Where the role is listed: "greenhouse", "lever", "ashby", "workable", "recruitee", "smartrecruiters", "bamboohr", "site" or "linkedin". */
  source: string
  found_on: string
}

export interface ScrapeJobsResponse extends APIResponse {
  domain: string
  /** The company name searched on LinkedIn. */
  company: string
  /** Null when no careers page could be read (roles may still come from LinkedIn). */
  careers_url: string | null
  /** Which sources were read. */
  sources: { careers_page: boolean; job_board: boolean; linkedin: boolean }
  jobs: Job[]
  count: number
  /** True when `limit` cut the list short: more roles were found, or more pages were left unread. */
  limited: boolean
  /** Scrape units counted: the roles returned. */
  units_used: number
  /** Pages read to find them (not charged). */
  pages_read: number
  scraped_at: string
}

// ---- Async jobs ----------------------------------------------------------------------------

export interface AsyncJob extends APIResponse {
  id: string
  status: string
  [key: string]: unknown
}

// ---- Usage ---------------------------------------------------------------------------------

/** `[used, limit]`. */
export type Meter = [number, number]

/** One kind's rolling 8-hour window (`_8h`) and weekly meters, as `[used, limit]`. */
export interface WindowMeters {
  records_8h: Meter
  requests_8h: Meter
  records_week: Meter
  /** Records left in the rolling window. */
  records_left_8h?: number
  /** Requests left in the rolling window. */
  requests_left_8h?: number
  /** Records left this week. */
  records_left_week?: number
  /** When the oldest usage leaves the rolling window (ISO 8601). */
  resets_at: string | null
  week_resets_at: string | null
}

export interface Unavailable {
  unavailable: true
}

export interface FreeMeters {
  search_records: Meter
  enrich_records: Meter
  data_calls: Meter
  search_per_call: number
  note: string
}

export interface UsageResponse extends APIResponse {
  /** The plan family. */
  plan: Plan
  /**
   * The exact plan configuration the limits come from: `free`, `solo_v2`, `pro_v2`, `max_level_1_v2` to
   * `max_level_4_v2`, or a `legacy_*` tier for plans bought before 2027-01-01.
   */
  plan_tier?: string
  /** Length of the rolling usage window, in hours (8). */
  /** Free plan: one-time balances. */
  free?: FreeMeters
  /** Paid plans: enrichment windows. */
  enrich?: WindowMeters | Unavailable
  /** Paid plans: search windows. */
  search?: WindowMeters | Unavailable
  /** Plans with a weekly personal email cap. */
  personal_emails_week?: Meter | Unavailable
  /** `[running, limit]`. `running` is null when it could not be read. */
  concurrent_searches: [number | null, number]
  /** Every scrape unit available now: `scrape_included_left` plus `scrape_purchased_left`. */
  scrape_units: number
  /** Always true: every plan includes scrape units. */
  scraping: boolean
  /** Included scrape units left. Used before purchased units. */
  scrape_included_left?: number
  /** The plan's included scrape units: Free 50 for life; Solo 500, Pro 2,500, Max 10,000 to 40,000 a month. */
  scrape_included?: number
  /** `lifetime` on Free, `billing_month` on paid plans. */
  scrape_included_period?: 'lifetime' | 'billing_month'
  /** When paid included units start again (ISO 8601). `null` on Free or when the billing period isn't known. */
  scrape_included_resets_at?: string | null
  /** Scrape units left from purchased packs (paid plans only; packs don't renew). */
  scrape_purchased_left?: number
}
