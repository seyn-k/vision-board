import { describe, expect, it } from 'vitest'
import { Gone, retry } from './retry'

const flaky = (failures: number, error = new Error('reset')) => {
  const f = { calls: 0, run: async () => { if (f.calls++ < failures) throw error; return 'photo' } }
  return f
}

describe('retry', () => {
  it('recovers from dropped downloads', async () => {
    const f = flaky(2)
    expect(await retry(f.run, [1, 1, 1])).toBe('photo')
    expect(f.calls).toBe(3)
  })
  it('gives up after the last wait and passes the error on', async () => {
    const f = flaky(9)
    await expect(retry(f.run, [1, 1])).rejects.toThrow('reset')
    expect(f.calls).toBe(3)
  })
  it('does not repeat a request for something that is gone', async () => {
    const f = flaky(9, new Gone('gone'))
    await expect(retry(f.run, [1, 1])).rejects.toThrow('gone')
    expect(f.calls).toBe(1)
  })
  it('replaces a download that hangs', async () => {
    let calls = 0
    expect(await retry(() => (calls++ ? Promise.resolve('photo') : new Promise<string>(() => {})), [1], 20)).toBe('photo')
  })
})
