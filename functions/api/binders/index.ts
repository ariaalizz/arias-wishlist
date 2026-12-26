import { json, readJson, type Handler } from '../../../server/http'
import { parseBinderInput, toBinder, type BinderRow } from '../../../server/items'

export const onRequestPost: Handler = async ({ request, env }) => {
  const fields = parseBinderInput(await readJson(request), true)
  const row = await env.DB.prepare('insert into binders (id, name, layout, created_at) values (?1, ?2, ?3, ?4) returning *')
    .bind(crypto.randomUUID(), fields.name, fields.layout, Date.now())
    .first<BinderRow>()
  return json(toBinder(row!), { status: 201 })
}
