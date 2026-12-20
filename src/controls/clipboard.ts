/**
 * Copies text to the clipboard. navigator.clipboard only exists in secure contexts
 * (https/localhost); on plain http the (deprecated, but still supported) execCommand fallback is
 * used. Never throws; returns whether it worked.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to the fallback
  }
  try {
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.setAttribute('readonly', '')
    textArea.style.position = 'fixed'
    textArea.style.opacity = '0'
    document.body.appendChild(textArea)
    textArea.select()
    const success = document.execCommand('copy')
    document.body.removeChild(textArea)
    return success
  } catch {
    return false
  }
}

/** splits a pasted list of values: by the separator, new lines and tabs (empty parts dropped) */
export function splitValueList(text: string, separator: string = ','): string[] {
  const escaped: string = separator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text
    .split(new RegExp(`${escaped}|\\r?\\n|\\t`))
    .map((p) => p.trim())
    .filter((p) => p != '')
}
