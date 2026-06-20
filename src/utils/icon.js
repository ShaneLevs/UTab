/**
 * Generate a fallback SVG icon with the first letter of the name
 */
export function fallbackIcon (name) {
  const letter = (name || '?')[0].toUpperCase()
  const colors = ['#58a4f6', '#f5576c', '#38ef7d', '#faad14', '#764ba2', '#f093fb', '#4ecca3', '#ff6b6b']
  const color = colors[letter.charCodeAt(0) % colors.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${color}"/><text x="64" y="64" text-anchor="middle" dominant-baseline="central" fill="white" font-size="64" font-family="-apple-system,sans-serif" font-weight="500">${letter}</text></svg>`
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}
