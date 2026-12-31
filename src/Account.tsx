import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

type FarmProfile = { area: string; tea: string; capacity: string; payment: string }
export type Account = {
  id: string
  name: string
  phone: string
  village: string
  district: string
  salt: string
  verifier: string
  farm?: FarmProfile
}

const accountsKey = 'connectea:prototype:accounts:v1'
const sessionKey = 'connectea:prototype:session:v1'

function readAccounts(): Account[] {
  const raw = localStorage.getItem(accountsKey)
  const accounts: unknown = raw ? JSON.parse(raw) : []
  if (!Array.isArray(accounts)) throw new Error('Invalid account storage')
  return accounts
}

function storeAccount(account: Account) {
  const accounts = readAccounts()
  localStorage.setItem(accountsKey, JSON.stringify([...accounts.filter((item) => item.id !== account.id), account]))
}

export function restoreAccount(): Account | null {
  try {
    const id = sessionStorage.getItem(sessionKey)
    return id ? readAccounts().find((item) => item.id === id) ?? null : null
  } catch {
    return null
  }
}

export function endSession() {
  sessionStorage.removeItem(sessionKey)
}

export function useAccountSessionValue<T>(accountId: string, field: string, initial: T | (() => T)) {
  const key = `connectea:prototype:workspace:v1:${accountId}:${field}`
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key)
      if (saved !== null) return JSON.parse(saved) as T
    } catch {
      // Fall back to the in-memory demo values when storage is unavailable.
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // The current session can still use its in-memory state.
    }
  }, [key, value])
  return [value, setValue] as const
}

function normalizePhone(input: string) {
  const compact = input.replace(/[\s()-]/g, '')
  const national = compact.replace(/^(?:\+62|62|0)(?=8)/, '')
  return /^8[1-9]\d{7,10}$/.test(national) ? `+62${national}` : null
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

async function deriveVerifier(pin: string, saltHex: string) {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g) ?? [], (byte) => Number.parseInt(byte, 16))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 }, key, 256)
  return toHex(new Uint8Array(bits))
}

const panel = 'rounded-panel border border-line bg-white p-4 shadow-panel'
const input = 'block min-h-12 w-full min-w-0 rounded-xl border border-line bg-canvas px-3 text-base font-normal text-ink placeholder:text-muted'
const primary = 'min-h-12 w-full rounded-xl bg-forest px-4 py-2 font-semibold text-white transition-colors hover:bg-tea disabled:bg-muted'

function AccountField({ label, name, type = 'text', required, defaultValue, placeholder, autoComplete, maxLength = 80, min }: {
  label: string; name: string; type?: string; required?: boolean; defaultValue?: string; placeholder?: string; autoComplete?: string; maxLength?: number; min?: number
}) {
  return <label className="block space-y-2 font-medium text-ink">
    <span>{label}</span>
    <input className={input} name={name} type={type} required={required} defaultValue={defaultValue} placeholder={placeholder} autoComplete={autoComplete} maxLength={type === 'number' ? undefined : maxLength} min={min} step={type === 'number' ? 'any' : undefined} />
  </label>
}

function PinField({ name, label, visible, onToggle, signup }: { name: string; label: string; visible: boolean; onToggle?: () => void; signup: boolean }) {
  const [value, setValue] = useState('')
  return <div className="space-y-1.5">
    <label htmlFor={name} className="block font-medium text-ink">{label}</label>
    <div className="flex gap-2">
      <input id={name} name={name} className={input} type={visible ? 'text' : 'password'} value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete={signup ? 'new-password' : 'current-password'} maxLength={6} pattern="[0-9]{6}" title="Masukkan tepat 6 angka" placeholder="6 angka" required />
      {onToggle && <button type="button" aria-controls={signup ? 'pin pinConfirmation' : 'pin'} aria-label="Tampilkan PIN" aria-pressed={visible} onClick={onToggle} className="min-h-12 shrink-0 rounded-xl bg-sage px-3 font-semibold text-tea">{visible ? 'Sembunyikan' : 'Tampilkan'}</button>}
    </div>
  </div>
}

export function AccountAccess({ header, onAccess, onDemo }: { header: (signup: boolean) => ReactNode; onAccess: (account: Account) => void; onDemo: () => void }) {
  const [signup, setSignup] = useState(false)
  const [visible, setVisible] = useState(false)
  const [phoneInput, setPhoneInput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const feedback = useRef<HTMLParagraphElement>(null)
  const access = useRef<HTMLElement>(null)
  useEffect(() => { access.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { if (error) feedback.current?.focus() }, [error])

  function switchMode(next: boolean) {
    setSignup(next)
    setVisible(false)
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const value = (field: string) => String(data.get(field) ?? '').trim()
    const phone = normalizePhone(phoneInput)
    const pin = value('pin')
    setError('')
    if (!phone) { setError('Masukkan nomor HP Indonesia yang valid, diawali 08 atau +62.'); return }
    if (!/^\d{6}$/.test(pin)) { setError('PIN harus terdiri dari tepat 6 angka.'); return }
    const name = value('name')
    const village = value('village')
    const district = value('district')
    if (signup && (!name || !village || !district)) { setError('Isi nama lengkap, desa, dan kecamatan.'); return }
    if (signup && pin !== value('pinConfirmation')) { setError('Konfirmasi PIN belum sama dengan PIN yang kamu masukkan.'); return }
    setBusy(true)
    try {
      const existing = readAccounts().find((item) => item.phone === phone)
      if (signup) {
        if (existing) { setError('Nomor HP ini sudah terdaftar di browser ini. Pilih Masuk.'); return }
        const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
        const verifier = await deriveVerifier(pin, salt)
        if (readAccounts().some((item) => item.phone === phone)) { setError('Nomor HP ini sudah terdaftar. Pilih Masuk.'); return }
        const account = { id: crypto.randomUUID(), name, phone, village, district, salt, verifier }
        storeAccount(account)
        sessionStorage.setItem(sessionKey, account.id)
        onAccess(account)
      } else {
        if (!existing || await deriveVerifier(pin, existing.salt) !== existing.verifier) {
          setError('Nomor HP atau PIN tidak cocok. Coba lagi atau pilih Daftar jika belum punya akun.')
          return
        }
        sessionStorage.setItem(sessionKey, existing.id)
        onAccess(existing)
      }
    } catch {
      setError('Akun tidak dapat diproses. Gunakan koneksi HTTPS dan pastikan penyimpanan browser diizinkan.')
    } finally {
      setBusy(false)
    }
  }

  return <main ref={access} tabIndex={-1} className="mx-auto min-h-dvh w-full max-w-[480px] bg-canvas shadow-panel focus:outline-none">
    {header(signup)}
    <div className="space-y-4 px-4 py-5">
      <div aria-label="Pilihan akun" role="group" className="grid grid-cols-2 gap-1 rounded-[15px] bg-[#e7f0e9] p-1">
        {[{ signup: false, label: 'Masuk' }, { signup: true, label: 'Daftar' }].map((mode) => <button key={mode.label} type="button" disabled={busy} aria-pressed={mode.signup === signup} onClick={() => switchMode(mode.signup)} className={`min-h-11 rounded-xl px-3 font-semibold ${mode.signup === signup ? 'bg-white text-tea shadow-sm' : 'text-muted'}`}>{mode.label}</button>)}
      </div>
      <form key={String(signup)} onSubmit={submit} aria-busy={busy} className={panel}>
        {error && <p ref={feedback} tabIndex={-1} role="alert" className="mb-3 rounded-xl bg-[#fff5df] p-3 font-bold text-[#70531e]">{error}</p>}
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          {signup && <AccountField label="Nama lengkap" name="name" autoComplete="name" placeholder="Nama yang biasa digunakan" required />}
          <label className="block space-y-2 font-medium text-ink"><span>{signup ? 'Nomor HP / WhatsApp' : 'Nomor HP'}</span><input className={input} name="phone" type="tel" inputMode="tel" autoComplete="tel" value={phoneInput} onChange={(event) => setPhoneInput(event.target.value)} placeholder="Contoh: 081234567890" maxLength={24} required /></label>
          {signup && <fieldset className="min-w-0 space-y-2 rounded-xl bg-[#f0f7f1] p-3"><legend className="px-1 font-extrabold">Lokasi kebun atau domisili</legend><AccountField label="Desa" name="village" required /><AccountField label="Kecamatan" name="district" required /></fieldset>}
          <PinField label="PIN 6 digit" name="pin" signup={signup} visible={visible} onToggle={() => setVisible(!visible)} />
          {signup && <PinField name="pinConfirmation" label="Konfirmasi PIN" signup visible={visible} />}
          <button type="submit" className={primary}>{busy ? 'Memproses…' : signup ? 'Daftar Sekarang' : 'Masuk'}</button>
        </fieldset>
      </form>
      <button type="button" onClick={onDemo} disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 font-extrabold text-tea transition-colors hover:bg-[#edf5e9]">Jelajahi dashboard demo <span aria-hidden="true">↗</span></button>
      <details className={panel}><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-extrabold text-tea">Butuh bantuan pendaftaran? <span aria-hidden="true">+</span></summary><p className="mt-2 text-muted">Minta koperasi setempat atau pendamping lapangan membantu mengisi formulir. Masukkan PIN sendiri dan jangan berikan PIN kepada pendamping.</p></details>
      <p className="text-muted">Ini prototipe. Akun hanya tersimpan di browser ini. Gunakan data contoh dan jangan gunakan PIN asli.</p>
    </div>
  </main>
}

export function AccountProfile({ account, onUpdate, onLogout, demo = false }: { account: Account; onUpdate: (account: Account) => void; onLogout: () => void; demo?: boolean }) {
  const [feedback, setFeedback] = useState('')
  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = (name: string) => String(data.get(name) ?? '').trim()
    const updated: Account = { ...account, farm: { area: value('area'), tea: value('tea'), capacity: value('capacity'), payment: value('payment') } }
    try {
      if (!demo) storeAccount(updated)
      onUpdate(updated)
      setFeedback(demo ? 'Informasi kebun diperbarui untuk demo ini.' : 'Informasi kebun tersimpan di browser ini.')
    } catch {
      setFeedback('Informasi belum tersimpan. Periksa izin penyimpanan browser.')
    }
  }
  return <div className="max-w-2xl space-y-4 pt-4">
    <section className={panel}><h2 className="text-lg font-semibold wrap-break-word">{account.name}</h2><dl className="mt-4 grid gap-2">
      <div><dt className="font-bold text-muted">Nomor HP / WhatsApp</dt><dd>{account.phone}</dd></div>
      <div><dt className="font-bold text-muted">Lokasi kebun atau domisili</dt><dd className="wrap-break-word">Desa {account.village}, Kecamatan {account.district}</dd></div>
    </dl></section>
    <form className={`${panel} space-y-4`} onSubmit={saveProfile}>
      <div><h2 className="text-lg font-semibold">Informasi kebun</h2><p className="text-muted">Opsional. Lengkapi saat datanya sudah tersedia.</p></div>
      <AccountField label="Luas kebun (ha)" name="area" type="number" min={0} defaultValue={account.farm?.area} />
      <AccountField label="Jenis teh" name="tea" defaultValue={account.farm?.tea} />
      <AccountField label="Kapasitas panen (kg per panen)" name="capacity" type="number" min={0} defaultValue={account.farm?.capacity} />
      <label className="block space-y-1.5 font-bold text-muted"><span>Preferensi pembayaran</span><select className={input} name="payment" defaultValue={account.farm?.payment ?? ''}>
        <option value="">Belum ditentukan</option><option value="koperasi">Melalui koperasi</option><option value="tunai">Tunai</option><option value="transfer">Transfer bank</option>
      </select></label>
      <p className="text-muted">Tidak perlu memasukkan nomor rekening. Pembayaran tidak diproses di prototipe ini.</p>
      <button className={primary} type="submit">Simpan informasi kebun</button>
      {feedback && <p className="text-muted" role="status">{feedback}</p>}
    </form>
    <button type="button" onClick={onLogout} className="min-h-12 w-full rounded-xl border border-[#dec4bc] bg-white px-4 font-extrabold text-[#8b3f30] hover:bg-[#fff5f1]">Keluar akun (Logout)</button>
  </div>
}
