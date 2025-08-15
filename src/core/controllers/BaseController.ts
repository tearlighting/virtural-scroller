import { VirtualScrollerController } from "../VirtualScrollerController"

export abstract class BaseController {
  constructor(protected _scrollerController: VirtualScrollerController) {
    this.init()
  }
  abstract effectController(): void
  abstract destroy(): void
  abstract init(): void
}
