import { verifyRegistrationResponse, type RegistrationResponseJSON } from '@simplewebauthn/server'
import { relyingParty, takeChallenge } from '../../../../server/auth'
import { HttpError, json, readJson, type Handler } from '../../../../server/http'

export const onRequestPost: Handler = async ({ request, env }) => {
  const body = await readJson<{ response: RegistrationResponseJSON; label?: unknown }>(request)
  const expectedChallenge = await takeChallenge(request, env)
  const { rpID, origin } = relyingParty(request, env)

  const result = await verifyRegistrationResponse({
    response: body.response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  }).catch(() => ({ verified: false }) as const)
  if (!result.verified) throw new HttpError(400, 'could not verify passkey')

  const { credential } = result.registrationInfo
  const label = typeof body.label === 'string' ? body.label.trim().slice(0, 40) : null
  await env.DB.prepare(
    'insert or replace into passkeys (id, public_key, counter, transports, label, created_at) values (?1, ?2, ?3, ?4, ?5, ?6)',
  )
    .bind(credential.id, credential.publicKey, credential.counter, JSON.stringify(credential.transports ?? []), label, Date.now())
    .run()

  return json({ ok: true })
}
