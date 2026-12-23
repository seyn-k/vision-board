/** Something that will not come back, however often it is asked for. */
export class Gone extends Error {}

const WAITS = [600, 2000, 5000]
const LIMIT = 60_000

/** Repeats a download that a weak connection dropped or left hanging. */
export async function retry<T>(task: () => Promise<T>, waits = WAITS, limit = LIMIT): Promise<T> {
  for (let i = 0; ; i++) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('The download took too long.')), limit) })
    try {
      return await Promise.race([task(), late])
    } catch (e) {
      if (e instanceof Gone || i >= waits.length) throw e
    } finally {
      clearTimeout(timer)
    }
    await new Promise((r) => setTimeout(r, waits[i]))
  }
}
