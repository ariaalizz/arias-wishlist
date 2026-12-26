import { generateAuthenticationOptions } from '@simplewebauthn/server'
import { relyingParty, saveChallenge } from '../../../../server/auth'
import { json, type Handler } from '../../../../server/http'

export const onRequestPost: Handler = async ({ request, env }) => {
  const { rpID } = relyingParty(request, env)
  // empty allowCredentials = discoverable login, so face id just offers the saved passkey
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'required' })
  return json(options, { headers: { 'set-cookie': await saveChallenge(env, options.challenge) } })
}
