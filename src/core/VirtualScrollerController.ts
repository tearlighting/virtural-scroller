import type { IScrollControllerConfig } from "./ScrollerGule"
import { debounce, throttle } from "../utils"
export const enum ENearEdge {
  START = "start",
  END = "end",
}
export class VirtualScrollerController {
  el: HTMLElement
  config: Required<IScrollControllerConfig>
  private _emitScroll: (pos: { x: number; y: number; maxTop: number; maxLeft: number }) => void
  private _emitNearStart: () => void
  private _emitNearEnd: () => void
  // 动画相关
  private _animRaf: number | null = null
  private _animX = 0
  private _animY = 0
  private _targetX = 0
  private _targetY = 0

  constructor(el: HTMLElement, opts: Required<IScrollControllerConfig>) {
    this.el = el
    this.config = opts
    this._emitScroll = debounce((pos) => this.config.onScroll(pos), opts.onScrollDebounceMs)
    this._emitNearStart = throttle(() => this.config.onNearStart(), opts.nearEdgeThrottleMs)
    this._emitNearEnd = throttle(() => this.config.onNearEnd(), opts.nearEdgeThrottleMs)
  }
  private _scrollToImmediate({ x = this.el.scrollLeft, y = this.el.scrollTop }: { x?: number; y?: number } = {}) {
    const { maxLeft, maxTop, scrollLeft, scrollTop } = VirtualScrollerController.getScrollInfo(this.el)
    const targetX = VirtualScrollerController.clamp(x, 0, maxLeft)
    const targetY = VirtualScrollerController.clamp(y, 0, maxTop)
    const list = this.getTaskList({ x: targetX, y: targetY, scrollLeft, scrollTop, maxTop, maxLeft })
    list.forEach((fn) => fn())
    return this
  }

  private _scrollToAnimate({ x = this.el.scrollLeft, y = this.el.scrollTop }: { x?: number; y?: number } = {}) {
    const { maxLeft, maxTop } = VirtualScrollerController.getScrollInfo(this.el)
    this._targetX = VirtualScrollerController.clamp(x, 0, maxLeft)
    this._targetY = VirtualScrollerController.clamp(y, 0, maxTop)
    this._kickRaf()
    return this
  }
  /** 启动/保持 RAF 循环（已在跑就不再新建，避免重复） */
  private _kickRaf() {
    if (this._animRaf != null) return
    this._animRaf = requestAnimationFrame(this._tick)
  }
  private _tick = () => {
    const { easing, epsilon } = this.config
    const dx = this._targetX - this._animX
    const dy = this._targetY - this._animY
    if (Math.abs(dx) < epsilon && Math.abs(dy) < epsilon) {
      // 收敛：对齐到目标 & 停止
      this._animX = this._targetX
      this._animY = this._targetY
      this._scrollToImmediate({
        x: this._animX,
        y: this._animY,
      })
      this._animRaf = null
      return
    }
    // 缓动推进
    this._animX += dx * easing
    this._animY += dy * easing
    this._scrollToImmediate({
      x: this._animX,
      y: this._animY,
    })
    this._animRaf = requestAnimationFrame(this._tick)
  }
  /**
   * 获取滚动要做到task队列
   * @param param0
   * @returns
   */
  private getTaskList({ x, y, scrollLeft, scrollTop, maxTop, maxLeft }: { x: number; y: number; scrollLeft: number; scrollTop: number; maxTop: number; maxLeft: number }) {
    const taskList: Array<() => void> = []
    const { axis, nearEdgePx } = this.config

    let realX = scrollLeft
    let realY = scrollTop
    //1.判断是否要移动
    if (axis !== "y" && scrollLeft !== x) {
      realX = x // 这里不再 snap，等惯性结束再吸附 / no snap here
      taskList.push(() => {
        this.el.scrollLeft = realX
      })
      //2. 判断是否要触发near的回调
      const nearX = VirtualScrollerController.nearEdge(realX, maxLeft, nearEdgePx)
      if (nearX === ENearEdge.START) taskList.push(this._emitNearStart)
      else if (nearX === ENearEdge.END) taskList.push(this._emitNearEnd)
    }

    if (axis !== "x" && scrollTop !== y) {
      realY = y
      taskList.push(() => {
        this.el.scrollTop = realY
      })
      const nearY = VirtualScrollerController.nearEdge(realY, maxTop, nearEdgePx)
      if (nearY === ENearEdge.START) taskList.push(this._emitNearStart)
      else if (nearY === ENearEdge.END) taskList.push(this._emitNearEnd)
    }
    //3. 判断是否要触发scroll的回调
    if (realX !== scrollLeft || realY !== scrollTop) {
      taskList.push(() => this._emitScroll({ x: realY, y: realX, maxTop, maxLeft }))
    }
    return taskList
  }

  scrollDelta({ x = 0, y = 0 } = {}): VirtualScrollerController {
    const { useAnimation } = this.config
    const { scrollTop, scrollLeft } = VirtualScrollerController.getScrollInfo(this.el)
    if (useAnimation) {
      return this._scrollToAnimate({ x: x + scrollLeft, y: scrollTop + y })
    } else {
      return this._scrollToImmediate({ x: x + scrollLeft, y: scrollTop + y })
    }
  }
  scrollTo({ x = this.el.scrollLeft, y = this.el.scrollTop }: { x?: number; y?: number } = {}) {
    const { useAnimation } = this.config
    if (useAnimation) {
      return this._scrollToAnimate({ x, y })
    } else {
      return this._scrollToImmediate({ x, y })
    }
  }

  snap2Edge() {
    if (!this.config.snapAtInertiaEnd) return
    const { snapEdgePx } = this.config
    const { scrollHeight, clientHeight, scrollWidth, clientWidth, scrollLeft, scrollTop } = this.el
    const maxTop = Math.max(0, scrollHeight - clientHeight)
    const maxLeft = Math.max(0, scrollWidth - clientWidth)
    let snapX = scrollLeft
    let snapY = scrollTop

    if (this.config.axis !== "y") {
      snapX = VirtualScrollerController.snapTo(snapX, maxLeft, snapEdgePx)
    }
    if (this.config.axis !== "x") {
      snapY = VirtualScrollerController.snapTo(snapY, maxTop, snapEdgePx)
    }
    if (snapX !== this.el.scrollLeft || snapY !== this.el.scrollTop) {
      this.el.scrollLeft = snapX
      this.el.scrollTop = snapY
      this._emitScroll({ x: snapY, y: snapX, maxTop, maxLeft })
    }
  }
  /**
   * 处理吸附方法
   * @param current
   * @param max
   * @param snapEdgePx
   * @returns
   */
  static snapTo(current: number, max: number, snapEdgePx: number): number {
    if (current < snapEdgePx) {
      return 0
    } else if (current > max - snapEdgePx) {
      return max
    } else {
      return current
    }
  }
  /**
   * 判断是否到达edge
   * @param current
   * @param max
   * @param nearEdgePx
   * @returns
   */
  static nearEdge(current: number, max: number, nearEdgePx: number): ENearEdge | undefined {
    if (current < nearEdgePx) {
      return ENearEdge.START
    } else if (current > max - nearEdgePx) {
      return ENearEdge.END
    }
  }
  /**
   * 取合法滚动值
   * @param v
   * @param min
   * @param max
   * @returns
   */
  static clamp(v: number, min: number, max: number) {
    return Math.max(min, Math.min(max, v))
  }
  static getScrollInfo(el: HTMLElement) {
    const { clientWidth, clientHeight, scrollWidth, scrollHeight, scrollLeft, scrollTop } = el
    const maxLeft = Math.max(0, scrollWidth - clientWidth)
    const maxTop = Math.max(0, scrollHeight - clientHeight)
    return {
      maxLeft,
      maxTop,
      clientWidth,
      clientHeight,
      scrollWidth,
      scrollHeight,
      scrollTop,
      scrollLeft,
    }
  }
}
