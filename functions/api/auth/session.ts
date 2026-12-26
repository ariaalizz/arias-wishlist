import { json, type Handler } from '../../../server/http'

export const onRequestGet: Handler = async ({ env, data }) => {
  const row = await env.DB.prepare('select count(*) as count from passkeys').first<{ count: number }>()
  return json({ admin: data.admin, hasPasskey: (row?.count ?? 0) > 0 })
}
