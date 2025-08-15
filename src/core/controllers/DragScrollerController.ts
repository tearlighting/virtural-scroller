import { BaseController } from "./BaseController"

export class DragScrollerController extends BaseController {
  private _onPointerDown: ((e: PointerEvent) => void) | null = null
  private _onPointerMove: ((e: PointerEvent) => void) | null = null
  //   private _onPointerUp: ((e: PointerEvent) => void) | null = null
  /**
   *  up / cancel / lostcapture 共用
   */
  private _onPointerUpLike: ((e?: PointerEvent) => void) | null = null
  private _dragging = false

  init(): void {
    const { axis } = this._scrollerController.config
    const el = this._scrollerController.el

    // 阻止浏览器把手势拿去滚动
    el.style.touchAction = "none"
    this._onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return
      this._dragging = true

      /**
       * Pointer Events API
       * 这个元素会强制接收该指针（鼠标/触控/笔）后续的所有 pointer 事件，即使指针已经移出这个元素的范围。
       *
       * 通常配合 pointerdown 使用，让你在拖拽过程中，即使鼠标移出了元素，也能继续接收 pointermove 和 pointerup 事件。
       *
       * 对应的释放方法是 element.releasePointerCapture(pointerId)。
       */
      el.setPointerCapture?.(e.pointerId)
      el.style.cursor = "grabbing"
    }

    this._onPointerMove = (e) => {
      if (!this._dragging) return
      const { movementX, movementY } = e
      const { dragFactor } = this._scrollerController.config
      const dx = axis !== "y" ? -movementX * dragFactor : 0
      const dy = axis !== "x" ? -movementY * dragFactor : 0
      this._scrollerController.scrollDelta({ x: dx, y: dy })
    }

    this._onPointerUpLike = () => {
      if (!this._dragging) return
      this._dragging = false
      el.style.cursor = ""
      this._scrollerController.snap2Edge()
    }
  }

  effectController(): void {
    const el = this._scrollerController.el
    el.addEventListener("pointerdown", this._onPointerDown!, { passive: false })
    el.addEventListener("pointermove", this._onPointerMove!)
    el.addEventListener("pointerup", this._onPointerUpLike!)
    // ✅ 兜底：手势中断/丢捕获
    el.addEventListener("pointercancel", this._onPointerUpLike!)
    el.addEventListener("lostpointercapture", this._onPointerUpLike!)
  }

  destroy(): void {
    const el = this._scrollerController.el
    el.removeEventListener("pointerdown", this._onPointerDown!)
    el.removeEventListener("pointermove", this._onPointerMove!)
    el.removeEventListener("pointerup", this._onPointerUpLike!)
    el.removeEventListener("pointercancel", this._onPointerUpLike!)
    el.removeEventListener("lostpointercapture", this._onPointerUpLike!)
  }
}
