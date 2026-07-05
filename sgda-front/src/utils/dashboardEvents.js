// src/utils/dashboardEvents.js
export const COMPTABLE_REFRESH_EVENT = 'comptable:refresh'

export function emitComptableRefresh() {
  window.dispatchEvent(new Event(COMPTABLE_REFRESH_EVENT))
}