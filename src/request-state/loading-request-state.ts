import {ReplaySubject, Subject} from "rxjs";
import {Signal, signal} from "@angular/core";
import {CancelErrorSrc, IValueRequestState} from "./request-state";

/**
 * A RequestState which is perpetually loading
 * @category RequestState
 */
export class LoadingRequestState<T> extends IValueRequestState<T> {

  private readonly _request$ = new ReplaySubject<T>();
  readonly request$ = this._request$.asObservable();

  private readonly _result$ = new Subject<T>();
  readonly result$ = this._result$.asObservable();

  readonly result = signal(undefined).asReadonly();
  readonly succeeded: Signal<false> = signal(false);

  private readonly _loading = signal(true);
  readonly loading: Signal<boolean> = this._loading.asReadonly();

  private readonly _error = signal<Error | undefined>(undefined);
  readonly error = this._error.asReadonly();

  private readonly _completed = signal(false);
  readonly completed = this._completed.asReadonly();

  private readonly _cancelled = signal(false);
  readonly cancelled = this._cancelled.asReadonly();

  cancel(error?: CancelErrorSrc): boolean {
    if (this.completed()) return false;
    this._completed.set(true);
    this._cancelled.set(true);

    const fullError = IValueRequestState.CancelError(error);
    this._request$.error(fullError);
    this._result$.complete();

    this._loading.set(false);
    this._error.set(fullError);

    return true;
  }
}
