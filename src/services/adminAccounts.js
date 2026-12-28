import { supabase } from './supabase'

async function request(path, { method = 'GET', body } = {}) {
  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')
  if (!apiUrl) throw new Error('The admin API URL is not configured.')

  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.access_token) throw new Error('Your session expired. Sign in again.')

  let response
  try {
    response = await fetch(`${apiUrl}/api/admin/accounts${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      credentials: 'omit',
      cache: 'no-store',
    })
  } catch {
    throw new Error('The admin service could not be reached. Check the connection and try again.')
  }

  if (response.status === 204) return null

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('The admin service returned an invalid response.')
  }
  if (!response.ok) throw new Error(result.error ?? 'The account request could not be completed.')
  return result
}

export async function listAdminAccounts() {
  return request('/')
}

export async function createAdminAccount(email, temporaryPassword) {
  return request('/', {
    method: 'POST',
    body: { email, temporary_password: temporaryPassword },
  })
}

export async function changeOwnAdminEmail(email, currentPassword) {
  return request('/email', {
    method: 'PATCH',
    body: { email, current_password: currentPassword },
  })
}

export async function removeAdminAccount(userId) {
  return request(`/${encodeURIComponent(userId)}`, { method: 'DELETE' })
}
