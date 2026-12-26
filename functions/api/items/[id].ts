import { HttpError, json, param, readJson, type Handler } from '../../../server/http'
import { deleteImage, getItemRow, parseItemInput, toItem } from '../../../server/items'

export const onRequestPatch: Handler = async (ctx) => {
  const { request, env } = ctx
  const id = param(ctx, 'id')
  const before = await getItemRow(env, id)
  const fields: Record<string, unknown> = parseItemInput(await readJson(request), false)
  if (!Object.keys(fields).length) throw new HttpError(400, 'nothing to update')

  // moving an item back to the wishlist takes it out of its binder pocket
  if (fields.section === 'wishlist') Object.assign(fields, { binder_id: null, slot: null })
  fields.updated_at = Date.now()

  const columns = Object.keys(fields)
  await env.DB.prepare(`update items set ${columns.map((c, i) => `${c} = ?${i + 1}`).join(', ')} where id = ?${columns.length + 1}`)
    .bind(...Object.values(fields), id)
    .run()

  if ('image_key' in fields && fields.image_key !== before.image_key) await deleteImage(env, before.image_key)
  return json(toItem(await getItemRow(env, id)))
}

export const onRequestDelete: Handler = async (ctx) => {
  const row = await getItemRow(ctx.env, param(ctx, 'id'))
  await ctx.env.DB.prepare('delete from items where id = ?1').bind(row.id).run()
  await deleteImage(ctx.env, row.image_key)
  return json({ ok: true })
}
