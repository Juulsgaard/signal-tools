import {ReplaySubject, Subject} from "rxjs";
import {Signal, signal} from "@angular/core";
import {CancelErrorSrc, RequestStateValue} from "./request-state";
import {IValueRequestState} from "./value-request-state";

/**
 * A RequestState which is perpetually loading
 * @category RequestState
 */
export class LoadingRequestState<T> extends IValueRequestState<T> {

  private readonly _request$ = new ReplaySubject<T>();
  readonly request$ = this._request$.asObservable();

  private readonly _value$ = new Subject<T>();
  readonly value$ = this._value$.asObservable();

  protected readonly state = signal<RequestStateValue<T>|undefined>(undefined);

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
