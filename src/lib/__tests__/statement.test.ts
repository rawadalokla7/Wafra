import { describe, expect, it } from 'vitest'
import { filterStatement, statementCsv } from '../statement'
import type { Transaction } from '../../types'
const sample: Transaction = {id:'1',date:'2026-03-20',category:'food',name:'أَرز',direction:'out',amount:25}
const rows=[sample,{...sample,id:'2',direction:'in' as const,name:'Shop'}]
describe('statement',()=>{
 it('handles Arabic digits and diacritics',()=>{
   expect(filterStatement(rows,'ارز','all')).toEqual([sample])
   expect(filterStatement(rows,'٢٥','out')).toEqual([sample])
 })
 it('combines filtering and search without changing source',()=>{
   expect(filterStatement(rows,'shop','out')).toEqual([])
   expect(filterStatement(rows,'2026-03','in')).toHaveLength(1)
   expect(rows).toHaveLength(2)
 })
 it('quotes CSV and neutralizes spreadsheet formulas',()=>{
   expect(statementCsv([{...sample,name:'=X,"test"'}])).toContain('"\u0027=X,""test"""')
   expect(statementCsv([sample]).startsWith('\ufeff')).toBe(true)
 })
})
