// Shared status → i18n key map, consumed both by useApiError.js (inline form
// alerts) and axios.js (fills in a friendly message for infra-level errors
// that reach a composable's own generic toast). Keeping one source avoids
// the two drifting into different wording for the same status code.
export const API_ERROR_STATUS_KEYS = {
  400: 'errors.api.bad_request',
  401: 'errors.api.unauthorized',
  403: 'errors.api.forbidden',
  404: 'errors.api.not_found',
  409: 'errors.api.conflict',
  422: 'errors.api.validation',
  429: 'errors.api.too_many_requests',
  500: 'errors.api.server_error',
  502: 'errors.api.unavailable',
  503: 'errors.api.unavailable',
  504: 'errors.api.gateway_timeout',
}

export function getApiErrorMessageKey(status) {
  return API_ERROR_STATUS_KEYS[status] ?? (status === 0 ? 'errors.api.no_connection' : 'errors.api.unknown')
}
