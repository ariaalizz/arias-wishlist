import { HttpError, json, type Handler } from '../../../../server/http'

export const onRequestGet: Handler = async ({ env, data }) => {
  if (!data.admin) throw new HttpError(401, 'login required')
  const { results } = await env.DB.prepare('select id, label, created_at as createdAt from passkeys order by created_at').all()
  return json(results)
}
