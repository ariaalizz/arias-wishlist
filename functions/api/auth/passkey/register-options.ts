import { generateRegistrationOptions } from '@simplewebauthn/server'
import { relyingParty, saveChallenge } from '../../../../server/auth'
import { json, type Handler } from '../../../../server/http'

export const onRequestPost: Handler = async ({ request, env }) => {
  const { rpID } = relyingParty(request, env)
  const { results } = await env.DB.prepare('select id, transports from passkeys').all<{ id: string; transports: string | null }>()

  const options = await generateRegistrationOptions({
    rpName: "aria's wishlist",
    rpID,
    userName: 'owner',
    userDisplayName: 'owner',
    // fixed user id so re-registering on the same phone replaces the old passkey instead of piling up
    userID: new TextEncoder().encode('owner'),
    attestationType: 'none',
    excludeCredentials: results.map((p) => ({ id: p.id, transports: p.transports ? JSON.parse(p.transports) : undefined })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  })

  return json(options, { headers: { 'set-cookie': await saveChallenge(env, options.challenge) } })
}
