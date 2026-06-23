/**
 * 将原始 SVG 字符串转为 data URI，方便用作 <img src>
 */
export function svgToDataUri (svg) {
  if (!svg) return ''
  if (svg.startsWith('data:') || svg.startsWith('http')) return svg
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}

/**
 * Generate a fallback SVG icon with the first 1-2 characters of the name
 */
export function fallbackIcon (name) {
  const chars = (name || '?').slice(0, 2)
  const colors = ['#58a4f6', '#f5576c', '#38ef7d', '#faad14', '#764ba2', '#f093fb', '#4ecca3', '#ff6b6b']
  const color = colors[chars.charCodeAt(0) % colors.length]
  // 根据字符数动态调整字体大小
  const fontSize = chars.length > 1 ? 44 : 64
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${color}"/><text x="64" y="64" text-anchor="middle" dominant-baseline="central" fill="white" font-size="${fontSize}" font-family="-apple-system,sans-serif" font-weight="500">${chars}</text></svg>`
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}
