import {Observable, of} from "rxjs";
import {signal, Signal} from "@angular/core";

import {IValueRequestState} from "./value-request-state";
import {StateValue} from "./request-state";

/**
 * A RequestState which always returns the same value immediately
 * @category RequestState
 */
export class StaticRequestState<T> extends IValueRequestState<T> {

  readonly request$: Observable<T>;
  readonly value$: Observable<T>;
  protected readonly state: Signal<StateValue<T>>;

  readonly loading: Signal<false> = signal(false);
  readonly error: Signal<undefined> = signal(undefined);
  readonly cancelled: Signal<false> = signal(false);

  constructor(value: T) {
    super();

    this.state = signal({value});
    this.request$ = of(value);
    this.value$ = this.request$;
  }

  cancel(): boolean {
    return false;
  }
}
