
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageSquare, Users, MessagesSquare, CalendarDays, LogOut, Headset } from 'lucide-react'
import { getAdminDashboard } from '../../services/adminApi'

interface DashboardData {
  stats: {
    total_conversations: number
    total_customers: number
    total_messages: number
    today_conversations: number
  }
  recent_activity: {
    conversation_id: string
    customer_email: string
    updated_at: string
    message_count: number
  }[]
}

function AdminDashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = sessionStorage.getItem('nexusai_admin_token')

    if (!token) {
      navigate('/admin', { replace: true })
      return
    }

    getAdminDashboard(token)
      .then(setData)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load dashboard.')
        sessionStorage.removeItem('nexusai_admin_token')
        navigate('/admin', { replace: true })
      })
      .finally(() => setLoading(false))
  }, [navigate])

  const logout = () => {
    sessionStorage.removeItem('nexusai_admin_token')
    navigate('/admin', { replace: true })
  }

  const stats = [
    { label: 'Conversations', value: data?.stats.total_conversations ?? 0, icon: MessageSquare },
    { label: 'Customers', value: data?.stats.total_customers ?? 0, icon: Users },
    { label: 'Total Messages', value: data?.stats.total_messages ?? 0, icon: MessagesSquare },
    { label: "Today's Conversations", value: data?.stats.today_conversations ?? 0, icon: CalendarDays },
  ]

  return (
    <main className="min-h-screen bg-[#1B1B1F] text-[#E7E3DD]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#083B3A] px-6 py-5 md:px-10">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#5B0D18] p-2">
            <Headset size={23} />
          </div>
          <div>
            <h1 className="text-xl font-semibold">NexusAI Admin</h1>
            <p className="text-xs text-white/60">Support management workspace</p>
          </div>
        </div>
        <button onClick={logout} className="flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10">
          <LogOut size={16} /> Sign out
        </button>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 md:px-10">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard Overview</h2>
          <p className="mt-1 text-sm text-[#E7E3DD]/50">Monitor your customer support activity.</p>
        </div>

        {loading && <p className="text-sm text-[#E7E3DD]/60">Loading dashboard...</p>}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <article key={stat.label} className="rounded-2xl border border-white/10 bg-[#252529] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#E7E3DD]/55">{stat.label}</p>
                  <Icon size={20} className="text-[#C18A60]" />
                </div>
                <p className="mt-4 text-3xl font-semibold">{stat.value}</p>
              </article>
            )
          })}
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#252529]">
          <div className="border-b border-white/10 px-5 py-4">
            <h3 className="font-semibold">Recent Conversations</h3>
          </div>
          {!loading && data?.recent_activity.length === 0 && (
            <p className="p-5 text-sm text-[#E7E3DD]/50">No conversations yet.</p>
          )}
          {data?.recent_activity.map((item) => (
            <div key={item.conversation_id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 last:border-0">
              <div className="min-w-0">
                <p className="truncate text-sm">{item.customer_email}</p>
                <p className="mt-1 text-xs text-[#E7E3DD]/40">{item.conversation_id}</p>
              </div>
              <div className="text-right">
                <p className="text-sm">{item.message_count} messages</p>
                <p className="mt-1 text-xs text-[#E7E3DD]/40">{item.updated_at}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}

export default AdminDashboard
