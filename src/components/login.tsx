import { useEffect, useState } from 'preact/hooks'
import { auth } from '../lib/api'
import { admin, demo, hasPasskey, logout, notify } from '../lib/store'
import { close } from '../lib/ui'
import { Modal } from './modal'

const passkeysSupported = typeof window !== 'undefined' && 'PublicKeyCredential' in window

function explain(err: unknown) {
  if (err instanceof Error && err.name === 'NotAllowedError') return 'cancelled or timed out'
  return err instanceof Error ? err.message : 'something went wrong'
}

function guessDevice() {
  const ua = navigator.userAgent
  if (/iPhone/.test(ua)) return 'iphone'
  if (/iPad/.test(ua)) return 'ipad'
  if (/Mac/.test(ua)) return 'mac'
  if (/Android/.test(ua)) return 'android'
  return 'this device'
}

function LoggedIn() {
  const [keys, setKeys] = useState<{ id: string; label: string | null; createdAt: number }[]>([])
  const [label, setLabel] = useState(guessDevice())
  const [busy, setBusy] = useState(false)

  const load = () => auth.passkeys().then(setKeys).catch(() => {})
  useEffect(() => void (demo.value || load()), [])

  async function register() {
    setBusy(true)
    try {
      await auth.passkeyRegister(label)
      hasPasskey.value = true
      notify('face id is set up ✦')
      await load()
    } catch (err) {
      notify(explain(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    if (!confirm('remove this passkey? that device will need the password again.')) return
    await auth.removePasskey(id)
    await load()
  }

  return (
    <div class="form">
      <p class="meta">admin mode is on ✦ you can add, edit and scan.</p>
      {!demo.value && passkeysSupported && (
        <div class="callout">
          <span>unlock with face id next time</span>
          <label class="field">
            <span>device name</span>
            <input value={label} maxLength={40} onInput={(e) => setLabel(e.currentTarget.value)} />
          </label>
          <button class="btn solid" onClick={register} disabled={busy}>
            {busy ? 'waiting for face id… ✦' : 'set up passkey on this device'}
          </button>
          {keys.map((k) => (
            <div class="row spread meta">
              <span>
                ✧ {k.label ?? 'passkey'} · {new Date(k.createdAt).toLocaleDateString()}
              </span>
              <button class="btn ghost" onClick={() => remove(k.id)}>
                remove
              </button>
            </div>
          ))}
        </div>
      )}
      <div class="row" style={{ justifyContent: 'flex-end' }}>
        <button
          class="btn"
          onClick={async () => {
            await logout()
            close()
          }}
        >
          log out
        </button>
      </div>
    </div>
  )
}

function LoginForm() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function attempt(fn: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      admin.value = true
      notify('welcome back ✦')
      close()
    } catch (err) {
      setError(explain(err))
    } finally {
      setBusy(false)
    }
  }

  if (demo.value) {
    return (
      <div class="form">
        <p class="meta">demo mode: no backend is running, so the data lives only in this browser.</p>
        {import.meta.env.DEV ? (
          <button class="btn solid" onClick={() => attempt(async () => {})}>
            try admin mode locally
          </button>
        ) : (
          <p class="meta">deploy with the functions + d1 setup from the readme to log in.</p>
        )}
      </div>
    )
  }

  return (
    <div class="form">
      {hasPasskey.value && passkeysSupported && (
        <>
          <button class="btn solid" disabled={busy} onClick={() => attempt(auth.passkeyLogin)}>
            ✦ unlock with face id / passkey
          </button>
          <p class="meta" style={{ textAlign: 'center' }}>
            or use the password
          </p>
        </>
      )}
      <form
        class="form"
        onSubmit={(e) => {
          e.preventDefault()
          attempt(() => auth.login(password))
        }}
      >
        <label class="field">
          <span>password</span>
          <input type="password" autoComplete="current-password" required value={password} onInput={(e) => setPassword(e.currentTarget.value)} />
        </label>
        {error && <p class="meta">{error}</p>}
        <button class={`btn${hasPasskey.value ? '' : ' solid'}`} disabled={busy}>
          {busy ? 'checking… ✦' : 'log in'}
        </button>
      </form>
    </div>
  )
}

export function Login() {
  return (
    <Modal title={admin.value ? 'admin ✦' : 'admin login'} onClose={close}>
      {admin.value ? <LoggedIn /> : <LoginForm />}
    </Modal>
  )
}
