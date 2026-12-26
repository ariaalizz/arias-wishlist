import { json, param, type Handler } from '../../../../server/http'

export const onRequestDelete: Handler = async (ctx) => {
  await ctx.env.DB.prepare('delete from passkeys where id = ?1').bind(param(ctx, 'id')).run()
  return json({ ok: true })
}
