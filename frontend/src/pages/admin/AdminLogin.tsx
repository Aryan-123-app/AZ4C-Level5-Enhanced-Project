
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Mail, Lock, LoaderCircle } from 'lucide-react'
import { adminLogin } from '../../services/adminApi'

function AdminLogin() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const data = await adminLogin(email, password)

      sessionStorage.setItem('nexusai_admin_token', data.access_token)

      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1B1B1F] px-5 py-10 text-[#E7E3DD]">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5B0D18]">
            <ShieldCheck size={28} />
          </div>

          <h1 className="text-3xl font-semibold tracking-tight">NexusAI</h1>

          <p className="mt-2 text-sm text-[#E7E3DD]/50">
            Administration Portal
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-white/10 bg-[#252529] p-7 shadow-2xl"
        >
          <div>
            <h2 className="text-xl font-semibold">Admin Sign In</h2>

            <p className="mt-1 text-sm text-[#E7E3DD]/50">
              Sign in to manage your support workspace.
            </p>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm text-[#E7E3DD]/70">
              Email address
            </span>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#1B1B1F] px-4">
              <Mail size={17} className="text-[#8A4E2A]" />

              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@nexusai.local"
                autoComplete="username"
                className="w-full bg-transparent py-3 text-sm outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-[#E7E3DD]/70">
              Password
            </span>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#1B1B1F] px-4">
              <Lock size={17} className="text-[#8A4E2A]" />

              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                className="w-full bg-transparent py-3 text-sm outline-none"
              />
            </div>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5B0D18] py-3 font-medium transition hover:bg-[#741323] disabled:opacity-50"
          >
            {loading && (
              <LoaderCircle size={18} className="animate-spin" />
            )}

            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#E7E3DD]/30">
          NexusAI · Secure Administration
        </p>
      </div>
    </main>
  )
}

export default AdminLogin
