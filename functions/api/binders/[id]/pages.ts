import { HttpError, json, param, readJson, type Handler } from '../../../../server/http'
import { assertBinder } from '../../../../server/items'

const MAX_PAGES = 200

async function pageFrom(ctx: Parameters<Handler>[0], pages: number) {
  const { page } = await readJson<{ page?: unknown }>(ctx.request)
  const n = Number(page)
  if (!Number.isInteger(n) || n < 0 || n >= pages) throw new HttpError(400, 'invalid page')
  return n
}

// slots are unique per binder, and sqlite checks that row by row, so shifting a run of slots
// in one update can collide with itself. park them on negative numbers first, then move them.
function shift(db: D1Database, binderId: string, from: number, by: number) {
  return [
    db.prepare('update items set slot = -slot - 1 where binder_id = ?1 and slot >= ?2').bind(binderId, from),
    db.prepare('update items set slot = -slot - 1 + ?2 where binder_id = ?1 and slot < 0').bind(binderId, by),
  ]
}

// inserts an empty page after `page`, pushing later pages back
export const onRequestPost: Handler = async (ctx) => {
  const binder = await assertBinder(ctx.env, param(ctx, 'id'))
  if (binder.pages >= MAX_PAGES) throw new HttpError(400, 'that binder is full')
  const page = await pageFrom(ctx, binder.pages)
  await ctx.env.DB.batch([
    ...shift(ctx.env.DB, binder.id, (page + 1) * binder.layout, binder.layout),
    ctx.env.DB.prepare('update binders set pages = pages + 1 where id = ?1').bind(binder.id),
  ])
  return json({ ok: true, page: page + 1 })
}

// removes an empty page and pulls the later pages forward
export const onRequestDelete: Handler = async (ctx) => {
  const binder = await assertBinder(ctx.env, param(ctx, 'id'))
  if (binder.pages <= 1) throw new HttpError(400, 'a binder needs at least one page')
  const page = await pageFrom(ctx, binder.pages)
  const start = page * binder.layout
  const taken = await ctx.env.DB.prepare('select count(*) as n from items where binder_id = ?1 and slot >= ?2 and slot < ?3')
    .bind(binder.id, start, start + binder.layout)
    .first<{ n: number }>()
  if (taken?.n) throw new HttpError(400, 'take the cards out of this page first')
  await ctx.env.DB.batch([
    ...shift(ctx.env.DB, binder.id, start + binder.layout, -binder.layout),
    ctx.env.DB.prepare('update binders set pages = pages - 1 where id = ?1').bind(binder.id),
  ])
  return json({ ok: true })
}
