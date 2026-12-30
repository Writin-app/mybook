// @vitest-environment node
import crypto from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { handleRequest } from './server.js'

const TEST_SECRET = '0123456789abcdef0123456789abcdef'

function createMockResponse() {
  const headers: Record<string, string | string[]> = {}
  let statusCode = 200
  let body = ''
  const res = {
    writeHead(status: number, hdrs: Record<string, string | string[]> = {}) {
      statusCode = status
      for (const [k, v] of Object.entries(hdrs)) {
        headers[k] = v
      }
      return res
    },
    end(chunk?: string) {
      if (chunk) body += chunk
    },
  } as unknown as ServerResponse
  return {
    res,
    get status() {
      return statusCode
    },
    get headers() {
      return headers
    },
    get body() {
      return body
    },
    json() {
      return JSON.parse(body) as Record<string, unknown>
    },
  }
}

function encryptCookiePayload(payload: Record<string, unknown>) {
  const key = crypto.createHash('sha256').update(TEST_SECRET).digest()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.')
}

describe('backend OAuth drive.file migration', () => {
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = '1234567890-test.apps.googleusercontent.com'
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
    process.env.AUTH_COOKIE_SECRET = TEST_SECRET
    process.env.APP_ORIGIN = 'https://writin.app'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('requests only drive.file and disables include_granted_scopes on /google/start', async () => {
    const req = { url: '/api/auth/google/start?returnTo=/home', method: 'GET', headers: { host: 'writin.app' } } as IncomingMessage
    const mockRes = createMockResponse()

    await handleRequest(req, mockRes.res)

    expect(mockRes.status).toBe(302)
    const location = String(mockRes.headers.Location)
    const authUrl = new URL(location)
    expect(authUrl.searchParams.get('scope')).toBe('openid email profile https://www.googleapis.com/auth/drive.file')
    expect(authUrl.searchParams.get('include_granted_scopes')).toBe('false')
    expect(authUrl.searchParams.get('prompt')).toBe('consent')
  })

  it('rejects legacy session cookies created without drive.file scopeVersion', async () => {
    const legacyCookie = encryptCookiePayload({
      email: 'user@example.com',
      refreshToken: 'legacy-refresh-token',
      createdAt: Date.now(),
    })
    const req = {
      url: '/api/auth/session',
      method: 'GET',
      headers: { cookie: `mybook_session=${encodeURIComponent(legacyCookie)}` },
    } as IncomingMessage
    const mockRes = createMockResponse()

    await handleRequest(req, mockRes.res)

    expect(mockRes.status).toBe(200)
    expect(mockRes.json()).toEqual({ authenticated: false, email: null })
  })

  it('accepts valid drive.file.v1 session cookies and verifies refreshed token scope', async () => {
    const validCookie = encryptCookiePayload({
      email: 'user@example.com',
      refreshToken: 'valid-refresh-token',
      scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
      scopeVersion: 'drive.file.v1',
      createdAt: Date.now(),
    })

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({
        access_token: 'fresh-drive-file-token',
        expires_in: 3600,
        scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
      }), { status: 200 }),
    )

    const req = {
      url: '/api/auth/token',
      method: 'POST',
      headers: { cookie: `mybook_session=${encodeURIComponent(validCookie)}` },
    } as IncomingMessage
    const mockRes = createMockResponse()

    await handleRequest(req, mockRes.res)

    expect(mockRes.status).toBe(200)
    expect(mockRes.json()).toMatchObject({
      accessToken: 'fresh-drive-file-token',
      expiresIn: 3600,
      email: 'user@example.com',
      scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
    })
  })

  it('revokes refresh token and clears session if Google returns restricted full drive scope on /token', async () => {
    const validCookie = encryptCookiePayload({
      email: 'user@example.com',
      refreshToken: 'legacy-combined-refresh-token',
      scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
      scopeVersion: 'drive.file.v1',
      createdAt: Date.now(),
    })

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({
          access_token: 'overprivileged-token',
          expires_in: 3600,
          scope: 'openid email profile https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/drive.file',
        }), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response('', { status: 200 }))

    const req = {
      url: '/api/auth/token',
      method: 'POST',
      headers: { cookie: `mybook_session=${encodeURIComponent(validCookie)}` },
    } as IncomingMessage
    const mockRes = createMockResponse()

    await handleRequest(req, mockRes.res)

    expect(mockRes.status).toBe(401)
    expect(mockRes.json()).toMatchObject({ code: 'SCOPE_REAUTH_REQUIRED' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1]?.[0]).toBe('https://oauth2.googleapis.com/revoke')
  })

  it('revokes Google grant on POST /api/auth/revoke and clears session cookie', async () => {
    const validCookie = encryptCookiePayload({
      email: 'user@example.com',
      refreshToken: 'refresh-to-revoke',
      scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
      scopeVersion: 'drive.file.v1',
      createdAt: Date.now(),
    })

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 200 }))

    const req = {
      url: '/api/auth/revoke',
      method: 'POST',
      headers: { cookie: `mybook_session=${encodeURIComponent(validCookie)}` },
    } as IncomingMessage
    const mockRes = createMockResponse()

    await handleRequest(req, mockRes.res)

    expect(mockRes.status).toBe(200)
    expect(mockRes.json()).toEqual({ success: true, revoked: true })
    expect(fetchMock).toHaveBeenCalledWith('https://oauth2.googleapis.com/revoke', expect.objectContaining({ method: 'POST' }))
  })
})
