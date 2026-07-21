import type { ReaderDictionaryNoteResponse } from '@bookorbit/types'
import { api } from '@/lib/api'

export async function lookupReaderDictionaryNote(word: string): Promise<string | null> {
  const query = new URLSearchParams({ word })
  const response = await api(`/api/v1/reader-dictionary/lookup?${query.toString()}`)
  if (!response.ok) {
    throw new Error('Reader Dictionary lookup failed')
  }

  const result: ReaderDictionaryNoteResponse = await response.json()
  return result.note
}
