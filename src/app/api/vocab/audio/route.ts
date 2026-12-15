import { createHash, randomUUID } from 'crypto'
import { existsSync } from 'fs'
import { join } from 'path'
import COS from 'cos-nodejs-sdk-v5'
import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'
import { recordSiteEvent } from '@/lib/site-stats'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CLIENT_COOKIE = 'ielts_vocab_client'
const SIGNED_URL_EXPIRES_SECONDS = 600

function getRequiredEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable: ${name}`)
  return value
}

function getClientIp(request: NextRequest) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

async function rateLimitResponse(resetAt: number) {
  await recordSiteEvent('vocab_audio_rate_limited').catch(() => {})
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
  return NextResponse.json(
    { success: false, error: '音频请求过于频繁，请稍后重试' },
    {
      status: 429,
      headers: {
        'Cache-Control': 'no-store',
        'Retry-After': String(retryAfter),
      },
    }
  )
}

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key')

  if (!key || !key.startsWith('ielts-vocab/') || !key.endsWith('.mp3') || key.includes('..')) {
    return NextResponse.json(
      { success: false, error: '无效的音频参数' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const clientId = request.cookies.get(CLIENT_COOKIE)?.value || randomUUID()
  const clientHash = createHash('sha256').update(clientId).digest('hex')
  const ipHash = createHash('sha256').update(getClientIp(request)).digest('hex')

  const clientLimit = rateLimit(`vocab-audio:client:${clientHash}`, {
    interval: 60_000,
    maxRequests: 60,
  })
  if (!clientLimit.allowed) return rateLimitResponse(clientLimit.resetAt)

  const ipLimit = rateLimit(`vocab-audio:ip:${ipHash}`, {
    interval: 60_000,
    maxRequests: 200,
  })
  if (!ipLimit.allowed) return rateLimitResponse(ipLimit.resetAt)

  try {
    // 同源静态音频优先：文件由站点自身提供，不依赖外部对象存储
    const localUrl = `/${key}`
    const localPath = join(process.cwd(), 'public', key)
    if (existsSync(localPath)) {
      await recordSiteEvent('vocab_audio_local').catch(() => {})

      const localResponse = NextResponse.json(
        {
          success: true,
          data: { url: localUrl, expiresIn: SIGNED_URL_EXPIRES_SECONDS },
        },
        {
          headers: {
            'Cache-Control': 'private, no-store',
            'X-RateLimit-Remaining': String(
              Math.min(clientLimit.remaining, ipLimit.remaining)
            ),
          },
        }
      )

      if (!request.cookies.get(CLIENT_COOKIE)) {
        localResponse.cookies.set(CLIENT_COOKIE, clientId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 365,
        })
      }

      return localResponse
    }

    const cos = new COS({
      SecretId: getRequiredEnv('TENCENT_COS_SECRET_ID'),
      SecretKey: getRequiredEnv('TENCENT_COS_SECRET_KEY'),
    })

    const url = cos.getObjectUrl({
      Bucket: getRequiredEnv('TENCENT_COS_BUCKET'),
      Region: getRequiredEnv('TENCENT_COS_REGION'),
      Key: key,
      Sign: true,
      Method: 'GET',
      Expires: SIGNED_URL_EXPIRES_SECONDS,
      Protocol: 'https:',
    })

    await recordSiteEvent('vocab_audio_signed').catch(() => {})

    const response = NextResponse.json(
      {
        success: true,
        data: { url, expiresIn: SIGNED_URL_EXPIRES_SECONDS },
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
          'X-RateLimit-Remaining': String(
            Math.min(clientLimit.remaining, ipLimit.remaining)
          ),
        },
      }
    )

    if (!request.cookies.get(CLIENT_COOKIE)) {
      response.cookies.set(CLIENT_COOKIE, clientId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      })
    }

    return response
  } catch (error) {
    console.error('Failed to create COS signed URL for vocab audio:', error)
    return NextResponse.json(
      { success: false, error: '音频授权暂时不可用' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
