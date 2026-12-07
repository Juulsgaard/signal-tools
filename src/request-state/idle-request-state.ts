import {EMPTY} from "rxjs";
import {Signal, signal} from "@angular/core";

import {IValueRequestState} from "./value-request-state";
import {RequestStateValue} from "./request-state";

/**
 * An Idle RequestState
 * @category RequestState
 */
export class IdleRequestState<T> extends IValueRequestState<T> {
  readonly request$ = EMPTY;
  readonly value$ = this.request$;

  protected readonly state = signal<RequestStateValue<T>|undefined>(undefined);

  readonly loading: Signal<false> = signal(false);
  readonly error: Signal<undefined> = signal(undefined);

  readonly cancelled: Signal<boolean> = signal(false);

  cancel(): boolean {
    return false;
  }
}
