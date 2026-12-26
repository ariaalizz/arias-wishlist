import { destroySession } from '../../../server/auth'
import { json, type Handler } from '../../../server/http'

export const onRequestPost: Handler = async ({ request, env }) => {
  return json({ admin: false }, { headers: { 'set-cookie': await destroySession(request, env) } })
}
