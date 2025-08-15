import { BaseController } from "./BaseController"

export class KeyScrollerController extends BaseController {
  private _onKey: ((e: KeyboardEvent) => void) | null = null

  init(): void {
    const { axis } = this._scrollerController.config

    this._onKey = (e) => {
      const small = 40
      const page = this._scrollerController.el.clientHeight * 0.9
      let handled = true

      switch (e.key) {
        case "ArrowDown":
          if (axis !== "x") this._scrollerController.scrollDelta({ y: small })
          else handled = false
          break
        case "ArrowUp":
          if (axis !== "x") this._scrollerController.scrollDelta({ y: -small })
          else handled = false
          break
        case "PageDown":
          if (axis !== "x") this._scrollerController.scrollDelta({ y: page })
          else handled = false
          break
        case "PageUp":
          if (axis !== "x") this._scrollerController.scrollDelta({ y: -page })
          else handled = false
          break
        case "Home":
          if (axis !== "x") this._scrollerController.scrollTo({ y: 0 })
          else handled = false
          break
        case "End": {
          if (axis === "x") {
            handled = false
            break
          }
          const maxTop = this._scrollerController.el.scrollHeight - this._scrollerController.el.clientHeight
          this._scrollerController.scrollTo({ y: maxTop })
          break
        }
        case "ArrowRight":
          if (axis !== "y") this._scrollerController.scrollDelta({ x: small })
          else handled = false
          break
        case "ArrowLeft":
          if (axis !== "y") this._scrollerController.scrollDelta({ x: -small })
          else handled = false
          break
        default:
          handled = false
      }
      if (handled) e.preventDefault()
    }
  }

  effectController(): void {
    const el = this._scrollerController.el
    el.tabIndex = 0 // 让容器可聚焦
    el.addEventListener("keydown", this._onKey!, { passive: false })
  }

  destroy(): void {
    this._scrollerController.el.removeEventListener("keydown", this._onKey!)
  }
}
