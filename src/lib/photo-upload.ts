const MAX_PHOTO_BYTES = 20 * 1024 * 1024

type SendPhoto = (
  body: FormData,
  token: string,
  onProgress: (fraction: number) => void
) => Promise<void>

export class PhotoUploadError extends Error {
  constructor(message: string, readonly completed: number) {
    super(message)
    this.name = 'PhotoUploadError'
  }
}

export function photoFilenameTitle(file: File) {
  return file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || '照片'
}

export const sendPhotoRequest: SendPhoto = (body, token, onProgress) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/admin/photos')
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total)
    }
    xhr.onload = () => {
      let data: { success?: boolean; error?: string } | null = null
      try { data = JSON.parse(xhr.responseText) } catch { /* Proxies may return an empty or HTML error response. */ }
      if (xhr.status >= 200 && xhr.status < 300 && data?.success === true) {
        resolve()
      } else if (xhr.status === 413) {
        reject(new Error('上传请求超过服务器限制，请确认单张照片不超过 20 MiB，并刷新后台后重试。'))
      } else if (xhr.status === 401) {
        reject(new Error('登录已过期，请重新登录后上传。'))
      } else {
        reject(new Error(data?.error || `上传失败（HTTP ${xhr.status}），请刷新照片列表确认上传结果后重试。`))
      }
    }
    xhr.onerror = () => reject(new Error('上传连接中断，请先刷新照片列表确认结果，避免重复上传。'))
    xhr.onabort = () => reject(new Error('上传已取消，请先确认照片列表中的上传结果。'))
    xhr.send(body)
  })

// Keep one photo per request so the selection can exceed the proxy's body limit.
// Stop at the first error; never automatically retry a possibly committed upload.
export async function uploadPhotoFiles(
  formData: FormData,
  token: string,
  onProgress: (percent: number) => void,
  send: SendPhoto = sendPhotoRequest
) {
  const files = formData.getAll('files').filter((value): value is File => value instanceof File)
  if (files.length === 0 || files.length > 30) throw new PhotoUploadError('请选择 1–30 张照片。', 0)
  for (const file of files) {
    if (!file.type.startsWith('image/') || file.size === 0) throw new PhotoUploadError(`请选择有效的图片文件：${file.name}`, 0)
    if (file.size > MAX_PHOTO_BYTES) throw new PhotoUploadError(`单张照片不能超过 20 MiB：${file.name}`, 0)
  }
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  const baseOrder = Number.parseInt(String(formData.get('sortOrder') || '0'), 10) || 0
  let completedBytes = 0
  for (const [index, file] of files.entries()) {
    const body = new FormData()
    formData.forEach((value, key) => { if (key !== 'files' && key !== 'file') body.append(key, value) })
    body.set('files', file)
    body.set('sortOrder', String(baseOrder + index))
    if (files.length > 1 || !String(body.get('title') || '').trim()) body.set('title', photoFilenameTitle(file))
    try {
      await send(body, token, fraction => onProgress(Math.min(99, Math.round((completedBytes + file.size * fraction) / totalBytes * 100))))
    } catch (error) {
      const detail = error instanceof Error ? error.message : '上传失败'
      throw new PhotoUploadError(`已上传 ${index}/${files.length} 张；${file.name}：${detail}`, index)
    }
    completedBytes += file.size
    onProgress(Math.round(completedBytes / totalBytes * 100))
  }
}
