'use server'

import { createClient } from '@/utils/supabase/server'
import { createHash } from 'node:crypto'

export type SummaryRecord = {
  id: string
  title: string | null
  original_text: string
  summary_text: string
  processing_time_ms: number | null
  confidence_score: number | null
  model_version: string | null
  created_at: string
}

/**
 * Save a new summary to the user's history in the database.
 */
export async function saveSummary({
  original_text,
  summary_text,
  processing_time_ms,
  confidence_score,
  model_version,
}: {
  original_text: string
  summary_text: string
  processing_time_ms?: number
  confidence_score?: number
  model_version?: string
}) {
  const supabase = await createClient()

  // Get the currently logged-in user
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError || !user) {
    return { error: 'Not authenticated' }
  }

  // Generate a short title from the first ~60 chars of the original text
  const title = original_text.substring(0, 60).replace(/\s+/g, ' ').trim() + (original_text.length > 60 ? '...' : '')
  const input_hash = createHash('sha256').update(original_text).digest('hex')

  const { data, error } = await supabase
    .from('summaries')
    .insert({
      user_id: user.id,
      title,
      original_text,
      summary_text,
      processing_time_ms: processing_time_ms ?? null,
      confidence_score: confidence_score ?? null,
      model_version: model_version ?? null,
      input_hash,
    })
    .select()
    .single()

  if (error) {
    console.error('Failed to save summary:', error.message)
    return { error: error.message }
  }

  return { data }
}

/**
 * Fetch all summaries for the currently logged-in user, newest first.
 */
export async function getSummaries(): Promise<{ data: SummaryRecord[]; error: string | null }> {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError || !user) {
    return { data: [], error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('summaries')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Failed to fetch summaries:', error.message)
    return { data: [], error: error.message }
  }

  return { data: data as SummaryRecord[], error: null }
}

/**
 * Delete a specific summary by ID (only if it belongs to the current user — RLS enforced).
 */
export async function deleteSummary(id: string): Promise<{ error: string | null }> {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError || !user) {
    return { error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('summaries')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Failed to delete summary:', error.message)
    return { error: error.message }
  }

  return { error: null }
}
