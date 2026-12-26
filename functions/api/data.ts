import { json, type Handler } from '../../server/http'
import { toBinder, toItem, type BinderRow, type ItemRow } from '../../server/items'

export const onRequestGet: Handler = async ({ env }) => {
  const [items, binders] = await env.DB.batch([
    env.DB.prepare('select * from items order by created_at desc'),
    env.DB.prepare('select * from binders order by created_at'),
  ])
  return json({
    items: (items.results as unknown as ItemRow[]).map(toItem),
    binders: (binders.results as unknown as BinderRow[]).map(toBinder),
  })
}
