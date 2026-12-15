import { describe, expect, it } from 'vitest'

import { cloneDatabases, clonesToRefresh } from './dbClone'

describe('cloneDatabases', () => {
  it('names a copy of the dev database and its test database', () => {
    expect(cloneDatabases('agent_1')).toEqual({
      database: 'krkfgc_agent_1',
      testDatabase: 'krkfgc_agent_1_test',
    })
  })

  it.each([
    ['', 'empty'],
    ['Agent', 'uppercase'],
    ['a-b', 'a dash'],
    ['a"; DROP DATABASE krkfgc; --', 'SQL'],
    ['test', 'the test database'],
    ['b_test', 'a name a test database would have'],
    ['a'.repeat(41), 'too long'],
  ])('refuses %j (%s)', (name) => {
    expect(() => cloneDatabases(name)).toThrow(/lowercase letters, digits and _/)
  })
})

describe('clonesToRefresh', () => {
  it('picks the copies, never the dev database, test databases or Postgres own', () => {
    const all = [
      'postgres',
      'template0',
      'template1',
      'krkfgc',
      'krkfgc_test',
      'krkfgc_b',
      'krkfgc_b_test',
      'krkfgc_agent_1',
    ]
    expect(clonesToRefresh(all)).toEqual(['krkfgc_agent_1', 'krkfgc_b'])
  })
})
