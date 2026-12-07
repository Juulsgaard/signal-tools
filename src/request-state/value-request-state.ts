import {first, Observable, Observer, Subscribable, Unsubscribable} from "rxjs";
import {computed, Resource, ResourceSnapshot, Signal} from "@angular/core";
import {isFunction, isString, parseError} from "@juulsgaard/ts-tools";
import {CancelledError} from "@juulsgaard/rxjs-tools";
import {CancelErrorSrc, IRequestState, RequestStateError, RequestStateValue} from "./request-state";

/**
 * A class representing the state of a request with a known return type
 * @category RequestState
 */
export abstract class IValueRequestState<T> extends IRequestState implements Subscribable<T>, Promise<T>, Resource<T> {

  abstract override readonly request$: Observable<T>;
  abstract override readonly value$: Observable<T>;

  protected abstract override readonly state: Signal<RequestStateValue<T> | undefined>;

  override readonly valueOrDefault: Signal<T> = computed(() => {
    const state = this.state();
    if (state === undefined) return this.defaultValue;
    return state.value;
  });

  override readonly value: Signal<T> = computed(() => {
    const error = this.error();
    if (error) throw new RequestStateError(error);
    return this.valueOrDefault();
  });

  constructor(readonly defaultValue: T) {
    super();
  }

  override subscribe(observer: Partial<Observer<T>>): Unsubscribable {
    return this.request$.subscribe(observer);
  }

  readonly snapshot: Signal<ResourceSnapshot<T>> = computed((): ResourceSnapshot<T> => {
    const status = this.status();

    if (status === 'error') {
      return {status: 'error', error: this.error()!};
    }

    return {status, value: this.value()}
  });

  private readonly _hasValue = computed(() => {
    if (!this.succeeded()) return false;
    return this.valueOrDefault() !== undefined;
  });

  override hasValue(): this is IValueRequestState<Exclude<T, undefined>> {
    return this._hasValue();
  }

  //<editor-fold desc="Promise">
  then<TResult = T, TError = never>(
    onValue?: (value: T) => TResult | PromiseLike<TResult>,
    onError?: (error: Error) => TError | PromiseLike<TError>
  ): Promise<TResult | TError> {
    return new Promise<TResult | TError>((resolve, reject) => {
      this.request$.pipe(first()).subscribe({
        next: v => {
          try {
            if (onValue) {
              resolve(onValue(v));
            } else {
              resolve(v as unknown as TResult);
            }
          } catch (e) {
            reject(parseError(e));
          }
        },
        error: e => {
          try {
            const error = parseError(e);
            if (onError) {
              resolve(onError(error));
            } else {
              reject(error);
            }
          } catch (e) {
            reject(parseError(e));
          }
        }
      });
    });
  }

  catch<TError = never>(onError?: (error: Error) => TError | PromiseLike<TError>): Promise<T | TError> {
    return this.then(undefined, onError);
  }

  finally(onComplete: (error?: Error) => void): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.request$.pipe(first()).subscribe({
        next: v => {
          try {
            onComplete();
            resolve(v);
          } catch (e) {
            reject(parseError(e));
          }
        },
        error: e => {
          try {
            const error = parseError(e);
            onComplete(error);
            reject(error);
          } catch (e) {
            reject(parseError(e));
          }
        }
      });
    });
  }

  override get [Symbol.toStringTag](): string {
    return '[object ValueRequestState]';
  }

  //</editor-fold>

  public static CancelError(error: CancelErrorSrc | undefined): Error {
    const fullError = isString(error) ? new CancelledError(error) : isFunction(error) ? error() : error;
    return fullError ?? new CancelledError("Request was cancelled");
  }
}
