import { json, readJson, type Handler } from '../../../server/http'
import { assertBinder, firstFreeSlot, getItemRow, growPages, parseItemInput, toItem } from '../../../server/items'

export const onRequestPost: Handler = async ({ request, env }) => {
  const body = await readJson(request)
  const fields: Record<string, unknown> = parseItemInput(body, true)
  const now = Date.now()
  const id = crypto.randomUUID()

  if (typeof body.binderId === 'string') {
    await assertBinder(env, body.binderId)
    Object.assign(fields, {
      section: 'collection',
      status: 'collected',
      binder_id: body.binderId,
      slot: await firstFreeSlot(env, body.binderId, body.from),
    })
  }

  Object.assign(fields, { id, created_at: now, updated_at: now })
  const columns = Object.keys(fields)
  await env.DB.batch([
    env.DB.prepare(`insert into items (${columns.join(', ')}) values (${columns.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...Object.values(fields)),
    ...(typeof fields.binder_id === 'string' ? [growPages(env, fields.binder_id, fields.slot as number)] : []),
  ])

  return json(toItem(await getItemRow(env, id)), { status: 201 })
}
