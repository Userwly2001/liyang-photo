import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PhotoUploadError, sendPhotoRequest, uploadPhotoFiles } from '../src/lib/photo-upload'

function selection(sizes = [11, 11]) {
  const form = new FormData()
  form.set('title', 'Ignored for a bulk selection')
  form.set('category', 'landscape')
  form.set('groupId', 'existing-story')
  form.set('sortOrder', '7')
  form.set('preserveOriginal', 'true')
  sizes.forEach((size, index) => form.append('files', new File([new Uint8Array(size * 1024 * 1024)], `photo_${index}.jpg`, { type: 'image/jpeg' })))
  return form
}

test('a selection above 20 MiB sends one photo at a time with metadata and order intact', async () => {
  const requests: FormData[] = []
  const progress: number[] = []
  let active = 0
  await uploadPhotoFiles(selection(), 'test-token', percent => progress.push(percent), async (body, token, report) => {
    assert.equal(active++, 0, 'requests must not overlap')
    assert.equal(token, 'test-token')
    assert.equal(body.getAll('files').length, 1)
    assert.equal(body.get('category'), 'landscape')
    assert.equal(body.get('groupId'), 'existing-story')
    assert.equal(body.get('preserveOriginal'), 'true')
    report(0.5)
    await Promise.resolve()
    requests.push(body)
    active--
  })
  assert.deepEqual(requests.map(body => body.get('sortOrder')), ['7', '8'])
  assert.deepEqual(requests.map(body => body.get('title')), ['photo 0', 'photo 1'])
  assert.equal(progress.at(-1), 100)
  assert.ok(progress.every((value, index) => index === 0 || value >= progress[index - 1]))
})

test('partial failures stop immediately and report successful uploads without automatic retries', async () => {
  let requests = 0
  await assert.rejects(uploadPhotoFiles(selection([1, 1, 1]), 'test-token', () => {}, async () => {
    requests++
    if (requests === 2) throw new Error('network interrupted')
  }), error => error instanceof PhotoUploadError && error.completed === 1 && error.message.includes('1/3'))
  assert.equal(requests, 2)
})

test('an oversized file prevents all requests, while a single 20 MiB file remains valid', async () => {
  let requests = 0
  await assert.rejects(uploadPhotoFiles(selection([1, 21]), 'test-token', () => {}, async () => { requests++ }), /20 MiB/)
  assert.equal(requests, 0)
  await uploadPhotoFiles(selection([20]), 'test-token', () => {}, async body => {
    assert.equal(body.get('title'), 'Ignored for a bulk selection')
    requests++
  })
  assert.equal(requests, 1)
})

test('an empty HTTP 413 response produces a specific upload limit message', async () => {
  const previous = globalThis.XMLHttpRequest
  class ProxyResponse {
    upload = {}
    status = 413
    responseText = ''
    onload?: () => void
    open() {}
    setRequestHeader() {}
    send() { this.onload?.() }
  }
  globalThis.XMLHttpRequest = ProxyResponse as unknown as typeof XMLHttpRequest
  try {
    await assert.rejects(sendPhotoRequest(new FormData(), 'test-token', () => {}), /服务器限制/)
  } finally {
    globalThis.XMLHttpRequest = previous
  }
})
