import {Observable, Observer, Subscribable, Unsubscribable} from "rxjs";
import {computed, Resource, ResourceSnapshot, ResourceStatus, Signal} from "@angular/core";
import {Defined} from "@juulsgaard/ts-tools";

/**
 * A class representing the state of a request
 * @category RequestState
 */
export abstract class IRequestState implements Subscribable<unknown>, Promise<unknown>, Resource<unknown> {

  /** The underlying request */
  abstract readonly request$: Observable<unknown>;
  /** The result of the request */
  abstract readonly value$: Observable<unknown>;

  protected abstract readonly state: Signal<StateValue<unknown>>;

  /** The result of the request, or default value if not completed */
  abstract readonly valueOrDefault: Signal<unknown>;
  /** The result of the request or default value if unresolved - Throws when failed */
  abstract readonly value: Signal<unknown>;

  /** Emits the error if one is thrown by the request. Otherwise undefined */
  abstract readonly error: Signal<Error | undefined>;

  /** Emits true when the request is running */
  abstract readonly loading: Signal<boolean>;
  /** Emits true if the request was cancelled before completing */
  abstract readonly cancelled: Signal<boolean>;

  /** Emits true if the request failed */
  readonly failed: Signal<boolean> = computed(() => this.error() != null);
  /** Emits true if the request completed successfully */
  readonly succeeded: Signal<boolean> = computed(() => this.state() != null && !this.failed());
  /** Emits true when the request has completed */
  readonly completed: Signal<boolean> = computed(() => this.succeeded() || this.failed());

  //<editor-fold desc="Resource">
  get isLoading(): Signal<boolean> {
    return this.loading;
  }

  readonly status: Signal<ResourceStatus> = computed((): ResourceStatus => {
    if (this.failed()) return 'error';
    if (this.loading()) return 'loading';
    if (this.succeeded()) return 'resolved';
    return 'idle';
  });

  abstract readonly snapshot: Signal<ResourceSnapshot<unknown>>;

  abstract hasValue(this: IRequestState): this is Resource<unknown>;
  //</editor-fold>

  //<editor-fold desc="Promise">
  /**
   * Perform actions when the request finishes
   * @param onValue - Action to perform on successful resolution
   * @param onError - Action to perform on error
   */
  abstract then<TResult = unknown, TError = never>(
    onValue?: (value: unknown) => TResult | PromiseLike<TResult>,
    onError?: (error: Error) => TError | PromiseLike<TError>
  ): Promise<TResult | TError>;

  /**
   * Perform an action if the request fails
   * @param onError
   */
  abstract catch<TError = never>(onError?: (error: Error) => TError | PromiseLike<TError>): Promise<unknown | TError>;

  /**
   * Perform an action when the request finishes (Error or Success)
   * @param onComplete
   */
  abstract finally(onComplete?: (error?: Error) => void): Promise<unknown>;

  get [Symbol.toStringTag]() {
    return '[object RequestState]';
  }

  //</editor-fold>

  /**
   * Subscribe to the underlying request Observable
   * @param observer
   */
  subscribe(observer: Partial<Observer<unknown>>): Unsubscribable {
    return this.request$.subscribe(observer);
  }

  /**
   * Cancel a running request
   * @param error - Optionally provide a custom error to throw when cancelling the request
   */
  abstract cancel(error?: CancelErrorSrc): boolean;
}


export class RequestStateError extends Error {
  constructor(error: Error) {
    super(error.message, {cause: error.cause});
  }
}

export type CancelErrorSrc = string | Error | (() => Error);
export type ValueObject<T> = { readonly value: T };
export type StateValue<T> = ValueObject<Defined<T>> | undefined;
