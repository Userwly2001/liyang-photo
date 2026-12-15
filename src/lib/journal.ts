// Derive a display excerpt from published Markdown without changing stored content.
export function getJournalExcerpt(content: string, limit = 140) {
  const plain = content
    .replace(
      /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/,
      (block, metadata: string) =>
        /^(?:title|date|tags):/m.test(metadata) ? '' : block
    )
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^\n]*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^\n]*?\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const characters = Array.from(plain)
  return characters.length > limit
    ? `${characters.slice(0, limit).join('')}…`
    : plain
}
