import {from, ReplaySubject, Subscribable, Unsubscribable} from "rxjs";
import {signal} from "@angular/core";
import {parseError} from "@juulsgaard/ts-tools";
import {IValueRequestState} from "./value-request-state";
import {StateValue} from "./request-state";
import {isSubscribable} from "@juulsgaard/rxjs-tools";
import {EmptyRequestError} from "../errors/empty-request-error";

/**
 * A RequestState representing a pending async action
 * @category RequestState
 */
export class AsyncRequestState<T> extends IValueRequestState<T> {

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

  private readonly sub: Unsubscribable;

  constructor(request: PromiseLike<T> | Subscribable<T>) {
    super();
    const request$ = isSubscribable(request) ? request : from(request);

    this.sub = request$.subscribe({
      next: x => this.onValue(x),
      error: x => this.onError(x),
      complete: () => this.onError(EmptyRequestError.Observable())
    });
  }

  private onError(error: unknown | Error): void {
    if (this.completed()) return;

    this._loading.set(false);

    const parsed = parseError(error);
    this._error.set(parsed);

    this.sub.unsubscribe();

    this._request$.error(parsed);
    this._value$.complete();
  }

  private onValue(value: T) {
    if (this.completed()) return;

    this._loading.set(false);
    this.state.set({value});

    this.sub.unsubscribe();

    this._request$.next(value);
    this._request$.complete();

    this._value$.next(value);
    this._value$.complete();
  }

  cancel(error?: string | Error | (() => Error)): boolean {
    if (this.completed()) return false;

    this._cancelled.set(true);

    const fullError = IValueRequestState.CancelError(error);
    this.onError(fullError);

    return true;
  }
}

