// Set REACT_APP_API_BASE_URL to point the client at a deployed API.
// In development, fall back to the local server (see server/.env).
// In production builds, default to same-origin requests so deployed apps don't
// call localhost unless an explicit API base URL is configured.
const DEFAULT_API_BASE_URL =
  process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '';

export const API_BASE_URL = (
  process.env.REACT_APP_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

const CONFIGURED_PUBLIC_URL = (process.env.REACT_APP_PUBLIC_URL || '').replace(/\/+$/, '');

export const getPublicBaseUrl = () => {
  if (CONFIGURED_PUBLIC_URL) return CONFIGURED_PUBLIC_URL;
  return typeof window !== 'undefined' ? window.location.origin : '';
};

export const buildFormUrl = (publicId) => `${getPublicBaseUrl()}/f/${publicId}`;

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const TICKET_TYPE_OPTIONS = [
  { value: 'task', label: 'Task' },
  { value: 'request', label: 'Request' },
  { value: 'bug', label: 'Bug' },
  { value: 'incident', label: 'Incident' },
];

export const TICKET_STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'on-hold', label: 'On Hold' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const toApiEnumValue = (value) => String(value ?? '').toUpperCase().replace(/[- ]/g, '_');