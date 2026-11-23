import {EMPTY, Observable, throwError} from "rxjs";
import {Signal, signal} from "@angular/core";
import {IValueRequestState} from "./request-state";

/**
 * A RequestState which always emits an error
 * @category RequestState
 */
export class ErrorRequestState<T> extends IValueRequestState<T> {

  readonly request$: Observable<never>;
  readonly result$ = EMPTY;
  readonly result = signal(undefined).asReadonly();

  readonly loading: Signal<boolean> = signal(false);
  readonly error: Signal<Error>;
  readonly completed: Signal<boolean> = signal(true);
  readonly succeeded: Signal<boolean> = signal(false);
  readonly cancelled: Signal<boolean> = signal(false);

  constructor(getError: () => Error) {
    super();

    this.error = signal(getError());
    this.request$ = throwError(getError);
  }

  cancel(): boolean {
    return false;
  }
}
