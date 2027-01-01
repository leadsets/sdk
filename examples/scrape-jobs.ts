// Open roles from a company's careers page, job board and LinkedIn: a hiring signal. Uses scrape units, included on every plan.
// Run: LEADSETS_API_KEY=ls_live_… npx tsx examples/scrape-jobs.ts
import { Leadsets, ScrapeUnitsExhaustedError } from '@leadsetsai/sdk'

const ls = new Leadsets()

try {
  const res = await ls.scrape.jobs({ domain: 'example.com', max_pages: 3 })
  console.log(`${res.count} open roles at ${res.company} (careers page: ${res.careers_url ?? 'none found'})`)
  for (const job of res.jobs) console.log(`- [${job.source}] ${job.title} (${job.location ?? 'no location'})`)
  console.log('scrape units left:', res.usage.scrape_units_left)
} catch (err) {
  if (err instanceof ScrapeUnitsExhaustedError) {
    // Paid plans: included units start again at resetsAt, or add a pack in Billing. Free: the 50 units are used up.
    console.log(
      'No scrape units left.',
      err.resetsAt ? `Included units start again at ${err.resetsAt}.` : 'See plans and packs in Billing.',
    )
  } else throw err
}
