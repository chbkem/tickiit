import { API_BASE_URL } from '../lib/constants';

export async function batchDeleteTickets(ids, token) {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error('At least one ticket ID is required');
  }

  const response = await fetch(`${API_BASE_URL}/api/tickets/batch-delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ids }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Failed to delete tickets');
  }

  return response.json();
}
