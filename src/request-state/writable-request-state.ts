import {ReplaySubject} from "rxjs";
import {signal} from "@angular/core";
import {parseError} from "@juulsgaard/ts-tools";
import {CancelErrorSrc, IValueRequestState} from "./request-state";

/**
 * A manually populated RequestState
 * @category RequestState
 */
export class WritableRequestState<T> extends IValueRequestState<T> {

  private readonly _completed = signal(false);
  readonly completed = this._completed.asReadonly();

  private readonly _succeeded = signal(false);
  readonly succeeded = this._succeeded.asReadonly();

  private readonly _request$ = new ReplaySubject<T>();
  readonly request$ = this._request$.asObservable();

  private readonly _result$ = new ReplaySubject<T>();
  readonly result$ = this._result$.asObservable();

  private readonly _result = signal<T | undefined>(undefined);
  readonly result = this._result.asReadonly();

  private readonly _loading = signal(true);
  readonly loading = this._loading.asReadonly();

  private readonly _error = signal<Error | undefined>(undefined);
  readonly error = this._error.asReadonly();

  private readonly _cancelled = signal(false);
  readonly cancelled = this._cancelled.asReadonly();

  constructor(private readonly onCancel?: () => void) {
    super();
  }

  /**
   * Create a Readonly version of the RequestState
   */
  asReadonly(): IValueRequestState<T> {
    return this;
  }

  /**
   * Set the RequestState to an Error state
   * @param error - The error for the RequestState
   */
  setError(error: Error | string | unknown): void {
    if (this.completed()) return;
    this._completed.set(true);

    const parsed = parseError(error);

    this._request$.error(parsed);
    this._result$.complete();

    this._loading.set(false);
    this._error.set(parsed);
  }

  /**
   * Set the RequestState to a completed state with a given value
   * @param value - The value to emit
   */
  setValue(value: T) {
    if (this.completed()) return;
    this._completed.set(true);

    this._request$.next(value);
    this._request$.complete();

    this._result$.next(value);
    this._result$.complete();

    this._loading.set(false);
    this._result.set(value);
    this._succeeded.set(true);
  }

  cancel(error?: CancelErrorSrc) {
    if (this.completed()) return false;

    this._cancelled.set(true);
    this.onCancel?.();

    const fullError = IValueRequestState.CancelError(error);
    this.setError(fullError);

    return true;
  }
}
