import { apiFetch } from 'src/api/internal'

export type Health = { status: 'ready' }

export async function health(): Promise<Health> {
    return await apiFetch('/api/health', {})
}
