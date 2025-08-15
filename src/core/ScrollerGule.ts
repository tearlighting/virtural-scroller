import { BaseController } from "./controllers/BaseController"
import { VirtualScrollerController } from "./VirtualScrollerController"
export type Axis = "y" | "x" | "both"

export interface IScrollControllerConfig {
  /**
   * 监控的轴(默认 'y')
   */
  axis?: Axis
  /**
   * 滚轮增益（默认 1）
   */
  wheelFactor?: number
  /**
   * 拖拽增益（默认 10）
   
   */
  dragFactor?: number

  /**
   * 边缘阈值，触发 onNearStart/onNearEnd（默认 200）
   */
  nearEdgePx?: number
  /**
   * 边缘吸附阈值（默认 1）
   */
  snapEdgePx?: number // 边缘吸附阈值（默认 1）
  /**
   * 对齐表头右 padding（滚动条宽度）
   */
  headerEl?: HTMLElement | null
  onNearStart?: () => void
  onNearEnd?: () => void
  onScroll?: (pos: { x: number; y: number; maxTop: number; maxLeft: number }) => void
  /**
   * debonce 滚动事件（默认 16ms）
   */
  onScrollDebounceMs?: number // 默认 16（~1 帧）
  /**
   * 滚动到边缘时，Throttle(节流) 滚动事件（默认 120ms）
   */
  nearEdgeThrottleMs?: number // 默认 120ms
  /**
   * 惯性结束时吸附，默认 true
   */
  snapAtInertiaEnd?: boolean
  /**
   * 是否使用动画,默认true
   */
  useAnimation?: boolean
  /**
   * 缓动系数（0.15~0.3 之间手感最好）默认0.2
   */
  easing?: number
  /**
   * 收敛阈值（像素） 默认0.5
   */
  epsilon?: number
}
export class ScrollerGlue {
  private _el: HTMLElement
  private _config: Required<IScrollControllerConfig>
  private _scrollerController: VirtualScrollerController
  private _controllers: BaseController[] = []
  /**
   * 异步更新
   */
  private _resizeObserver: ResizeObserver
  static nomalizateConfig(config: IScrollControllerConfig): Required<IScrollControllerConfig> {
    return {
      axis: config.axis ?? "y",
      wheelFactor: config.wheelFactor ?? 1,
      dragFactor: config.dragFactor ?? 10,
      nearEdgePx: config.nearEdgePx ?? 200,
      snapEdgePx: config.snapEdgePx ?? 1,
      headerEl: config.headerEl ?? null,
      onNearStart: config.onNearStart ?? (() => {}),
      onNearEnd: config.onNearEnd ?? (() => {}),
      onScroll: config.onScroll ?? (() => {}),
      onScrollDebounceMs: config.onScrollDebounceMs ?? 16,
      nearEdgeThrottleMs: config.nearEdgeThrottleMs ?? 120,
      snapAtInertiaEnd: config.snapAtInertiaEnd ?? true,
      useAnimation: config.useAnimation ?? true,
      easing: config.easing ?? 0.2,
      epsilon: config.epsilon ?? 0.5,
    }
  }
  constructor(el: HTMLElement, opts: IScrollControllerConfig = {}) {
    this._el = el
    this._config = ScrollerGlue.nomalizateConfig(opts)
    this._scrollerController = new VirtualScrollerController(this._el, this._config)
    this._resizeObserver = new ResizeObserver(() => {
      this.applyHeaderGutter()
    })
    this._resizeObserver.observe(this._el)
  }
  addController(cls: new (...arg: ConstructorParameters<typeof BaseController>) => BaseController) {
    const controller = new cls(this._scrollerController)
    controller.init()
    controller.effectController()
    this._controllers.push(controller)
    return this
  }

  /** 清理 / cleanup */
  destroy() {
    this._controllers.forEach((c) => c.destroy())
    this._resizeObserver.unobserve(this._el)
  }

  /** 设置/更新表头元素 / set header element for padding sync */
  setHeaderEl(header: HTMLElement | null) {
    this._config.headerEl = header
    this.applyHeaderGutter()
  }
  private applyHeaderGutter() {
    const header = this._config.headerEl
    if (!header) return
    const gutter = this._el.offsetWidth - this._el.clientWidth // 滚动条宽度 / scrollbar width
    console.log(gutter)

    header.style.paddingRight = gutter > 0 ? `${gutter}px` : ""
  }
  static create(el: HTMLElement, opts: IScrollControllerConfig = {}) {
    return new ScrollerGlue(el, opts)
  }
}
