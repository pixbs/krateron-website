import 'server-only'

import type { PayloadRequest } from 'payload'

import { dayOf, KEEP_DAYS } from '@/collections/Forms'
import { SENDER_WINDOW } from '@/collections/Senders'

const DAY = 24 * 60 * 60 * 1000

// An answer is kept as many days as its form says, and a sender's row no longer than the limit needs it, though a
// send clears it sooner.
export async function cleanup(req: PayloadRequest) {
  const now = Date.now()
  const { docs: forms } = await req.payload.find({
    collection: 'forms',
    depth: 0,
    fallbackLocale: false,
    overrideAccess: true,
    pagination: false,
    req,
    select: { anonymous: true, keepDays: true },
  })
  let submissions = 0
  for (const { id, anonymous, keepDays } of forms) {
    const days = keepDays ?? (anonymous ? null : KEEP_DAYS)
    if (days === null) continue
    const { docs } = await req.payload.delete({
      collection: 'form-submissions',
      depth: 0,
      overrideAccess: true,
      req,
      where: { form: { equals: id }, day: { less_than: dayOf(now - days * DAY) } },
    })
    submissions += docs.length
  }
  const { docs: senders } = await req.payload.delete({
    collection: 'senders',
    depth: 0,
    overrideAccess: true,
    req,
    where: { createdAt: { less_than: new Date(now - SENDER_WINDOW).toISOString() } },
  })
  return { submissions, senders: senders.length }
}

// The hosting keeps its logs an hour, so a failed run is mailed to Site's address; its error stays on the job.
export async function cleanupFailed(req: PayloadRequest, job: number | string) {
  const { email } = await req.payload.findGlobal({
    slug: 'site',
    depth: 0,
    draft: false,
    fallbackLocale: false,
    locale: 'en',
    overrideAccess: true,
    req,
    select: { email: true },
  })
  if (!email) return
  await req.payload.sendEmail({
    to: email,
    subject: 'The daily cleanup failed',
    text: `The cleanup did not delete what is past its time. Its error is on job ${job} in the database; the next run tries again.`,
  })
}
