
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export interface AdminUser {
  email: string
  role: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  expires_in: number
  admin: AdminUser
}

export async function adminLogin(
  email: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.detail || 'Invalid email or password.')
  }

  return response.json()
}

export async function getAdminProfile(token: string): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/api/admin/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Your session has expired. Please log in again.')
  }

  return response.json()
}

export async function getAdminDashboard(token: string) {
  const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Unable to load dashboard.')
  }

  return response.json()
}

export async function getAdminRefunds(token: string) {
  const response = await fetch(`${API_BASE_URL}/api/admin/refunds`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Unable to load refund requests.')
  }

  return response.json()
}

export async function approveRefund(token: string, id: number) {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/refunds/${id}/approve`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.detail || 'Unable to approve refund.')
  }

  return response.json()
}

export async function rejectRefund(
  token: string,
  id: number,
  reason: string
) {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/refunds/${id}/reject`,
    {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.detail || 'Unable to reject refund.')
  }

  return response.json()
}
