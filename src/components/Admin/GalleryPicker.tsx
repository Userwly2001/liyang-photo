'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

interface PickerPhoto {
  id: string
  title: string
  category: string
  imageUrl: string
  thumbnailUrl?: string | null
  width?: number | null
  height?: number | null
  groupId?: string | null
}

interface PickerGroup {
  id: string
  title: string
  category: string
  photos: PickerPhoto[]
}

interface GalleryPickerProps {
  getToken: () => string | null
  onClose: () => void
  onInsert: (markdown: string) => void
  onSelectCover?: (url: string) => void
}

export default function GalleryPicker({ getToken, onClose, onInsert, onSelectCover }: GalleryPickerProps) {
  const [photos, setPhotos] = useState<PickerPhoto[]>([])
  const [groups, setGroups] = useState<PickerGroup[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [groupId, setGroupId] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadMedia = useCallback(async () => {
    const token = getToken()
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [photoResponse, groupResponse] = await Promise.all([
        fetch('/api/admin/photos?limit=100', { headers }),
        fetch('/api/admin/groups', { headers }),
      ])
      const [photoData, groupData] = await Promise.all([photoResponse.json(), groupResponse.json()])
      if (!photoResponse.ok || !groupResponse.ok) throw new Error('相册素材加载失败')
      setPhotos(photoData.data || [])
      setGroups(groupData.data || [])
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '相册素材加载失败')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    queueMicrotask(() => { void loadMedia() })
  }, [loadMedia])

  const filteredPhotos = useMemo(() => photos.filter((photo) => {
    const matchesGroup = groupId === 'all' || (groupId === 'ungrouped' ? !photo.groupId : photo.groupId === groupId)
    const matchesQuery = !query.trim() || photo.title.toLowerCase().includes(query.trim().toLowerCase())
    return matchesGroup && matchesQuery
  }), [groupId, photos, query])

  const selectedPhotos = selected.map((id) => photos.find((photo) => photo.id === id)).filter(Boolean) as PickerPhoto[]

  const insertPhotos = () => {
    if (selectedPhotos.length === 0) return
    const markdown = selectedPhotos.map((photo) => {
      const src = photo.imageUrl
      return `![${photo.title}](${src} "photo:${photo.id}")`
    }).join('\n\n')
    onInsert(markdown)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm" onClick={onClose}>
      <section className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0b] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="font-semibold">从相册选择</h3>
            <p className="mt-1 text-xs text-white/35">选择的照片会保留作品详情链接</p>
          </div>
          <button type="button" onClick={onClose} className="h-9 w-9 rounded-full bg-white/5 text-white/50 hover:bg-white/10 hover:text-white" aria-label="关闭相册">×</button>
        </header>

        <div className="grid gap-3 border-b border-white/10 p-4 sm:grid-cols-[220px_1fr]">
          <select value={groupId} onChange={(event) => setGroupId(event.target.value)} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-sm text-white/70 outline-none">
            <option value="all">全部作品</option>
            <option value="ungrouped">未分组</option>
            {groups.map((group) => <option key={group.id} value={group.id}>{group.title}</option>)}
          </select>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索照片标题" className="rounded-lg border border-white/10 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-white/20 focus:border-white/30" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading ? <p className="py-20 text-center text-sm text-white/30">正在加载相册…</p> : error ? <p className="py-20 text-center text-sm text-danger">{error}</p> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {filteredPhotos.map((photo) => {
                const active = selected.includes(photo.id)
                return (
                  <button key={photo.id} type="button" onClick={() => setSelected((current) => active ? current.filter((id) => id !== photo.id) : [...current, photo.id])} className={`group overflow-hidden rounded-xl border text-left transition ${active ? 'border-accent ring-1 ring-accent' : 'border-white/10 hover:border-white/30'}`}>
                    <div className="aspect-[4/3] overflow-hidden bg-white/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo.thumbnailUrl || photo.imageUrl} alt={photo.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="truncate text-xs text-white/65">{photo.title}</span>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${active ? 'bg-accent text-black' : 'border border-white/20 text-transparent'}`}>✓</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
          <span className="text-xs text-white/35">已选择 {selected.length} 张</span>
          <div className="flex gap-2">
            {onSelectCover && selectedPhotos.length === 1 && <button type="button" onClick={() => { onSelectCover(selectedPhotos[0].imageUrl); onClose() }} className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white/65 hover:bg-white/15">设为封面</button>}
            <button type="button" onClick={insertPhotos} disabled={selected.length === 0} className="rounded-lg bg-white/15 px-4 py-2 text-sm hover:bg-white/25 disabled:opacity-30">插入正文</button>
          </div>
        </footer>
      </section>
    </div>
  )
}
