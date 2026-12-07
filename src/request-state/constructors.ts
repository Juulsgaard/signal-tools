import {delay, Observable, of, Subscribable} from "rxjs";
import {IRequestState} from "./request-state";
import {WritableRequestState} from "./writable-request-state";
import {AsyncRequestState} from "./async-request-state";
import {StaticRequestState} from "./static-request-state";
import {ErrorRequestState} from "./error-request-state";
import {LoadingRequestState} from "./loading-request-state";
import {IdleRequestState} from "./idle-request-state";
import {isPromiseLike} from "@juulsgaard/ts-tools";
import {IValueRequestState} from "./value-request-state";
import {isSubscribable} from "@juulsgaard/rxjs-tools";

/**
 * Create a RequestState from a request or static value
 * @param data - The request or value
 * @category RequestState
 */
function valueRequestState<T>(
  data: PromiseLike<T> | Observable<T> | Subscribable<T> | T
): IValueRequestState<T> {
  if (data instanceof IValueRequestState) return data;
  if (isSubscribable(data)) return new AsyncRequestState<T>(data);
  if (isPromiseLike(data)) return new AsyncRequestState<T>(data);
  return new StaticRequestState<T>(data);
}


function errorRequestState(error: Error | (() => Error), defaultValue?: unknown): IRequestState;
function errorRequestState<T>(
  error: Error | (() => Error)
): IValueRequestState<T>;
function errorRequestState<T>(
  error: Error | (() => Error)
): IValueRequestState<T> {
  return new ErrorRequestState<T>(error instanceof Error ? () => error : error);
}


function loadingRequestState(): IRequestState;
function loadingRequestState<T>(): IValueRequestState<T>;
function loadingRequestState(duration: number): IRequestState;
function loadingRequestState<T>(duration: number, value: T): IValueRequestState<T>;
function loadingRequestState<T>(duration?: number, value?: T): IRequestState | IValueRequestState<T> {
  if (duration === undefined) return new LoadingRequestState<T>();
  return valueRequestState(of(value).pipe(delay(duration)));
}

function idleRequestState(): IRequestState;
function idleRequestState<T>(): IValueRequestState<T>;
function idleRequestState<T>(): IValueRequestState<T> {
  return new IdleRequestState<T>();
}

interface WritableRequestStateOptions<T> {
  onCancel?: () => void;
}

function writableRequestState<T>(options?: WritableRequestStateOptions<T>): WritableRequestState<T>;
function writableRequestState<T>(options?: WritableRequestStateOptions<T>): WritableRequestState<T> {
  return new WritableRequestState<T>(options?.onCancel);
}

/** @category RequestState */
interface AltConstructors {

  /**
   * Create a writable RequestState
   * @param options - Options for the request state
   * @category RequestState
   */
  writable<T>(options?: WritableRequestStateOptions<T>): WritableRequestState<T>;

  /**
   * Create a RequestState emitting an error
   * @param error - The error to emit
   * @category RequestState
   */
  error(error: Error | (() => Error)): IRequestState;

  /**
   * Create a typed RequestState emitting an error
   * @param error - The error to emit
   * @category RequestState
   */
  error<T>(error: Error | (() => Error)): IValueRequestState<T>;


  /**
   * Create a RequestState which is always loading
   * @category RequestState
   */
  loading(): IRequestState;

  /**
   * Create a typed RequestState which is always loading
   * @category RequestState
   */
  loading<T>(): IValueRequestState<T>;

  /**
   * Create a RequestState that resolves after an amount of time
   * @param duration - The loading duration in milliseconds
   * @category RequestState
   */
  loading(duration: number): IRequestState;

  /**
   * Create a RequestState that resolves with a value after an amount of time
   * @param duration - The loading duration in milliseconds
   * @param value - The value to resolve with after the delay
   * @category RequestState
   */
  loading<T>(duration: number, value: T): IValueRequestState<T>;

  /**
   * Create an empty RequestState
   * @category RequestState
   */
  idle(): IRequestState;

  /**
   * Create a typed empty RequestState
   * @category RequestState
   */
  idle<T>(): IValueRequestState<T>;

  /**
   * Create a typed empty RequestState
   * @category RequestState
   */
  idle<T>(defaultValue: T): IValueRequestState<T>;
}

const compiled = valueRequestState as typeof valueRequestState & AltConstructors

compiled.writable = writableRequestState;
compiled.error = errorRequestState;
compiled.loading = loadingRequestState;
compiled.idle = idleRequestState;

export const requestState = compiled;
