import { api } from '@/lib/api'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lookupReaderDictionaryNote } from '../reader-dictionary'

vi.mock('@/lib/api', () => ({
  api: vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(),
}))

const apiMock = vi.mocked(api)

describe('lookupReaderDictionaryNote', () => {
  beforeEach(() => {
    apiMock.mockReset()
  })

  it('calls the authenticated BookOrbit endpoint and returns a matched note', async () => {
    apiMock.mockResolvedValue(
      new Response(JSON.stringify({ note: 'world\n世界' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(lookupReaderDictionaryNote('ice cream')).resolves.toBe('world\n世界')
    expect(apiMock).toHaveBeenCalledWith('/api/v1/reader-dictionary/lookup?word=ice+cream')
  })

  it('returns null for a dictionary miss', async () => {
    apiMock.mockResolvedValue(
      new Response(JSON.stringify({ note: null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(lookupReaderDictionaryNote('unknown')).resolves.toBeNull()
  })

  it('throws for a non-OK response without exposing its body', async () => {
    apiMock.mockResolvedValue(new Response('private upstream details', { status: 503 }))

    await expect(lookupReaderDictionaryNote('world')).rejects.toThrow('Reader Dictionary lookup failed')
  })
})
