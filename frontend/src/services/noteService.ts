import type { Note, NoteFormValues } from '../types/note'
import { apiRequest } from './api'

interface NotesResponse {
  notes: Note[]
}

interface NoteResponse {
  note: Note
}

interface DeleteNoteResponse {
  message: string
}

export async function getNotes(token: string): Promise<Note[]> {
  const response = await apiRequest<NotesResponse>('/notes', { token })
  return response.notes
}

export async function createNote(
  token: string,
  values: NoteFormValues,
): Promise<Note> {
  const response = await apiRequest<NoteResponse>('/notes', {
    method: 'POST',
    body: values,
    token,
  })
  return response.note
}

export async function updateNote(
  token: string,
  id: string,
  values: NoteFormValues,
): Promise<Note> {
  const response = await apiRequest<NoteResponse>(
    `/notes/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: values,
      token,
    },
  )
  return response.note
}

export async function deleteNote(token: string, id: string): Promise<void> {
  await apiRequest<DeleteNoteResponse>(`/notes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  })
}
