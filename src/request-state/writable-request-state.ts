import {ReplaySubject} from "rxjs";
import {signal} from "@angular/core";
import {parseError} from "@juulsgaard/ts-tools";
import {CancelErrorSrc, StateValue} from "./request-state";
import {IValueRequestState} from "./value-request-state";

/**
 * A manually populated RequestState
 * @category RequestState
 */
export class WritableRequestState<T> extends IValueRequestState<T> {

  private readonly _request$ = new ReplaySubject<T>();
  readonly request$ = this._request$.asObservable();

  private readonly _value$ = new ReplaySubject<T>();
  readonly value$ = this._value$.asObservable();

  protected readonly state = signal<StateValue<T>>(undefined);

  private readonly _loading = signal(true);
  readonly loading = this._loading.asReadonly();

  private readonly _error = signal<Error | undefined>(undefined);
  readonly error = this._error.asReadonly();

  private readonly _cancelled = signal(false);
  readonly cancelled = this._cancelled.asReadonly();

  constructor(private readonly onCancel: (() => void)|undefined) {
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

    this._loading.set(false);

    const parsed = parseError(error);
    this._error.set(parsed);

    this._request$.error(parsed);
    this._value$.complete();
  }

  /**
   * Set the RequestState to a completed state with a given value
   * @param value - The value to emit
   */
  setValue(value: T) {
    if (this.completed()) return;

    this._loading.set(false);
    this.state.set({value});

    this._request$.next(value);
    this._request$.complete();

    this._value$.next(value);
    this._value$.complete();
  }

  cancel(error?: CancelErrorSrc) {
    if (this.completed()) return false;

    this._cancelled.set(true);

    const fullError = IValueRequestState.CancelError(error);
    this.setError(fullError);

    this.onCancel?.();

    return true;
  }
}
