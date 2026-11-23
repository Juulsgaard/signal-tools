import {from, isObservable, Observable, ReplaySubject, Subscription, take} from "rxjs";
import {signal} from "@angular/core";
import {parseError} from "@juulsgaard/ts-tools";
import {IValueRequestState} from "./request-state";

/**
 * A RequestState representing a pending async action
 * @category RequestState
 */
export class AsyncRequestState<T> extends IValueRequestState<T> {

  private readonly _request$ = new ReplaySubject<T>();
  readonly request$ = this._request$.asObservable();

  private readonly _result$ = new ReplaySubject<T>();
  readonly result$ = this._result$.asObservable();

  private readonly _completed = signal(false);
  readonly completed = this._completed.asReadonly();

  private readonly _succeeded = signal(false);
  readonly succeeded = this._succeeded.asReadonly();

  private readonly _result = signal<T | undefined>(undefined);
  readonly result = this._result.asReadonly();

  private readonly _loading = signal(true);
  readonly loading = this._loading.asReadonly();

  private readonly _error = signal<Error | undefined>(undefined);
  readonly error = this._error.asReadonly();

  private readonly _cancelled = signal(false);
  readonly cancelled = this._cancelled.asReadonly();

  private readonly sub: Subscription;

  constructor(request: Promise<T> | Observable<T>) {
    super();

    const request$ = isObservable(request) ? request.pipe(take(1)) : from(request);

    this.sub = request$.subscribe({
      next: x => this.onValue(x),
      error: x => this.onError(x),
      complete: () => this.onCompleted()
    });
  }

  private onError(error: unknown | Error): void {
    if (this.completed()) return;
    this._completed.set(true);

    const parsed = parseError(error);
    this._request$.error(parsed);

    this._result$.complete();

    this._loading.set(false);
    this._error.set(parsed);
  }

  private onValue(value: T) {
    if (this.completed()) return;
    this._completed.set(true);

    this._request$.next(value);
    this._request$.complete();

    this._result$.next(value);
    this._result$.complete();

    this._succeeded.set(true);
    this._loading.set(false);
    this._result.set(value);
  }

  private onCompleted() {
    if (this.completed()) return;
    this._completed.set(true);

    this._request$.complete();
    this._result$.complete();
    this._loading.set(false);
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
