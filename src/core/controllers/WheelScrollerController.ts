import { VirtualScrollerController } from "../VirtualScrollerController"
import { BaseController } from "./BaseController"

export class WheelScrollerController extends BaseController {
  private _onWheel: ((e: WheelEvent) => void) | null = null

  init(): void {
    const { wheelFactor } = this._scrollerController.config
    this._onWheel = (e) => {
      e.preventDefault() // 阻止浏览器原生滚动 / prevent native scroll
      const dy = e.deltaY * wheelFactor
      const dx = (e.shiftKey ? e.deltaY : e.deltaX) * wheelFactor
      this._scrollerController.scrollDelta({ x: dx, y: dy })
    }
  }

  destroy(): void {
    this._scrollerController.el.removeEventListener("wheel", this._onWheel!)
  }

  effectController(): void {
    this._scrollerController.el.addEventListener("wheel", this._onWheel!, { passive: false })
  }
}
