import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from '@simplewebauthn/server'
import { assertNotRateLimited, clientIp, createSession, recordFailedAttempt, relyingParty, takeChallenge } from '../../../../server/auth'
import { fail, json, readJson, type Handler } from '../../../../server/http'

interface PasskeyRow {
  id: string
  public_key: ArrayBuffer | number[]
  counter: number
  transports: string | null
}

export const onRequestPost: Handler = async ({ request, env }) => {
  const ip = clientIp(request)
  await assertNotRateLimited(env, ip)

  const { response } = await readJson<{ response: AuthenticationResponseJSON }>(request)
  const expectedChallenge = await takeChallenge(request, env)
  const passkey = await env.DB.prepare('select * from passkeys where id = ?1').bind(String(response?.id)).first<PasskeyRow>()
  if (!passkey) {
    await recordFailedAttempt(env, ip)
    return fail(401, 'unknown passkey')
  }

  const { rpID, origin } = relyingParty(request, env)
  // icloud keychain passkeys always report counter 0, the library only rejects a counter that goes backwards
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: passkey.id,
      publicKey: new Uint8Array(passkey.public_key as ArrayBuffer),
      counter: passkey.counter,
      transports: passkey.transports ? JSON.parse(passkey.transports) : undefined,
    },
  }).catch(() => null)

  if (!result?.verified) {
    await recordFailedAttempt(env, ip)
    return fail(401, 'passkey check failed')
  }

  await env.DB.prepare('update passkeys set counter = ?1 where id = ?2').bind(result.authenticationInfo.newCounter, passkey.id).run()
  return json({ admin: true }, { headers: { 'set-cookie': await createSession(env) } })
}
