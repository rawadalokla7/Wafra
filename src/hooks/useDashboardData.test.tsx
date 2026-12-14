import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useDashboardData } from './useDashboardData'
import * as api from '../lib/api'
import type { Account } from '../types'

const state = vi.hoisted(() => ({ id: '', lang: 'ar' }))
vi.mock('../context/useAuth', () => ({ useAuth: () => ({ user: state.id ? { id: state.id } : null }) }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => state.lang + '/' + key }) }))
vi.mock('../lib/supabase', () => ({ isSupabaseConfigured: true }))
vi.mock('../lib/api', () => ({
  fetchAccounts: vi.fn(), fetchGoals: vi.fn(async () => []), fetchTransactions: vi.fn(async () => []),
  makeTransfer: vi.fn(),
}))

describe('useDashboardData', () => {
  beforeEach(() => { state.id = ''; state.lang = 'ar'; vi.clearAllMocks() })
  it('keeps changes across a language switch without making a live request', async () => {
    const { result, rerender } = renderHook(useDashboardData)
    const initial = result.current.accounts.find(a => a.currency === 'SAR')!.balance
    await act(async () => {
      await result.current.addGoal('Trip', 100)
      await result.current.transfer(50, 'Demo')
    })
    state.lang = 'en'
    rerender()
    expect(result.current.goals[0].name).toBe('en/goal_travel')
    expect(result.current.goals[result.current.goals.length - 1]?.name).toBe('Trip')
    expect(result.current.accounts.find(a => a.currency === 'SAR')?.balance).toBe(initial - 50)
    expect(api.fetchAccounts).not.toHaveBeenCalled()
    expect(api.makeTransfer).not.toHaveBeenCalled()
  })

  it('rejects non-positive, non-finite and recipient-free transfers', async () => {
    const { result } = renderHook(useDashboardData)
    for (const amount of [NaN, Infinity, -20, 0]) await expect(result.current.transfer(amount, 'Test')).rejects.toThrow()
    await expect(result.current.transfer(50, '   ')).rejects.toThrow()
    expect(api.makeTransfer).not.toHaveBeenCalled()
  })

  it('ignores a slow initial response after a newer refresh', async () => {
    state.id = 'A'
    let finish!: (v: Account[]) => void
    const pending = new Promise<Account[]>((resolve) => { finish = resolve })
    vi.mocked(api.fetchAccounts).mockReturnValueOnce(pending).mockResolvedValueOnce([])
    const { result } = renderHook(useDashboardData)
    act(() => result.current.refresh())
    await waitFor(() => expect(result.current.loading).toBe(false))
    await act(async () => { finish([{ id: 'stale' } as Account]); await pending })
    expect(result.current.accounts).toEqual([])
    expect(result.current.isLive).toBe(true)
  })
})
