export function throttle<T extends (...args: any[]) => void>(fn: T, interval = 120) {
  let last = 0
  return (...args: Parameters<T>) => {
    const now = Date.now()
    if (now - last >= interval) {
      last = now
      fn(...args)
    }
  }
}
export const debounce = <TArg extends any[], TReturn extends any>(fn: (...args: TArg) => TReturn, delay = 300) => {
  let timer: number | null = null
  return (...args: TArg) => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    timer = setTimeout(() => {
      fn(...args)
      timer = null
    }, delay) as unknown as number
  }
}
