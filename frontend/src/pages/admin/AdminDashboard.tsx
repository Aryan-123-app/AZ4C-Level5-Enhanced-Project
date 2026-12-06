
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MessageSquare,
  Users,
  MessagesSquare,
  CalendarDays,
  LogOut,
  Headset,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react'

import {
  getAdminDashboard,
  getAdminRefunds,
  approveRefund,
  rejectRefund,
} from '../../services/adminapi'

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

interface RefundRequest {
  id: number
  customer_email: string
  order_id: string
  amount: number
  reason: string
  status: string
  created_at?: string
  reviewer_email?: string
  refund_id?: string
  failure_reason?: string
}

interface RefundsResponse {
  total: number
  refunds: RefundRequest[]
}

function AdminDashboard() {
  const navigate = useNavigate()

  const [data, setData] = useState<DashboardData | null>(null)
  const [refunds, setRefunds] = useState<RefundRequest[]>([])
  const [error, setError] = useState('')
  const [refundError, setRefundError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refundsLoading, setRefundsLoading] = useState(true)
  const [actionId, setActionId] = useState<number | null>(null)
  const [rejectReasons, setRejectReasons] = useState<Record<number, string>>({})
  const [successMessage, setSuccessMessage] = useState('')

  const loadRefunds = useCallback(async (token: string) => {
    setRefundsLoading(true)
    setRefundError('')

    try {
      const result = await getAdminRefunds(token)

        const refundList = Array.isArray(result)
        ? result
        : Array.isArray(result?.refunds)
            ? result.refunds
            : []

        setRefunds(refundList)
    } catch (err) {
      setRefundError(
        err instanceof Error ? err.message : 'Unable to load refund requests.'
      )
    } finally {
      setRefundsLoading(false)
    }
  }, [])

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

    loadRefunds(token)
  }, [navigate, loadRefunds])

  const logout = () => {
    sessionStorage.removeItem('nexusai_admin_token')
    navigate('/admin', { replace: true })
  }

  const handleApprove = async (id: number) => {
    const token = sessionStorage.getItem('nexusai_admin_token')
    if (!token) return

    setActionId(id)
    setRefundError('')
    setSuccessMessage('')

    try {
      await approveRefund(token, id)
      setSuccessMessage(`Refund request #${id} approved successfully.`)
      await loadRefunds(token)
    } catch (err) {
      setRefundError(err instanceof Error ? err.message : 'Unable to approve refund.')
    } finally {
      setActionId(null)
    }
  }

  const handleReject = async (id: number) => {
    const token = sessionStorage.getItem('nexusai_admin_token')
    const reason = rejectReasons[id]?.trim()

    if (!token || !reason) {
      setRefundError('Please enter a reason before rejecting the request.')
      return
    }

    setActionId(id)
    setRefundError('')
    setSuccessMessage('')

    try {
      await rejectRefund(token, id, reason)
      setSuccessMessage(`Refund request #${id} rejected.`)
      setRejectReasons((previous) => ({ ...previous, [id]: '' }))
      await loadRefunds(token)
    } catch (err) {
      setRefundError(err instanceof Error ? err.message : 'Unable to reject refund.')
    } finally {
      setActionId(null)
    }
  }

  const stats = [
    { label: 'Conversations', value: data?.stats.total_conversations ?? 0, icon: MessageSquare },
    { label: 'Customers', value: data?.stats.total_customers ?? 0, icon: Users },
    { label: 'Total Messages', value: data?.stats.total_messages ?? 0, icon: MessagesSquare },
    { label: "Today's Conversations", value: data?.stats.today_conversations ?? 0, icon: CalendarDays },
  ]

  const statusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'processed':
        return 'bg-emerald-500/15 text-emerald-300'
      case 'rejected':
      case 'failed':
        return 'bg-red-500/15 text-red-300'
      default:
        return 'bg-amber-500/15 text-amber-300'
    }
  }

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

        <button
          onClick={logout}
          className="flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
        >
          <LogOut size={16} /> Sign out
        </button>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 md:px-10">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard Overview</h2>
          <p className="mt-1 text-sm text-[#E7E3DD]/50">
            Monitor your customer support activity.
          </p>
        </div>

        {loading && <p className="text-sm text-[#E7E3DD]/60">Loading dashboard...</p>}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon

            return (
              <article
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-[#252529] p-5"
              >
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
            <div
              key={item.conversation_id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 last:border-0"
            >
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

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#252529]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <h3 className="font-semibold">Refund Requests</h3>
              <p className="mt-1 text-xs text-[#E7E3DD]/45">
                Review and manage customer refund requests.
              </p>
            </div>

            <button
              onClick={() => {
                const token = sessionStorage.getItem('nexusai_admin_token')
                if (token) loadRefunds(token)
              }}
              disabled={refundsLoading}
              className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw size={14} className={refundsLoading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {refundError && (
            <p role="alert" className="border-b border-white/5 px-5 py-3 text-sm text-red-300">
              {refundError}
            </p>
          )}

          {successMessage && (
            <p role="status" className="border-b border-white/5 px-5 py-3 text-sm text-emerald-300">
              {successMessage}
            </p>
          )}

          {refundsLoading && (
            <p className="p-5 text-sm text-[#E7E3DD]/50">Loading refund requests...</p>
          )}

          {!refundsLoading && refunds.length === 0 && !refundError && (
            <div className="p-8 text-center">
              <Clock size={28} className="mx-auto mb-3 text-[#C18A60]" />
              <p className="text-sm text-[#E7E3DD]/60">No refund requests found.</p>
            </div>
          )}

          <div className="divide-y divide-white/5">
            {refunds.map((refund) => (
              <article key={refund.id} className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">Request #{refund.id}</p>
                    <p className="mt-1 text-xs text-[#E7E3DD]/50">
                      {refund.customer_email}
                    </p>
                  </div>

                  <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyle(refund.status)}`}>
                    {refund.status}
                  </span>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-[#E7E3DD]/40">Order ID</p>
                    <p className="mt-1">{refund.order_id}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#E7E3DD]/40">Refund amount</p>
                    <p className="mt-1">₹{Number(refund.amount).toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#E7E3DD]/40">Submitted</p>
                    <p className="mt-1">{refund.created_at || 'Not available'}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[#E7E3DD]/40">Reason</p>
                  <p className="mt-1 text-sm text-[#E7E3DD]/80">{refund.reason}</p>
                </div>

                {refund.refund_id && (
                  <p className="text-xs text-emerald-300">
                    Reference: {refund.refund_id}
                  </p>
                )}

                {refund.failure_reason && (
                  <p className="text-xs text-red-300">
                    Rejection reason: {refund.failure_reason}
                  </p>
                )}

                {refund.status.toLowerCase() === 'pending' && (
                  <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`reject-reason-${refund.id}`}
                        className="mb-2 block text-xs text-[#E7E3DD]/55"
                      >
                        Rejection reason (required to reject)
                      </label>
                      <input
                        id={`reject-reason-${refund.id}`}
                        value={rejectReasons[refund.id] ?? ''}
                        onChange={(event) =>
                          setRejectReasons((previous) => ({
                            ...previous,
                            [refund.id]: event.target.value,
                          }))
                        }
                        placeholder="Enter reason..."
                        maxLength={500}
                        className="w-full rounded-lg border border-white/10 bg-[#1B1B1F] px-3 py-2 text-sm outline-none focus:border-[#C18A60]"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(refund.id)}
                        disabled={actionId !== null}
                        className="flex items-center gap-2 rounded-lg bg-[#083B3A] px-4 py-2 text-sm hover:bg-[#0A504D] disabled:opacity-50"
                      >
                        <CheckCircle size={15} />
                        {actionId === refund.id ? 'Processing...' : 'Approve'}
                      </button>

                      <button
                        onClick={() => handleReject(refund.id)}
                        disabled={actionId !== null || !(rejectReasons[refund.id] ?? '').trim()}
                        className="flex items-center gap-2 rounded-lg border border-red-400/30 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="border-t border-white/10 px-5 py-3">
            <p className="text-xs text-[#E7E3DD]/40">
              Demo mode: approvals update the request status only. No actual payment or money transfer is made.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default AdminDashboard
