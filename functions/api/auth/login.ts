import { assertNotRateLimited, clientIp, createSession, recordFailedAttempt, verifyPassword } from '../../../server/auth'
import { fail, json, readJson, type Handler } from '../../../server/http'

export const onRequestPost: Handler = async ({ request, env }) => {
  const ip = clientIp(request)
  await assertNotRateLimited(env, ip)

  const { password } = await readJson<{ password?: unknown }>(request)
  if (typeof password !== 'string' || !password || password.length > 256 || !(await verifyPassword(password, env.ADMIN_PASSWORD_HASH))) {
    await recordFailedAttempt(env, ip)
    return fail(401, 'wrong password')
  }

  return json({ admin: true }, { headers: { 'set-cookie': await createSession(env) } })
}
