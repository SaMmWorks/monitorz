'use client'

import { useState } from 'react'

export function LoginForm() {
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(false)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: value }),
      })
      if (res.ok) {
        location.reload() // cookie is set → gate lets you through
      } else {
        setError(true)
        setValue('')
      }
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-lg border border-zinc-800 bg-zinc-900 p-6"
      >
        <h1 className="mb-1 font-mono text-lg text-zinc-100">SimSam Device Portal</h1>
        <p className="mb-4 font-mono text-xs text-zinc-500">password required</p>
        <input
          type="password"
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(false)
          }}
          placeholder="password"
          className={`mb-3 w-full rounded border bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 outline-none ${
            error ? 'border-red-600' : 'border-zinc-700 focus:border-zinc-500'
          }`}
        />
        {error && (
          <p className="mb-3 font-mono text-xs text-red-400">wrong password</p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-red-900 py-2 font-mono text-sm text-zinc-100 hover:bg-red-800 disabled:opacity-50"
        >
          {loading ? 'checking…' : 'unlock'}
        </button>
      </form>
    </div>
  )
}