import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/useAuth'
import { isSupabaseConfigured } from '../lib/supabase'
import * as api from '../lib/api'
import { accounts as mockAccounts, transactions as mockTransactions, goalSeeds } from '../data/mockData'
import type { Account, Transaction, Goal } from '../types'

export function useDashboardData() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const isLive = isSupabaseConfigured && !!user

  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const requestId = useRef(0)

  const loadDemo = useCallback(() => {
    requestId.current += 1
    setAccounts(mockAccounts)
    setTransactions(mockTransactions)
    setGoals(goalSeeds.map((g) => ({ id: g.id, name: g.key, target: g.target, saved: g.saved, currency: g.currency })))
    setError('')
    setLoading(false)
  }, [])

  const loadLive = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true)
    setError('')
    try {
      const [acc, tx, gl] = await Promise.all([api.fetchAccounts(), api.fetchTransactions(), api.fetchGoals()])
      if (id !== requestId.current) return
      setAccounts(acc)
      setTransactions(tx)
      setGoals(gl)
    } catch (e) {
      if (id !== requestId.current) return
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [])

  const refresh = useCallback(() => {
    if (isLive) loadLive()
    else loadDemo()
  }, [isLive, loadLive, loadDemo])

  useEffect(() => {
    refresh()
    return () => { requestId.current += 1 }
  }, [refresh, user?.id])

  const addGoal = useCallback(
    async (name: string, target: number) => {
      if (isLive) {
        await api.addGoal(name, target)
        await loadLive()
      } else {
        setGoals((prev) => [...prev, { id: `local-${Date.now()}`, name, target, saved: 0, currency: 'SAR' }])
      }
    },
    [isLive, loadLive],
  )

  const transfer = useCallback(
    async (amount: number, recipient: string, note?: string) => {
      if (!Number.isFinite(amount) || amount <= 0 || !recipient.trim()) {
        throw new Error(t('auth_error_generic'))
      }
      if (isLive) {
        await api.makeTransfer(amount, recipient, note)
        await loadLive()
      } else {
        const sarAccount = accounts.find((a) => a.currency === 'SAR')
        if (!sarAccount || sarAccount.balance < amount) {
          throw new Error(t('transfer_insufficient_balance'))
        }
        setTransactions((prev) => [
          { id: `local-${Date.now()}`, name: recipient, category: 'other', amount, date: new Date().toISOString().slice(0, 10), direction: 'out' },
          ...prev,
        ])
        setAccounts((prev) => prev.map((a) => (a.currency === 'SAR' ? { ...a, balance: a.balance - amount } : a)))
      }
    },
    [isLive, loadLive, accounts, t],
  )

  const visibleGoals = isLive ? goals : goals.map((goal) => {
    const seed = goalSeeds.find(({ id }) => id === goal.id)
    return seed ? { ...goal, name: t(seed.key) } : goal
  })
  return { isLive, loading, error, accounts, transactions, goals: visibleGoals, addGoal, transfer, refresh }
}
