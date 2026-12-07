import {from, ReplaySubject, Subscribable, Unsubscribable} from "rxjs";
import {signal} from "@angular/core";
import {Defined, parseError} from "@juulsgaard/ts-tools";
import {IValueRequestState} from "./value-request-state";
import {StateValue} from "./request-state";
import {isSubscribable} from "@juulsgaard/rxjs-tools";
import {EmptyRequestError} from "../errors/empty-request-error";
import {isDefined} from "../type-guards";

/**
 * A RequestState representing a pending async action
 * @category RequestState
 */
export class AsyncRequestState<T> extends IValueRequestState<T> {

  private readonly _request$ = new ReplaySubject<Defined<T>>();
  readonly request$ = this._request$.asObservable();

  private readonly _value$ = new ReplaySubject<Defined<T>>();
  readonly value$ = this._value$.asObservable();

  protected readonly state = signal<StateValue<T>>(undefined);

  private readonly _loading = signal(true);
  readonly loading = this._loading.asReadonly();

  private readonly _error = signal<Error | undefined>(undefined);
  readonly error = this._error.asReadonly();

  private readonly _cancelled = signal(false);
  readonly cancelled = this._cancelled.asReadonly();

  private readonly sub: Unsubscribable;

  constructor(request: PromiseLike<T> | Subscribable<T>, defaultValue: T) {
    super(defaultValue);

    const request$ = isSubscribable(request) ? request : from(request);

    this.sub = request$.subscribe({
      next: x => this.onValue(x),
      error: x => this.onError(x),
      complete: () => this.onError(EmptyRequestError.Observable())
    });
  }

  private onError(error: unknown | Error): void {
    if (this.completed()) return;

    const parsed = parseError(error);
    this._request$.error(parsed);

    this._value$.complete();

    this._loading.set(false);
    this._error.set(parsed);
  }

  private onValue(value: T) {
    if (this.completed()) return;

    if (!isDefined(value)) {
      this.onError(EmptyRequestError.Undefined())
      return;
    }

    this.sub.unsubscribe();

    this._request$.next(value);
    this._request$.complete();

    this._value$.next(value);
    this._value$.complete();

    this._loading.set(false);
    this.state.set({value});
  }

  cancel(error?: string | Error | (() => Error)): boolean {
    if (this.completed()) return false;

    this._cancelled.set(true);
    this.sub.unsubscribe();

    const fullError = IValueRequestState.CancelError(error);
    this.onError(fullError);

    return true;
  }
}

