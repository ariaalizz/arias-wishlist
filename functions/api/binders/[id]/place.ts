import { HttpError, json, param, readJson, type Handler } from '../../../../server/http'
import { assertBinder, firstFreeSlot, getItemRow, growPages, type ItemRow } from '../../../../server/items'

const MAX_SLOT = 9 * 200

// puts an item into a pocket. if the pocket is taken, the two items swap places.
export const onRequestPost: Handler = async (ctx) => {
  const { env } = ctx
  const binderId = param(ctx, 'id')
  await assertBinder(env, binderId)
  const body = await readJson<{ itemId?: unknown; slot?: unknown; from?: unknown }>(ctx.request)
  if (typeof body.itemId !== 'string') throw new HttpError(400, 'itemId is required')

  const item = await getItemRow(env, body.itemId)
  const slot = body.slot === undefined || body.slot === null ? await firstFreeSlot(env, binderId, body.from) : Number(body.slot)
  if (!Number.isInteger(slot) || slot < 0 || slot > MAX_SLOT) throw new HttpError(400, 'invalid slot')

  const occupant = await env.DB.prepare('select * from items where binder_id = ?1 and slot = ?2')
    .bind(binderId, slot)
    .first<ItemRow>()
  const now = Date.now()
  const statements = []

  if (occupant && occupant.id !== item.id) {
    // free the pocket first so the unique (binder_id, slot) index never sees two cards in it
    statements.push(env.DB.prepare('update items set slot = null, binder_id = null where id = ?1').bind(occupant.id))
  }
  statements.push(
    env.DB.prepare(
      "update items set binder_id = ?1, slot = ?2, section = 'collection', status = 'collected', updated_at = ?3 where id = ?4",
    ).bind(binderId, slot, now, item.id),
  )
  if (occupant && occupant.id !== item.id) {
    statements.push(
      env.DB.prepare('update items set binder_id = ?1, slot = ?2, updated_at = ?3 where id = ?4').bind(
        item.binder_id,
        item.binder_id === null ? null : item.slot,
        now,
        occupant.id,
      ),
    )
  }

  statements.push(growPages(env, binderId, slot))
  await env.DB.batch(statements)
  return json({ ok: true })
}

export const onRequestDelete: Handler = async (ctx) => {
  const body = await readJson<{ itemId?: unknown }>(ctx.request)
  if (typeof body.itemId !== 'string') throw new HttpError(400, 'itemId is required')
  await ctx.env.DB.prepare('update items set binder_id = null, slot = null, updated_at = ?1 where id = ?2 and binder_id = ?3')
    .bind(Date.now(), body.itemId, param(ctx, 'id'))
    .run()
  return json({ ok: true })
}
