import { HttpError, json, param, readJson, type Handler } from '../../../../server/http'
import { assertBinder, parseBinderInput, toBinder, type BinderRow } from '../../../../server/items'

export const onRequestPatch: Handler = async (ctx) => {
  const id = param(ctx, 'id')
  await assertBinder(ctx.env, id)
  const fields = parseBinderInput(await readJson(ctx.request), false)
  const columns = Object.keys(fields)
  if (!columns.length) throw new HttpError(400, 'nothing to update')

  const row = await ctx.env.DB.prepare(
    `update binders set ${columns.map((c, i) => `${c} = ?${i + 1}`).join(', ')} where id = ?${columns.length + 1} returning *`,
  )
    .bind(...Object.values(fields), id)
    .first<BinderRow>()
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
