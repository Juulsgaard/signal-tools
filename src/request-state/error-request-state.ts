import {EMPTY, Observable, throwError} from "rxjs";
import {Signal, signal} from "@angular/core";

import {IValueRequestState} from "./value-request-state";
import {RequestStateValue} from "./request-state";

/**
 * A RequestState which always emits an error
 * @category RequestState
 */
export class ErrorRequestState<T> extends IValueRequestState<T> {

  readonly request$: Observable<never>;
  readonly value$ = EMPTY;
  protected readonly state = signal<RequestStateValue<T>|undefined>(undefined);

  readonly loading: Signal<boolean> = signal(false);
  readonly error: Signal<Error>;
  readonly cancelled: Signal<boolean> = signal(false);

  constructor(getError: () => Error, defaultValue: T) {
    super(defaultValue);

    this.error = signal(getError());
    this.request$ = throwError(getError);
  }

  cancel(): boolean {
    return false;
  }
}
