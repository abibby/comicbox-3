import { act, renderHook } from '@testing-library/preact'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { invalidateCache, useCached } from 'src/cache'
import { DB, DBBook, emptyBook } from 'src/database'
import { openToast } from 'src/components/toast'
import { bookKey, usePromptUpdate } from 'src/hooks/prompt-update'
import { splitPromise } from 'src/util'

vi.mock('src/components/toast', () => ({
    openToast: vi.fn(() => Promise.resolve()),
}))

describe('useCached', () => {
    afterEach(() => {
        vi.restoreAllMocks()
        vi.mocked(openToast).mockReset()
    })

    function setup() {
        // Keep the network request pending so cache reads can finish in any order.
        const network = vi.fn(() => splitPromise<DBBook[]>().promise)
        const initialRead = splitPromise<DBBook[]>()
        const cache = vi.fn(() => initialRead.promise)
        const hook = renderHook(
            (listName: string) => {
                const live = useCached({
                    listName,
                    request: { page_size: 15 },
                    table: DB.books,
                    network,
                    cache,
                })
                const displayed = usePromptUpdate(live, bookKey)
                return { live, displayed }
            },
            { initialProps: 'latest' },
        )
        return { ...hook, cache, initialRead }
    }

    test('ignores a cache read that finishes after a newer refresh', async () => {
        const { result, cache, initialRead } = setup()
        const refreshedRead = splitPromise<DBBook[]>()
        cache.mockReturnValueOnce(refreshedRead.promise)

        await act(async () => invalidateCache(false, 'books:latest'))
        const latest = [{ ...emptyBook, id: 'new' }]
        await act(async () => refreshedRead.resolve(latest))
        expect(result.current.live).toEqual(latest)

        await act(async () =>
            initialRead.resolve([{ ...emptyBook, id: 'old' }]),
        )
        expect(result.current.live).toEqual(latest)
    })

    test('ignores a pending read from the previous list', async () => {
        const { result, rerender, cache, initialRead } = setup()
        const nextRead = splitPromise<DBBook[]>()
        cache.mockReturnValueOnce(nextRead.promise)

        rerender('other')
        const latest = [{ ...emptyBook, id: 'other' }]
        await act(async () => nextRead.resolve(latest))
        expect(result.current.live).toEqual(latest)

        await act(async () =>
            initialRead.resolve([{ ...emptyBook, id: 'old' }]),
        )
        expect(result.current.live).toEqual(latest)

        cache.mockResolvedValue(latest)
        await act(async () => invalidateCache(false, 'books:latest'))
        expect(cache).toHaveBeenCalledTimes(2)
        await act(async () => invalidateCache(false, 'books:other'))
        expect(cache).toHaveBeenCalledTimes(3)
    })

    test('keeps accepted updates when an older cache read finishes later', async () => {
        const now = vi.spyOn(Date, 'now').mockReturnValue(1000)
        const prompt = splitPromise<boolean>()
        vi.mocked(openToast).mockReturnValue(prompt.promise)
        const { result, cache, initialRead } = setup()
        const old = [{ ...emptyBook, id: 'old', title: 'Old title' }]
        await act(async () => initialRead.resolve(old))
        expect(result.current.displayed).toEqual(old)
        now.mockReturnValue(1300)

        const slowRead = splitPromise<DBBook[]>()
        const freshRead = splitPromise<DBBook[]>()
        cache.mockReturnValueOnce(slowRead.promise)
        cache.mockReturnValueOnce(freshRead.promise)
        await act(async () => {
            invalidateCache(false, 'books:latest')
            invalidateCache(false, 'books:latest')
        })

        const latest = [
            { ...emptyBook, id: 'new' },
            { ...emptyBook, id: 'old', title: 'Updated title' },
        ]
        await act(async () => freshRead.resolve(latest))
        expect(openToast).toHaveBeenCalledWith(
            'New data',
            { reload: true },
            0,
            'reload-prompt',
        )
        await act(async () => prompt.resolve(true))
        expect(result.current.displayed).toEqual(latest)

        await act(async () => slowRead.resolve(old))
        expect(result.current.displayed).toEqual(latest)
    })
})
