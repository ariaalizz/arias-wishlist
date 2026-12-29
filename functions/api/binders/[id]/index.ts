import { HttpError, json, param, readJson, type Handler } from '../../../../server/http'
import { assertBinder, parseBinderInput, toBinder, type BinderRow } from '../../../../server/items'

const PAGES_AFTER_REFLOW = `update binders set pages = max(1, coalesce((select max(slot) / binders.layout + 1 from items where items.binder_id = binders.id), 1)) where id = ?1`

export const onRequestPatch: Handler = async (ctx) => {
  const id = param(ctx, 'id')
  await assertBinder(ctx.env, id)
  const fields = parseBinderInput(await readJson(ctx.request), false)
  const columns = Object.keys(fields)
  if (!columns.length) throw new HttpError(400, 'nothing to update')

  await ctx.env.DB.batch([
    ctx.env.DB.prepare(`update binders set ${columns.map((c, i) => `${c} = ?${i + 1}`).join(', ')} where id = ?${columns.length + 1}`).bind(
      ...Object.values(fields),
      id,
    ),
    // switching between 4 and 9 pockets reflows the cards, so recount the pages they need
    ...('layout' in fields ? [ctx.env.DB.prepare(PAGES_AFTER_REFLOW).bind(id)] : []),
  ])
  const row = await ctx.env.DB.prepare('select * from binders where id = ?1').bind(id).first<BinderRow>()
  return json(toBinder(row!))
}

// cards stay in the collection, they just lose their pocket
export const onRequestDelete: Handler = async (ctx) => {
  const id = param(ctx, 'id')
  await assertBinder(ctx.env, id)
  await ctx.env.DB.batch([
    ctx.env.DB.prepare('update items set binder_id = null, slot = null where binder_id = ?1').bind(id),
    ctx.env.DB.prepare('delete from binders where id = ?1').bind(id),
  ])
  return json({ ok: true })
}
