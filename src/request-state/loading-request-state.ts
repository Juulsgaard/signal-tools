import {ReplaySubject, Subject} from "rxjs";
import {Signal, signal} from "@angular/core";
import {CancelErrorSrc, StateValue} from "./request-state";
import {IValueRequestState} from "./value-request-state";
import {Defined} from "@juulsgaard/ts-tools";

/**
 * A RequestState which is perpetually loading
 * @category RequestState
 */
export class LoadingRequestState<T> extends IValueRequestState<T> {

  private readonly _request$ = new ReplaySubject<Defined<T>>();
  readonly request$ = this._request$.asObservable();

  private readonly _value$ = new Subject<Defined<T>>();
  readonly value$ = this._value$.asObservable();

  protected readonly state = signal<StateValue<T>>(undefined);

  private readonly _loading = signal(true);
  readonly loading: Signal<boolean> = this._loading.asReadonly();

  private readonly _error = signal<Error | undefined>(undefined);
  readonly error = this._error.asReadonly();

  private readonly _cancelled = signal(false);
  readonly cancelled = this._cancelled.asReadonly();

  cancel(error?: CancelErrorSrc): boolean {
    if (this.completed()) return false;
    this._cancelled.set(true);

    const fullError = IValueRequestState.CancelError(error);
    this._request$.error(fullError);
    this._value$.complete();

    this._loading.set(false);
    this._error.set(fullError);

    return true;
  }
}
