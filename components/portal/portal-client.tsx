'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'


const ONLINE_WINDOW_MS = 3 * 60 * 1000
const MAX_VISIBLE = 500

type Device = {
  id: string
  deviceName: string
  androidVersion: string
  serviceRunning: boolean
  lastSeenMs: number | null
  logCount: number
}

type LogEntry = {
  id: string
  ts: string
  createdAtMs: number | null
  level: string
  tag: string
  message: string
  app: string | null
}

const LEVELS = ['VERBOSE', 'DEBUG', 'INFO', 'WARN', 'ERROR'] as const

const SCREEN_TAGS = new Set(['ScreenLog', 'InstaActivity', 'InstaNav'])

const APPS = ['instagram', 'whatsapp', 'snapchat'] as const

const APP_COLOR: Record<string, string> = {
  instagram: 'text-pink-400',
  whatsapp: 'text-green-400',
  snapchat: 'text-yellow-300',
}

const LEVEL_COLOR: Record<string, string> = {
  VERBOSE: 'text-zinc-500',
  DEBUG: 'text-cyan-400',
  INFO: 'text-green-400',
  WARN: 'text-amber-400',
  ERROR: 'text-red-400',
}

const LEVEL_LETTER: Record<string, string> = {
  VERBOSE: 'V',
  DEBUG: 'D',
  INFO: 'I',
  WARN: 'W',
  ERROR: 'E',
}

function toMs(v: unknown): number | null {
  if (v && typeof v === 'object' && 'toDate' in v) {
    return (v as { toDate: () => Date }).toDate().getTime()
  }
  return null
}

function pad(n: number, w = 2) {
  return String(n).padStart(w, '0')
}

function logcatTimestamp(ms: number | null, fallback: string): string {
  if (ms == null) return fallback
  const d = new Date(ms)
  return (
    `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.` +
    `${pad(d.getMilliseconds(), 3)}`
  )
}

function timeAgo(ms: number | null, now: number): string {
  if (ms == null) return 'never'
  const diff = Math.max(0, now - ms)
  if (diff < 60_000) return `${Math.floor(diff / 1000)}s ago`
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  return `${Math.floor(diff / 86_400_000)}d ago`
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dayLabel(ms: number): string {
  const d = new Date(ms)
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function PortalClient() {
  return <LogcatPortal />
}


function LogcatPortal() {
  const [devices, setDevices] = useState<Device[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [paused, setPaused] = useState(false)
  const [autoscroll, setAutoscroll] = useState(true)
  const [levelFilter, setLevelFilter] = useState<Set<string>>(new Set(LEVELS))
  const [search, setSearch] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [connected, setConnected] = useState(false)
  const [view, setView] = useState<'debug' | 'screen'>('debug')
  const [appFilter, setAppFilter] = useState<string>('all')

  const pausedRef = useRef(false)
  const pendingRef = useRef<LogEntry[] | null>(null)
  const logEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    pausedRef.current = paused
    if (!paused && pendingRef.current) {
      setLogs(pendingRef.current)
      pendingRef.current = null
    }
  }, [paused])

  // Ticking clock for "x ago" / online dot
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [])

  // Devices listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'deviceLogs'),
      (snap) => {
        setConnected(true)
        const list: Device[] = snap.docs.map((d) => {
          const data = d.data()
          return {
            id: d.id,
            deviceName: data.deviceName ?? d.id,
            androidVersion: data.androidVersion ?? '',
            serviceRunning: data.serviceRunning === true,
            lastSeenMs: toMs(data.lastSeen),
            logCount: typeof data.logCount === 'number' ? data.logCount : 0,
          }
        })
        list.sort((a, b) => (b.lastSeenMs ?? 0) - (a.lastSeenMs ?? 0))
        setDevices(list)
        setSelectedId((prev) =>
          prev && list.some((d) => d.id === prev)
            ? prev
            : (list[0]?.id ?? null),
        )
      },
      () => setConnected(false),
    )
    return unsub
  }, [])

  // Logs listener for selected device
  useEffect(() => {
    if (!selectedId) {
      setLogs([])
      return
    }
    setLogs([])
    pendingRef.current = null
    const q = query(
      collection(db, 'deviceLogs', selectedId, 'logs'),
      orderBy('createdAt', 'desc'),
      limit(MAX_VISIBLE),
    )
    const unsub = onSnapshot(q, (snap) => {
        const entries: LogEntry[] = snap.docs.map((d) => {
        const data = d.data()
        return {
          id: d.id,
          ts: typeof data.ts === 'string' ? data.ts : '',
          createdAtMs: toMs(data.createdAt),
          level: typeof data.level === 'string' ? data.level : 'DEBUG',
          tag: typeof data.tag === 'string' ? data.tag : '',
          message: typeof data.message === 'string' ? data.message : '',
          app: typeof data.app === 'string' ? data.app : null,
        }
      })
      if (pausedRef.current) {
        pendingRef.current = entries
        return
      }
      setLogs(entries)
    })
    return unsub
  }, [selectedId])

  // Auto-scroll
  useEffect(() => {
    if (autoscroll && !paused) {
      logEndRef.current?.scrollIntoView({ block: 'end' })
    }
  }, [logs, autoscroll, paused, view, appFilter])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    // logs arrive newest-first; render oldest-first like logcat
    const asc = [...logs].reverse()
    return asc.filter((l) => {
      if (!levelFilter.has(l.level)) return false
      if (!term) return true
      return (
        l.tag.toLowerCase().includes(term) ||
        l.message.toLowerCase().includes(term)
      )
    })
  }, [logs, levelFilter, search])

  const screenEntries = useMemo(() => {
    const term = search.trim().toLowerCase()
    const asc = [...logs].reverse()
    return asc.filter((l) => {
      if (!SCREEN_TAGS.has(l.tag)) return false
      if (appFilter !== 'all' && l.app !== appFilter) return false
      if (!term) return true
      return (
        l.message.toLowerCase().includes(term) ||
        (l.app ?? '').includes(term) ||
        l.tag.toLowerCase().includes(term)
      )
    })
  }, [logs, appFilter, search])

  const screenGroups = useMemo(() => {
    const groups: { key: string; label: string; items: LogEntry[] }[] = []
    for (const l of screenEntries) {
      const key = l.createdAtMs != null ? dayLabel(l.createdAtMs) : 'pending…'
      const last = groups[groups.length - 1]
      if (last && last.key === key) last.items.push(l)
      else groups.push({ key, label: key, items: [l] })
    }
    return groups
  }, [screenEntries])

  const selected = devices.find((d) => d.id === selectedId) ?? null

  function toggleLevel(level: string) {
    setLevelFilter((prev) => {
      const next = new Set(prev)
      if (next.has(level)) next.delete(level)
      else next.add(level)
      return next
    })
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-950 font-mono text-sm text-zinc-200">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-4 py-2">
        <span className="text-zinc-100">SimSam Device Portal</span>
        <span
          className={`h-2 w-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}
          title={connected ? 'connected' : 'disconnected'}
        />
        <span className="text-xs text-zinc-500">
          {connected ? 'live' : 'reconnecting…'}
        </span>
        <div className="ml-4 flex items-center gap-1">
          {(['debug', 'screen'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded px-2 py-1 text-xs ${
                view === v
                  ? 'bg-zinc-700 text-zinc-100'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {v === 'debug' ? 'debug' : 'screen'}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={autoscroll}
              onChange={(e) => setAutoscroll(e.target.checked)}
              className="accent-green-600"
            />
            autoscroll
          </label>
          <button
            onClick={() => setPaused((p) => !p)}
            className={`rounded px-2 py-1 text-xs ${
              paused
                ? 'bg-amber-900 text-amber-200'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {paused ? `paused${pendingRef.current ? ` (+${pendingRef.current.length})` : ''}` : 'pause'}
          </button>
          <button
            onClick={async () => {
              await fetch('/api/login', { method: 'DELETE' })
              window.location.href = '/login'
            }}
            className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-700"
          >
            lock
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Device sidebar */}
        <aside className="flex w-72 shrink-0 flex-col border-r border-zinc-800 bg-zinc-900">
          <div className="border-b border-zinc-800 px-3 py-2 text-xs uppercase tracking-wider text-zinc-500">
            devices ({devices.length})
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {devices.length === 0 && (
              <p className="px-3 py-4 text-xs text-zinc-600">
                no devices yet — start the accessibility service
              </p>
            )}
            {devices.map((d) => {
              const online =
                d.lastSeenMs != null && now - d.lastSeenMs < ONLINE_WINDOW_MS
              const isSelected = d.id === selectedId
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={`block w-full border-b border-zinc-800/60 px-3 py-2 text-left ${
                    isSelected ? 'bg-zinc-800' : 'hover:bg-zinc-850'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        online ? 'bg-green-500' : 'bg-zinc-600'
                      }`}
                    />
                    <span className="truncate text-zinc-100">{d.deviceName}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between pl-4 text-[11px] text-zinc-500">
                    <span>{d.androidVersion}</span>
                    <span>{timeAgo(d.lastSeenMs, now)}</span>
                  </div>
                  <div className="pl-4 text-[11px]">
                    <span
                      className={
                        d.serviceRunning ? 'text-green-500' : 'text-zinc-600'
                      }
                    >
                      service {d.serviceRunning ? 'running' : 'stopped'}
                    </span>
                    <span className="text-zinc-600"> · {d.logCount} logs</span>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Log pane */}
        <main className="flex min-w-0 flex-1 flex-col">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-900/50 px-3 py-1.5">
            {view === 'debug'
              ? LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => toggleLevel(lvl)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                      levelFilter.has(lvl)
                        ? `${LEVEL_COLOR[lvl]} bg-zinc-800`
                        : 'text-zinc-600 hover:text-zinc-400'
                    }`}
                  >
                    {LEVEL_LETTER[lvl]}
                  </button>
                ))
              : ['all', ...APPS].map((a) => (
                  <button
                    key={a}
                    onClick={() => setAppFilter(a)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                      appFilter === a
                        ? `${APP_COLOR[a] ?? 'text-zinc-300'} bg-zinc-800`
                        : 'text-zinc-600 hover:text-zinc-400'
                    }`}
                  >
                    {a}
                  </button>
                ))}
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={view === 'debug' ? 'filter tag / text…' : 'search timeline…'}
              className="ml-2 w-56 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 outline-none focus:border-zinc-500"
            />
            <span className="ml-auto text-[11px] text-zinc-600">
              {(view === 'debug' ? filtered.length : screenEntries.length)} / {logs.length} entries
            </span>
          </div>

          {/* Log lines */}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-1">
            {!selected && (
              <p className="mt-4 text-zinc-600">select a device</p>
            )}
            {view === 'debug' ? (
              <>
                {selected && filtered.length === 0 && (
                  <p className="mt-4 text-zinc-600">no log entries</p>
                )}
                {filtered.map((l) => (
                  <div
                    key={l.id}
                    className="whitespace-pre-wrap break-all leading-snug"
                  >
                    <span className="text-zinc-600">
                      {logcatTimestamp(l.createdAtMs, l.ts)}{' '}
                    </span>
                    <span className={`font-bold ${LEVEL_COLOR[l.level] ?? 'text-zinc-400'}`}>
                      {LEVEL_LETTER[l.level] ?? '?'}
                    </span>
                    <span className="text-zinc-500">/{l.tag}: </span>
                    <span className="text-zinc-200">{l.message}</span>
                  </div>
                ))}
              </>
            ) : (
              <>
                {selected && screenGroups.length === 0 && (
                  <p className="mt-4 text-zinc-600">no screen events yet</p>
                )}
                {screenGroups.map((g) => (
                  <div key={g.key}>
                    <div className="mb-1 mt-3 border-b border-zinc-800 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      {g.label}
                    </div>
                    {g.items.map((l) => (
                      <div
                        key={l.id}
                        className="whitespace-pre-wrap break-all leading-snug"
                      >
                        <span className="text-zinc-600">
                          {logcatTimestamp(l.createdAtMs, l.ts)}{' '}
                        </span>
                        {l.tag === 'ScreenLog' ? (
                          <>
                            <span className={`font-bold ${APP_COLOR[l.app ?? ''] ?? 'text-zinc-400'}`}>
                              {l.app ?? 'screen'}
                            </span>
                            <span className="text-zinc-500">: </span>
                            <span className="text-zinc-200">{l.message}</span>
                          </>
                        ) : (
                          <span className="text-zinc-600">
                            {l.tag === 'InstaActivity' ? 'insta · ' : 'nav · '}
                            {l.message}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}
            <div ref={logEndRef} />
          </div>

          {/* Status bar */}
          <div className="flex items-center gap-4 border-t border-zinc-800 bg-zinc-900 px-3 py-1 text-[11px] text-zinc-500">
            <span>{selected?.deviceName ?? '—'}</span>
            {selected && (
              <>
                <span>{selected.androidVersion}</span>
                <span
                  className={
                    selected.serviceRunning ? 'text-green-500' : 'text-zinc-600'
                  }
                >
                  {selected.serviceRunning ? '● service running' : '○ service stopped'}
                </span>
                <span>last seen {timeAgo(selected.lastSeenMs, now)}</span>
              </>
            )}
            {paused && <span className="ml-auto text-amber-500">PAUSED</span>}
          </div>
        </main>
      </div>
    </div>
  )
}
