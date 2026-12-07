import {first, Observable, Observer, Subscribable, Unsubscribable} from "rxjs";
import {computed, Signal} from "@angular/core";
import {isFunction, isString, parseError} from "@juulsgaard/ts-tools";
import {CancelledError} from "@juulsgaard/rxjs-tools";
import {CancelErrorSrc, IRequestState, RequestStateError, StateValue} from "./request-state";
import {EmptyRequestError} from "../errors/empty-request-error";

/**
 * A class representing the state of a request with a known return type
 * @category RequestState
 */
export abstract class IValueRequestState<T> extends IRequestState implements Subscribable<T>, Promise<T> {

  abstract override readonly request$: Observable<T>;
  abstract override readonly value$: Observable<T>;

  protected abstract override readonly state: Signal<StateValue<T>>;

  override readonly valueOrDefault: Signal<T|undefined> = computed(() => {
    const state = this.state();
    if (state === undefined) return undefined;
    return state.value;
  });

  override readonly value: Signal<T> = computed(() => {
    const error = this.error();
    if (error) throw new RequestStateError('error', error, 'Request State is in failed state');

    const state = this.state();
    if (state === undefined) throw new RequestStateError('pending', error, 'Request State is pending');
    return state.value;
  });

  override subscribe(observer: Partial<Observer<T>>): Unsubscribable {
    return this.request$.subscribe(observer);
  }

  //<editor-fold desc="Promise">
  then<TResult = T, TError = never>(
    onValue?: (value: T) => TResult | PromiseLike<TResult>,
    onError?: (error: Error) => TError | PromiseLike<TError>
  ): Promise<TResult | TError> {
    return new Promise<TResult | TError>((resolve, reject) => {
      let emitted = false;
      this.request$.pipe(first()).subscribe({
        next: v => {
          if (emitted) return;
          emitted = true;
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
          if (emitted) return;
          emitted = true;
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
        },
        complete: () => {
          if (emitted) return;
          try {
            const error = EmptyRequestError.Promise();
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
      let emitted = false;
      this.request$.pipe(first()).subscribe({
        next: v => {
          if (emitted) return;
          emitted = true;
          try {
            onComplete();
            resolve(v);
          } catch (e) {
            reject(parseError(e));
          }
        },
        error: e => {
          if (emitted) return;
          emitted = true;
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

  get [Symbol.toStringTag](): string {
    return '[object ValueRequestState]';
  }

  //</editor-fold>

  public static CancelError(error: CancelErrorSrc | undefined): Error {
    const fullError = isString(error) ? new CancelledError(error) : isFunction(error) ? error() : error;
    return fullError ?? new CancelledError("Request was cancelled");
  }
}
