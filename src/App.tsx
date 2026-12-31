import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { AccountAccess, AccountProfile, endSession, restoreAccount, useAccountSessionValue } from './Account'
import type { Account } from './Account'

const paths = {
  leaf: 'M20 4c-8 0-14 3-14 9a5 5 0 0 0 5 5c6 0 9-6 9-14ZM4 20l10-10',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0',
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  bag: 'M5 7h14l2 14H3L5 7Zm4 3V6a3 3 0 0 1 6 0v4',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8',
  user: 'M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  wallet: 'M20 8V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7m18 5h-5a2 2 0 0 0 0 4h5',
  box: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m9-5-9 5-9-5m4.5-2.5 9 5',
  plus: 'M12 5v14M5 12h14',
  search: 'M16 16l5 5m-2-10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  up: 'M7 17 17 7M7 7h10v10',
  trend: 'm3 17 6-6 4 4 7-8m-5 0h5v5',
  sprout: 'M12 22v-9m0 2C5 15 3 11 3 6c5 0 9 2 9 9Zm0-3c0-7 4-9 9-9 0 5-2 9-9 9Z',
  chart: 'M3 3v18h18M7 15l4-5 4 3 5-7',
  chevron: 'm9 18 6-6-6-6',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm5 12 4 4L19 6',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-2v4m8-4v4M3 10h18',
  sparkle: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Zm7 0v4m-2-2h4',
  refresh: 'M20 7v5h-5M4 17v-5h5m-4-3a8 8 0 0 1 13-3l2 3M4 15l2 3a8 8 0 0 0 13-3',
} as const
type IconName = keyof typeof paths
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" className="shrink-0" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

const nav = [
  { id: 'home', label: 'Beranda', icon: 'home' },
  { id: 'market', label: 'Pasar', icon: 'bag' },
  { id: 'network', label: 'Kolaborasi', icon: 'users' },
  { id: 'finance', label: 'Keuangan', icon: 'wallet' },
  { id: 'orders', label: 'Pesanan', icon: 'box' },
] as const
type Page = typeof nav[number]['id'] | 'profile'
const opportunities = [
  { name: 'PT Rasa Alam', qty: 300, price: 7200, place: 'Bandung, Jawa Barat', score: 96 },
  { name: 'Koperasi Aroma', qty: 150, price: 7000, place: 'Garut, Jawa Barat', score: 91 },
  { name: 'Daun Kita', qty: 100, price: 8000, place: 'Bogor, Jawa Barat', score: 87 },
]
const filters = ['Semua peluang', 'Pucuk segar', 'Harga terbaik'] as const
type Opportunity = typeof opportunities[number]
const groupStages = [
  { label: 'Pengumpulan', title: 'Pengumpulan pasokan', description: 'Petani memasukkan jumlah teh.', action: 'Mulai verifikasi pasokan' },
  { label: 'Verifikasi', title: 'Verifikasi pasokan', description: 'Jumlah dan kualitas teh diperiksa.', action: 'Selesaikan verifikasi dan lanjut kemas' },
  { label: 'Pengemasan', title: 'Pengemasan', description: 'Teh dari para petani digabungkan dan dikemas.', action: 'Kirim pesanan ke pembeli' },
  { label: 'Dalam perjalanan', title: 'Pengiriman', description: 'Teh dikirim ke gudang pembeli.', action: 'Konfirmasi pesanan diterima' },
  { label: 'Diterima pembeli', title: 'Diterima pembeli', description: 'Penerimaan teh dikonfirmasi.', action: 'Konfirmasi pembayaran diterima' },
  { label: 'Pembayaran diterima', title: 'Pembayaran diterima', description: 'Pembayaran pembeli dikonfirmasi.', action: 'Bagikan hasil kepada petani' },
  { label: 'Selesai dibagikan', title: 'Selesai dibagikan', description: 'Hasil penjualan dibagikan sesuai kontribusi tiap petani.', action: null },
] as const
type Contributor = { accountId?: string; name: string; qty: number }
type Group = {
  id: number
  name: string
  target: number
  date: string
  status: typeof groupStages[number]['label']
  contributions: Contributor[]
  price: number
  logisticsCost: number
  buyer: string
  pickupPoint: string
  deliveryAddress: string
  receivedQty: number | null
}
const groupTotal = (group: Group) => group.contributions.reduce((total, person) => total + person.qty, 0)
const groupRemaining = (group: Group) => Math.max(0, Number((group.target - groupTotal(group)).toFixed(8)))
type OrderStatus = 'Menunggu konfirmasi' | 'Diproses' | 'Menunggu pembayaran' | 'Selesai'
type Order = { id: string; name: string; qty: number; status: OrderStatus }
type Sheet = { kind: 'harvest' | 'newGroup' | 'notifications' } | { kind: 'opportunity'; item: Opportunity } | { kind: 'group'; id: number }
const initialOrders: Order[] = [
  { id: 'ORD-2048', name: 'Koperasi Teh Lestari', qty: 180, status: 'Menunggu konfirmasi' },
  { id: 'ORD-2047', name: 'Koperasi Aroma', qty: 150, status: 'Menunggu pembayaran' },
  { id: 'ORD-2046', name: 'PT Rasa Alam', qty: 240, status: 'Diproses' },
  { id: 'ORD-2045', name: 'Daun Kita', qty: 100, status: 'Menunggu pembayaran' },
  ...[120, 180, 90, 150, 100, 140, 110, 130].map((qty, i): Order => ({ id: `ORD-${2044 - i}`, name: opportunities[i % 3].name, qty, status: 'Selesai' })),
]
const number = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 })
const rupiah = (n: number) => `Rp ${number(n)}`
const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', options).format(date)
const relativeDate = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return formatDate(date, { day: 'numeric', month: 'short' })
}
const card = 'rounded-panel border border-line bg-white shadow-panel'
const eyebrow = 'text-xs leading-4 font-medium tracking-[0.075em] uppercase text-muted'
const softButton = 'flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-canvas px-3 font-semibold text-tea transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:text-muted'
const primaryButton = 'flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-forest px-3 py-2 font-semibold text-white transition-colors hover:bg-tea'
const link = 'inline-flex min-h-11 shrink-0 items-center gap-1 font-semibold text-tea hover:underline'
const badge = 'rounded-full bg-sage px-2.5 py-1.5 text-xs leading-4 font-semibold text-forest'
const tones = { mint: 'bg-sage text-tea', gold: 'bg-[#e9eee3] text-forest', blue: 'bg-[#ecf1ef] text-tea' }

function Tile({ icon, tone = 'mint' }: { icon: IconName; tone?: keyof typeof tones }) {
  return <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tones[tone]}`}><Icon name={icon} /></span>
}
function Section({ tag, title, action, children }: { tag: string; title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="min-w-0 pt-4"><div className="mb-4 flex flex-wrap items-end justify-between gap-x-2"><div><p className={eyebrow}>{tag}</p><h2 className="mt-1 text-lg leading-tight font-semibold tracking-[-0.02em]">{title}</h2></div>{action}</div>{children}</section>
}
function Header({ tag, title, sub, onBell, onProfile, demo = false }: { tag: string; title: ReactNode; sub: string; onBell?: () => void; onProfile?: () => void; demo?: boolean }) {
  return <header className="rounded-b-panel border-b border-line bg-[#eaf1eb] px-4 py-5">
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-forest text-sage"><Icon name="leaf" size={20} /></span>
      <div>
        <p className="text-base leading-tight font-bold tracking-[0.045em]">CONNECTEA</p>
        <p className="mt-0.5 text-sm font-normal text-muted">Ruang Tumbuh Petani</p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {onBell && <button type="button" aria-label="Notifikasi" onClick={onBell} className="grid size-11 place-items-center rounded-xl border border-line bg-white text-tea transition-colors hover:bg-sage"><Icon name="bell" size={19} /></button>}
        {onProfile && <button type="button" onClick={onProfile} aria-label="Profil" className="grid size-11 place-items-center rounded-xl bg-sage text-forest transition-colors hover:bg-[#bfdcb4]"><Icon name="user" size={19} /></button>}
      </div>
    </div>
    <div className="pt-5"><p className={eyebrow}>{tag}{demo ? ' · Mode demo' : ''}</p><h1 className="mt-1.5 mb-1 text-[clamp(1.5rem,6vw,1.75rem)] leading-[1.2] font-bold tracking-[-0.035em] wrap-break-word">{title}</h1><p className="text-muted">{sub}</p></div>
  </header>
}
function MatchCard({ item, onOpen }: { item: Opportunity; onOpen: () => void }) {
  return <article className={`${card} p-4`}>
    <div className="flex items-center justify-between"><span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-[#e4f2e8] font-display font-extrabold text-tea">{item.name[0]}</span><span className={badge}>Cocok {item.score}%</span></div>
    <h3 className="mt-3 text-base leading-snug font-semibold">{item.name}</h3><p className="text-muted">Permintaan pucuk teh segar</p>
    <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-canvas p-3"><div><dt className="text-muted">Kebutuhan</dt><dd className="mt-0.5 font-semibold tabular-nums">{number(item.qty)} kg</dd></div><div><dt className="text-muted">Penawaran</dt><dd className="mt-0.5 font-semibold tabular-nums">{rupiah(item.price)}/kg</dd></div></dl>
    <p className="my-3 flex items-center gap-1.5 text-muted"><Icon name="pin" size={15} />{item.place}</p>
    <button className={softButton} onClick={onOpen}>Lihat peluang <Icon name="up" size={16} /></button>
  </article>
}
function OrderCard({ order }: { order: Order }) {
  return <article className={`${card} grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 p-4`}><Tile icon="box" /><div><h3 className="text-base leading-snug font-semibold">{order.name}</h3><p className="mt-0.5 text-muted">Pucuk teh segar · {number(order.qty)} kg</p></div><div className="col-start-2 flex flex-wrap items-center justify-between gap-2"><p className="text-muted tabular-nums">{order.id}</p><span className={order.status.startsWith('Menunggu') ? 'rounded-full bg-[#fff4dc] px-2.5 py-1.5 text-xs font-semibold text-[#755417]' : badge}>{order.status}</span></div></article>
}
function Field({ label, name, value, onChange, placeholder, numeric, min = 1, required = false }: { label: string; name: string; value?: string; onChange?: (value: string) => void; placeholder?: string; numeric?: boolean; min?: number; required?: boolean }) {
  return <label className="block font-medium text-ink">{label}<input className="mt-2 block min-h-12 w-full rounded-xl border border-line bg-canvas px-3 text-base font-normal text-ink placeholder:text-muted" name={name} type={numeric ? 'number' : 'text'} min={numeric ? min : undefined} step={numeric ? 'any' : undefined} required={required} value={value} onChange={onChange ? (e) => onChange(e.target.value) : undefined} placeholder={placeholder} /></label>
}

function DetailRows({ rows }: { rows: [string, string][] }) {
  return <dl className="space-y-2">{rows.map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-x-3"><dt className="text-muted">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl>
}

function GroupDetails({ group, advance, contributionForm }: { group: Group; advance: () => void; contributionForm?: ReactNode }) {
  const total = groupTotal(group)
  const remaining = groupRemaining(group)
  const current = groupStages.findIndex((stage) => stage.label === group.status)
  const action = groupStages[current].action
  const blocked = current === 0 && remaining > 0
  const sale = (group.receivedQty ?? total) * group.price
  return <div className="mt-4 space-y-4">
    <p className="text-muted">{number(total)} dari {number(group.target)} kg terkumpul · Target kirim {group.date}</p>
    <section className={`${card} p-4`}>
      <p className={eyebrow}>Perjalanan pesanan · Simulasi</p>
      <h3 lang="en" className="mt-1 text-base font-semibold">Collaborative Supply Network</h3>
      <div className="mt-4 rounded-xl bg-canvas p-4">
        <p className="font-semibold text-tea">Tahap {current + 1} dari {groupStages.length}: {groupStages[current].title}</p>
        {blocked && <p className="mt-1 text-muted">Butuh {number(remaining)} kg lagi untuk memulai verifikasi.</p>}
        {current === 0 && !blocked && <p className="mt-1 text-muted">Target tercapai. Pasokan siap diverifikasi.</p>}
        {action ? <button id="group-next-step" type="button" aria-disabled={blocked} onClick={() => { if (!blocked) advance() }} className={`mt-2 ${primaryButton} aria-disabled:cursor-not-allowed aria-disabled:bg-[#dce9e0] aria-disabled:text-muted`}>{action}<Icon name="chevron" size={16} /></button> : <p className="mt-1 text-muted">Pembagian hasil selesai pada simulasi ini.</p>}
      </div>
      {contributionForm}
      <ol className="mt-3 space-y-1">
        {groupStages.map((stage, index) => <li key={stage.label} aria-current={index === current ? 'step' : undefined} className={`flex items-start gap-2.5 rounded-xl px-2 py-2 ${index === current ? 'bg-[#edf5ef]' : ''}`}>
          <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${index <= current ? 'bg-[#dff1e5] text-tea' : 'bg-[#f0f2f0] text-muted'}`}>{index < current ? <Icon name="check" size={14} /> : index + 1}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className={`font-semibold ${index === current ? 'text-tea' : 'text-ink'}`}>{stage.title}</p>{index === current && <span className={`${badge} py-0.5`}>{action ? 'Tahap saat ini' : 'Selesai'}</span>}</div>
            <p className="mt-0.5 text-muted">{stage.description}</p>
          </div>
        </li>)}
      </ol>
    </section>
    <section className={`${card} p-4`}>
      <h3 className="mb-3 text-base font-semibold">Rencana distribusi</h3>
      <DetailRows rows={[
        ['Titik pengumpulan', group.pickupPoint],
        ['Tujuan pengiriman', group.deliveryAddress],
        ['Pembeli', group.buyer],
        ['Target kirim', group.date],
        ['Kode pelacakan simulasi', `CT-${group.id}`],
      ]} />
      <p className="mt-3 text-muted">Pengiriman melalui mitra logistik.</p>
    </section>
    <section className={`${card} p-4`}>
      <h3 className="mb-3 text-base font-semibold">Simulasi pembagian hasil</h3>
      <DetailRows rows={[
        ['Jumlah diterima pembeli', group.receivedQty === null ? 'Belum dikonfirmasi' : `${number(group.receivedQty)} kg`],
        ['Harga jual per kg', rupiah(group.price)],
        [group.receivedQty === null ? 'Estimasi penjualan (pasokan saat ini)' : 'Total penjualan', rupiah(sale)],
        ['Biaya pengumpulan & logistik', rupiah(group.logisticsCost)],
      ]} />
      <h4 className="mt-4 border-t border-line pt-4 font-semibold">Rincian per petani</h4>
      {group.contributions.length ? <ul className="mt-2 grid gap-2">{group.contributions.map((person) => {
        const share = person.qty / total
        return <li key={person.accountId ?? person.name} className="rounded-xl bg-[#f3f8f4] p-3">
          <p className="mb-2 flex flex-wrap justify-between gap-x-2"><strong className="wrap-break-word">{person.name}</strong><span>{number(person.qty)} kg</span></p>
          <DetailRows rows={[
            ['Bagian biaya bersama', rupiah(group.logisticsCost * share)],
            ['Penerimaan setelah biaya bersama', rupiah((sale - group.logisticsCost) * share)],
          ]} />
        </li>
      })}</ul> : <p className="mt-2 text-muted">Belum ada kontribusi pasokan.</p>}
      <p className="mt-3 text-muted">Pembagian dihitung sesuai porsi kontribusi. Biaya produksi tiap petani belum dikurangi, jadi penerimaan ini bukan laba bersih.</p>
    </section>
  </div>
}

export default function App() {
  const [account, setAccount] = useState(restoreAccount)
  const [demo, setDemo] = useState(false)
  return account
    ? <Workspace key={account.id} account={account} demo={demo} onUpdate={setAccount} onLogout={() => { setDemo(false); setAccount(null) }} />
    : <AccountAccess onAccess={(next) => { window.scrollTo(0, 0); setAccount(next) }} onDemo={() => {
      window.scrollTo(0, 0)
      setDemo(true)
      setAccount({ id: 'dashboard-demo', name: 'Pak Budi', phone: 'Nomor demo', village: 'Cisarua', district: 'Cisarua', salt: '', verifier: '' })
    }} header={(signup) => (
      <Header tag="Akun petani" title={signup ? 'Daftar akun CONNECTEA' : 'Masuk ke CONNECTEA'} sub={signup ? 'Siapkan nomor HP, lokasi, dan PIN. Tidak perlu email atau dokumen.' : 'Akses pasar, kolaborasi, dan catatan usaha tehmu dengan nomor HP dan PIN.'} />
    )} />
}

function Workspace({ account, demo, onUpdate, onLogout }: { account: Account; demo: boolean; onUpdate: (account: Account) => void; onLogout: () => void }) {
  const [page, setPage] = useState<Page>('home')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState('')
  const [query, setQuery] = useAccountSessionValue(account.id, 'market-query', '')
  const [filter, setFilter] = useAccountSessionValue<typeof filters[number]>(account.id, 'market-filter', 'Semua peluang')
  const [volume, setVolume] = useAccountSessionValue(account.id, 'finance-volume', '500')
  const [cost, setCost] = useAccountSessionValue(account.id, 'finance-cost', '2500000')
  const [price, setPrice] = useAccountSessionValue(account.id, 'finance-price', '7000')
  const [harvest, setHarvest] = useAccountSessionValue(account.id, 'harvest', 1240)
  const [harvestLog, setHarvestLog] = useAccountSessionValue<{ qty: number; note: string }[]>(account.id, 'harvest-log', [])
  const [stock, setStock] = useAccountSessionValue(account.id, 'stock', 320)
  const [orders, setOrders] = useAccountSessionValue(account.id, 'orders', initialOrders)
  const [groups, setGroups] = useAccountSessionValue<Group[]>(account.id, 'groups', () => [
    {
      id: 1, name: 'Pasokan Pucuk Priangan', target: 1000, date: relativeDate(6), status: 'Pengumpulan',
      price: 7000, logisticsCost: 500000, buyer: 'PT Rasa Alam', pickupPoint: 'Posko pengumpulan Priangan',
      deliveryAddress: 'Gudang pembeli · Bandung', receivedQty: null,
      contributions: [{ accountId: account.id, name: account.name, qty: 200 }, { name: 'Ibu Sari', qty: 180 }, { name: 'Pak Darto', qty: 170 }, { name: 'Bu Rina', qty: 170 }],
    },
    {
      id: 2, name: 'Panen Bersama Cisarua', target: 600, date: relativeDate(8), status: 'Pengumpulan',
      price: 7000, logisticsCost: 500000, buyer: 'Koperasi Aroma', pickupPoint: 'Posko pengumpulan Cisarua',
      deliveryAddress: 'Gudang pembeli · Garut', receivedQty: null,
      contributions: [{ accountId: account.id, name: account.name, qty: 200 }, { name: 'Ibu Lina', qty: 160 }, { name: 'Pak Jaya', qty: 150 }],
    },
  ])
  const dialog = useRef<HTMLDialogElement>(null)
  const touchStart = useRef<number | null>(null)
  const main = useRef<HTMLElement>(null)
  const activeCount = orders.filter((order) => order.status !== 'Selesai').length
  const paidCount = orders.filter((order) => order.status === 'Menunggu pembayaran').length
  const completeCount = orders.length - activeCount
  const qty = Math.max(0, Number(volume) || 0)
  const expense = Math.max(0, Number(cost) || 0)
  const selling = Math.max(0, Number(price) || 0)
  const revenue = qty * selling
  const profit = revenue - expense
  const now = new Date()
  const results = opportunities.filter((item) => `${item.name} ${item.place}`.toLowerCase().includes(query.trim().toLowerCase()))
  if (filter === 'Harga terbaik') results.sort((a, b) => b.price - a.price)
  const group = sheet?.kind === 'group' ? groups.find((item) => item.id === sheet.id) : undefined
  const sheetTitle = sheet?.kind === 'harvest' ? 'Catat hasil panen' : sheet?.kind === 'newGroup' ? 'Buat grup pasokan' : sheet?.kind === 'opportunity' ? sheet.item.name : sheet?.kind === 'notifications' ? 'Notifikasi' : group?.name

  useEffect(() => { main.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    const element = dialog.current
    if (!element || !sheet) return
    element.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { element.close(); document.body.style.overflow = previous }
  }, [sheet])

  function navigate(next: Page) {
    if (next === page) return
    setPage(next)
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sheet || sheet.kind === 'notifications') return
    const data = new FormData(e.currentTarget)
    const amount = Number(data.get('amount'))
    const name = String(data.get('name') ?? '').trim()
    const note = String(data.get('note') ?? '').trim()
    if (!Number.isFinite(amount) || amount < (group ? 0.00000001 : 1)) return
    if (sheet.kind === 'harvest') {
      setHarvest(harvest + amount)
      setStock(stock + amount)
      setHarvestLog([{ qty: amount, note }, ...harvestLog])
      setToast(`Panen ${number(amount)} kg dicatat`)
    } else if (sheet.kind === 'newGroup') {
      if (!name) { setToast('Masukkan nama grup.'); return }
      const dateValue = String(data.get('date') ?? '')
      setGroups([{
        id: Date.now(), name, target: amount, date: formatDate(new Date(`${dateValue}T12:00:00`), { day: 'numeric', month: 'short' }),
        status: 'Pengumpulan', contributions: [], price: 7000, logisticsCost: 500000, receivedQty: null,
        buyer: 'Pembeli mitra', pickupPoint: 'Titik pengumpulan yang disepakati', deliveryAddress: 'Alamat pembeli sesuai pesanan',
      }, ...groups])
      setToast('Grup pasokan dibuat')
    } else if (sheet.kind === 'opportunity') {
      if (amount > stock || amount > sheet.item.qty) { setToast('Jumlah melebihi stok atau kebutuhan pembeli.'); return }
      setOrders([{ id: `ORD-${2049 + orders.length - initialOrders.length}`, name: sheet.item.name, qty: amount, status: 'Menunggu konfirmasi' }, ...orders])
      setStock(stock - amount)
      setToast('Penawaran ditambahkan ke pesanan')
    } else if (group) {
      if (group.status !== 'Pengumpulan' || amount > stock || amount > groupRemaining(group)) { setToast('Jumlah melebihi stok atau kebutuhan grup.'); return }
      const contributions = group.contributions.some((person) => person.accountId === account.id)
        ? group.contributions.map((person) => person.accountId === account.id ? { ...person, qty: person.qty + amount } : person)
        : [...group.contributions, { accountId: account.id, name: account.name, qty: amount }]
      setGroups(groups.map((item) => item.id === group.id ? { ...item, contributions } : item))
      setStock(stock - amount)
      setToast('Pasokan ditambahkan ke grup')
      e.currentTarget.reset()
      if (amount >= groupRemaining(group)) dialog.current?.querySelector<HTMLButtonElement>('#group-next-step')?.focus()
      return
    }
    setSheet(null)
  }

  function advanceGroup(current: Group) {
    if (current.status === 'Pengumpulan' && groupRemaining(current) > 0) return
    const next = groupStages[groupStages.findIndex((stage) => stage.label === current.status) + 1]
    if (!next) return
    setGroups(groups.map((item) => item.id === current.id ? {
      ...item,
      status: next.label,
      receivedQty: next.label === 'Diterima pembeli' ? groupTotal(item) : item.receivedQty,
    } : item))
    setToast(`Tahap pesanan: ${next.label} (simulasi).`)
    if (!next.action) dialog.current?.querySelector<HTMLElement>('#sheet-title')?.focus()
  }

  const headers = {
    home: { tag: formatDate(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), title: `Selamat datang, ${account.name}`, sub: 'Yuk, cek perkembangan usaha teh hari ini.' },
    market: { tag: 'Akses pasar', title: 'Temukan pembeli', sub: 'Peluang pasar yang sesuai dengan hasil panenmu.' },
    network: { tag: 'Tumbuh bersama', title: 'Jaringan pasokan', sub: 'Satukan hasil panen untuk memenuhi pesanan lebih besar.' },
    finance: { tag: 'Keuangan usaha', title: 'Hitung kelayakan', sub: 'Pahami biaya, harga pokok, dan perkiraan laba.' },
    orders: { tag: 'Aktivitas usaha', title: 'Pesanan & transaksi', sub: 'Pantau proses pesanan dan pembayaranmu.' },
    profile: { tag: 'Akun petani', title: 'Profil saya', sub: 'Lihat data akun dan lengkapi informasi kebun kapan saja.' },
  }
  const stats: { icon: IconName; label: string; value: string; tone?: keyof typeof tones }[] = [
    { icon: 'sprout', label: 'Hasil panen', value: `${number(harvest)} kg` },
    { icon: 'box', label: 'Stok tersedia', value: `${number(stock)} kg`, tone: 'gold' },
    { icon: 'bag', label: 'Pesanan aktif', value: String(activeCount).padStart(2, '0'), tone: 'blue' },
    { icon: 'chart', label: 'Laba simulasi HPP', value: rupiah(profit) },
  ]
  const actions: { icon: IconName; label: string; sub: string; tone: keyof typeof tones; action: () => void }[] = [
    { icon: 'plus', label: 'Tambah panen', sub: 'Catat hasil terbaru', tone: 'mint', action: () => setSheet({ kind: 'harvest' }) },
    { icon: 'search', label: 'Cari pembeli', sub: 'Lihat peluang pasar', tone: 'blue', action: () => navigate('market') },
    { icon: 'chart', label: 'Hitung HPP', sub: 'Cek biaya produksi', tone: 'gold', action: () => navigate('finance') },
  ]
  return <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-canvas px-4 pb-[calc(9rem+env(safe-area-inset-bottom))] shadow-panel">
    <main ref={main} tabIndex={-1} className="focus:outline-none" onTouchStart={(e) => { touchStart.current = window.scrollY === 0 ? e.touches[0].clientY : null }} onTouchEnd={(e) => { if (touchStart.current !== null && window.scrollY === 0 && e.changedTouches[0].clientY - touchStart.current > 100) setToast('Data simulasi sudah terbaru'); touchStart.current = null }} onTouchCancel={() => { touchStart.current = null }}>
      <div className="-mx-4"><Header {...headers[page]} demo={demo} onBell={() => setSheet({ kind: 'notifications' })} onProfile={() => navigate('profile')} /></div>
      {page === 'home' && <>
        <section aria-label="Ringkasan usaha" className="mt-4 mb-4 rounded-panel bg-linear-[115deg,#123D2B,#1F5A40] px-5 pt-5 pb-3 text-white shadow-[0_10px_24px_#123d2b28]">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-2.5 py-1.5 text-xs font-medium tracking-[0.075em] text-sage"><Icon name="sparkle" size={13} /> RINGKASAN USAHA</span><p className="text-sage">{formatDate(now, { month: 'long', year: 'numeric' })}</p></div>
          <p className="mt-4 text-sage">Estimasi omzet bulan ini · Simulasi</p><strong className="mt-1 block text-[1.75rem] leading-tight font-bold tracking-[-0.045em] tabular-nums">{rupiah(8_450_000)}</strong>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-2 border-t border-white/25 pt-1"><span className="inline-flex items-center gap-1.5 text-sage"><Icon name="trend" size={16} />12,8% dari bulan lalu</span><button onClick={() => navigate('finance')} className="flex min-h-11 items-center gap-1 font-semibold text-white hover:underline">Analisis <Icon name="up" size={16} /></button></div>
        </section>
        <div aria-label="Statistik usaha" className="grid grid-cols-2 gap-4">{stats.map((stat) => <article key={stat.label} className={`${card} flex min-w-0 flex-col gap-2 p-4`}><Tile icon={stat.icon} tone={stat.tone} /><p className="flex-1 text-muted">{stat.label}</p><p className="text-lg leading-tight font-semibold tracking-[-0.025em] tabular-nums wrap-break-word">{stat.value}</p></article>)}</div>
        <Section tag="Aksi cepat" title="Mau mulai dari mana?"><div className="grid grid-cols-3 gap-2 min-[400px]:gap-4">{actions.map((item) => <button key={item.label} onClick={item.action} className={`${card} flex min-w-0 flex-col gap-2 px-2.5 py-4 text-left transition-colors hover:border-tea/45 hover:bg-[#fbfdfb] min-[400px]:px-4`}><Tile icon={item.icon} tone={item.tone} /><span className="font-semibold leading-snug">{item.label}</span><span className="leading-snug break-words text-muted">{item.sub}</span></button>)}</div></Section>
        <div>
          <Section tag="Peluang terbaru" title="Permintaan yang cocok" action={<button className={link} onClick={() => navigate('market')}>Lihat semua <Icon name="chevron" size={15} /></button>}><MatchCard item={opportunities[0]} onOpen={() => setSheet({ kind: 'opportunity', item: opportunities[0] })} /></Section>
          <Section tag="Aktivitas" title="Pesanan terbaru" action={<button className={link} onClick={() => navigate('orders')}>Semua <Icon name="chevron" size={15} /></button>}><OrderCard order={orders[0]} /></Section>
        </div>
        {harvestLog.length > 0 && <Section tag="Aktivitas panen" title="Catatan sesi ini"><ul className="grid gap-4">{harvestLog.map((entry, index) => <li className={`${card} p-4`} key={index}><strong className="font-semibold tabular-nums">{number(entry.qty)} kg</strong>{entry.note && <p className="wrap-break-word text-muted">{entry.note}</p>}</li>)}</ul></Section>}
      </>}
      {page === 'market' && <>
        <p className="pt-4 text-muted wrap-break-word">Lokasi kebun atau domisili: <strong className="text-ink">Desa {account.village}, Kecamatan {account.district}</strong></p>
        <label className={`${card} my-3 flex min-h-12 max-w-lg items-center gap-2 px-3 text-muted`}><Icon name="search" /><input aria-label="Cari pembeli atau lokasi" placeholder="Cari pembeli atau lokasi..." type="search" className="min-h-11 min-w-0 flex-1 rounded-lg bg-transparent text-ink placeholder:text-muted" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2" aria-label="Filter peluang">{filters.map((item) => <button key={item} aria-pressed={item === filter} onClick={() => setFilter(item)} className={`min-h-11 rounded-full px-3 font-bold transition-colors ${item === filter ? 'bg-forest text-white' : 'border border-line bg-white text-muted hover:bg-sage'}`}>{item}</button>)}</div>
        <Section tag="Rekomendasi sistem" title="Peluang untukmu"><div className="grid gap-4">{results.length ? results.map((item) => <MatchCard key={item.name} item={item} onOpen={() => setSheet({ kind: 'opportunity', item })} />) : <p className={`${card} p-4 text-muted`} role="status">Tidak ada pembeli yang cocok. Coba kata kunci lain.</p>}</div></Section>
      </>}
      {page === 'network' && <>
        <div className="mt-4 flex items-center gap-3 rounded-panel bg-sage p-4"><Icon name="users" size={24} /><div><p className="text-base font-semibold">Lebih kuat bersama</p><p className="text-muted">Kolaborasi membuka peluang pasar yang lebih luas.</p></div></div>
        <Section tag="Jaringan pasokan" title="Kolaborasi petani" action={<button className={link} onClick={() => setSheet({ kind: 'newGroup' })}>Buat grup <Icon name="plus" size={16} /></button>}><div className="grid gap-4">{groups.map((item) => {
          const total = Math.min(item.target, groupTotal(item))
          const remaining = groupRemaining(item)
          const nextAction = remaining === 0 ? groupStages.find((stage) => stage.label === item.status)?.action : null
          return <article key={item.id} className={`${card} min-w-0 p-4`}>
          <div className="flex items-center justify-between gap-2"><Tile icon="users" /><span className={badge}>{item.status !== 'Pengumpulan' ? item.status : remaining > 0 ? `Butuh ${number(remaining)} kg` : 'Target tercapai'}</span></div>
          <h3 className="mt-3 text-base font-semibold wrap-break-word">{item.name}</h3>
          <p className="my-2 flex flex-wrap items-center gap-1.5 text-muted"><Icon name="users" size={15} /> {item.contributions.length} petani <span>·</span><Icon name="calendar" size={15} /> Kirim {item.date}</p>
          <div className="mt-4 flex flex-wrap justify-between gap-x-2 text-muted"><span>Pasokan terkumpul</span><strong className="font-semibold text-ink tabular-nums">{number(total)} / {number(item.target)} kg</strong></div>
          <div role="progressbar" aria-label={`Pasokan ${item.name}`} aria-valuemax={item.target} aria-valuenow={total} className="mt-2 mb-4 h-2 overflow-hidden rounded-full bg-sage"><div className="h-full origin-left animate-fill rounded-full bg-tea transition-[width] duration-500" style={{ width: `${total / item.target * 100}%` }} /></div>
          <div className="grid gap-2">
            {nextAction && <button className={primaryButton} aria-label={`${nextAction} untuk ${item.name}`} onClick={() => {
              advanceGroup(item)
              setSheet({ kind: 'group', id: item.id })
            }}>{nextAction} <Icon name="chevron" size={16} /></button>}
            <button className={softButton} aria-label={`Lihat detail ${item.name}`} onClick={() => setSheet({ kind: 'group', id: item.id })}>Lihat detail <Icon name="up" size={16} /></button>
          </div>
        </article>})}</div></Section>
      </>}
      {page === 'finance' && <div className="mt-4 grid gap-4">
        <div className="flex gap-2 rounded-[15px] border border-[#f2e8cb] bg-[#fff5df] p-3 text-[#70531e]"><Icon name="sparkle" size={17} /> Isi angka untuk melihat simulasi usaha. Pastikan semua biaya sudah dicatat.</div>
        <section className={`${card} space-y-4 p-4`}><h2 className="text-lg font-semibold">Simulasi biaya produksi</h2>
          <Field label="Hasil layak jual (kg)" name="volume" numeric min={0} value={volume} onChange={setVolume} />
          <Field label="Total biaya produksi (Rp)" name="cost" numeric min={0} value={cost} onChange={setCost} />
          <Field label="Harga jual per kg (Rp)" name="price" numeric min={0} value={price} onChange={setPrice} />
          <div className="rounded-xl border border-line bg-canvas p-4" aria-live="polite"><dl>{[['HPP per kg', qty ? rupiah(expense / qty) : '—'], ['Estimasi omzet', rupiah(revenue)], ['Estimasi laba', rupiah(profit)]].map(([label, value], i) => <div key={label} className={`flex flex-wrap justify-between gap-x-2 py-1.5 ${i === 2 ? 'mt-1 border-t border-line font-semibold text-tea' : 'text-muted'}`}><dt>{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl><p className="mt-1 text-muted">{!qty ? 'Masukkan hasil layak jual untuk menghitung HPP.' : profit > 0 ? 'Harga jual berada di atas HPP pada simulasi ini.' : profit < 0 ? 'Harga jual masih di bawah HPP.' : 'Harga jual sama dengan HPP.'}</p></div>
          <div className="space-y-2 border-t border-line pt-4" role="group" aria-label="Perbandingan biaya dan omzet">
            {([['Total biaya produksi', expense, 'bg-botanical'], ['Estimasi omzet', revenue, 'bg-tea']] as const).map(([label, amount, fill]) => (
              <div key={label}><div className="flex flex-wrap justify-between gap-x-2 text-muted"><span>{label}</span><span className="font-medium text-ink tabular-nums">{rupiah(amount)}</span></div><div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-sage"><div className={`h-full rounded-full transition-[width] duration-300 ${fill}`} style={{ width: `${(amount / Math.max(expense, revenue, 1)) * 100}%` }} /></div></div>
            ))}
          </div>
        </section>
        <div className="flex gap-3 rounded-panel bg-sage p-4 text-muted"><Icon name="leaf" /><div><p className="mb-1 text-base font-semibold text-forest">Catat semua biaya</p><p>Masukkan biaya tenaga kerja, pemetikan, pupuk, perawatan, dan transportasi agar HPP lebih akurat.</p></div></div>
      </div>}
      {page === 'orders' && <>
        <dl className={`${card} mt-4 grid grid-cols-3 divide-x divide-line px-2 py-4`}>{[['Pesanan aktif', activeCount], ['Menunggu pembayaran', paidCount], ['Selesai bulan ini', completeCount]].map(([label, count]) => <div key={label} className="flex min-w-0 flex-col gap-2 px-2"><dt className="flex-1 leading-snug wrap-break-word text-muted">{label}</dt><dd className="text-xl leading-tight font-semibold tabular-nums">{String(count).padStart(2, '0')}</dd></div>)}</dl>
        <Section tag="Daftar pesanan" title="Aktivitas terbaru"><div className="grid gap-4">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div></Section>
      </>}
      {page === 'profile' && <AccountProfile account={account} demo={demo} onUpdate={onUpdate} onLogout={() => {
        try {
          if (!demo) endSession()
          window.scrollTo(0, 0)
          onLogout()
        } catch {
          setToast('Tidak dapat mengakhiri sesi. Periksa izin penyimpanan browser.')
        }
      }} />}
      <footer className="mt-6 border-t border-line pt-4 text-muted">Prototipe · Aktivitas simulasi tersimpan per {demo ? 'sesi demo' : 'akun'} selama tab ini terbuka.</footer>
    </main>
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-[480px] justify-end px-4"><button aria-label="Catat hasil panen" className="pointer-events-auto grid size-13 place-items-center rounded-2xl border border-line bg-sage text-forest shadow-[0_6px_18px_#123d2b24] transition-colors hover:bg-[#cdded0]" onClick={() => setSheet({ kind: 'harvest' })}><Icon name="plus" size={24} /></button></div>
    <nav aria-label="Navigasi utama" className="fixed inset-x-2 bottom-[calc(.625rem+env(safe-area-inset-bottom))] z-20 mx-auto grid max-w-[448px] grid-cols-[minmax(0,1fr)_minmax(0,.8fr)_minmax(0,1.2fr)_minmax(0,1.15fr)_minmax(0,.95fr)] rounded-full border border-white/25 bg-forest/95 p-1 shadow-[0_8px_24px_#123d2b38] backdrop-blur-lg">
      {nav.map((item) => <button key={item.id} aria-current={page === item.id ? 'page' : undefined} onClick={() => navigate(item.id)} className={`flex min-h-[58px] min-w-0 flex-col items-center justify-center gap-1 rounded-full text-sm leading-tight font-medium tracking-[-0.035em] transition-colors focus-visible:outline-white ${page === item.id ? 'bg-sage text-forest' : 'text-[#f5f8f5] hover:bg-white/12'}`}><Icon name={item.icon} size={19} /><span className="max-w-full wrap-break-word">{item.label}</span></button>)}
    </nav>
    {sheet && <dialog ref={dialog} aria-labelledby="sheet-title" onCancel={(e) => { e.preventDefault(); setSheet(null) }} onClick={(e) => { if (e.target === e.currentTarget) setSheet(null) }} className="fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[26px] border border-line bg-canvas p-0 text-ink shadow-2xl open:animate-sheet backdrop:animate-veil backdrop:bg-forest/55 backdrop:backdrop-blur-sm">
      <div className="px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#d8e2da]" />
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className={eyebrow}>Connectea</p><h2 id="sheet-title" tabIndex={-1} className="mt-1 text-xl leading-tight font-semibold wrap-break-word">{sheetTitle}</h2></div><button aria-label="Tutup" onClick={() => setSheet(null)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage text-tea"><Icon name="close" /></button></div>
        {sheet.kind === 'notifications' ? <p className="mt-3 text-muted">Belum ada notifikasi baru.</p> : group ? <>
          <GroupDetails group={group} advance={() => advanceGroup(group)} contributionForm={group.status === 'Pengumpulan' && groupRemaining(group) > 0 ? (
            <form className="mt-4 space-y-3 border-t border-line pt-4" onSubmit={save}>
              <Field name="amount" label="Jumlah pasokan (kg)" placeholder="Contoh: 100" numeric min={0.00000001} required />
              <p className="text-muted">Stok tersedia: {number(stock)} kg.</p>
              <button type="submit" className={softButton}>Tambahkan pasokan <Icon name="check" size={17} /></button>
            </form>
          ) : undefined} />
        </> : <>
          <p className="mt-2 text-muted">{sheet.kind === 'opportunity' ? `Permintaan ${number(sheet.item.qty)} kg · ${rupiah(sheet.item.price)}/kg · ${sheet.item.place}` : 'Perubahan hanya berlaku selama sesi simulasi ini.'}</p>
          <form className="mt-3 space-y-3" onSubmit={save}>
            {sheet.kind === 'newGroup' && <Field name="name" label="Nama grup" placeholder="Contoh: Panen Bersama" required />}
            <Field name="amount" label={sheet.kind === 'newGroup' ? 'Target pasokan (kg)' : sheet.kind === 'harvest' ? 'Jumlah panen (kg)' : 'Jumlah pasokan (kg)'} placeholder="Contoh: 100" numeric required />
            {sheet.kind === 'harvest' && <Field name="note" label="Catatan (opsional)" placeholder="Tambahkan keterangan bila perlu" />}
            {sheet.kind === 'newGroup' && <label className="block font-bold text-muted">Tanggal kirim<input className="mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-[#f8faf8] px-3 text-ink" name="date" type="date" min={`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`} required /></label>}
            {sheet.kind === 'opportunity' && <p className="text-muted">Stok tersedia: {number(stock)} kg.</p>}
            <button className={primaryButton} type="submit">{sheet.kind === 'opportunity' ? 'Kirim penawaran (simulasi)' : 'Simpan'} <Icon name="check" size={17} /></button>
          </form>
        </>}
        <div role="status" className={toast ? 'sticky bottom-0 mt-3 rounded-xl bg-[#e9f5eb] p-3 font-bold text-tea shadow-sm' : 'sr-only'}>{toast}</div>
      </div>
    </dialog>}
    <div role="status" className={!sheet && toast ? 'pointer-events-none fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex w-max max-w-[min(400px,calc(100%-2rem))] -translate-x-1/2 items-center gap-2 rounded-full bg-[#204d3e] px-4 py-2.5 text-white shadow-lg' : 'sr-only'}>{!sheet && toast && <><Icon name="check" size={16} />{toast}</>}</div>
  </div>
}
