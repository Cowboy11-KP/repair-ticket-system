const prefix = 'repairdesk:intake:'

export function draftKey(username, deviceId) {
  return prefix + JSON.stringify([username, deviceId ?? null])
}

export function readDraft(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key))
  } catch {
    return null
  }
}

export function writeDraft(key, form) {
  try {
    if (form) sessionStorage.setItem(key, JSON.stringify(form))
    else sessionStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function clearIntakeDrafts() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(prefix)) sessionStorage.removeItem(key)
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }
}
