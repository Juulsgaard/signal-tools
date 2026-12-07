import {delay, of, Subscribable} from "rxjs";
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
import {isDefined} from "../type-guards";

/**
 * Create a RequestState from a request
 * @param data - The request
 * @category RequestState
 */
function valueRequestState<T>(
  data: PromiseLike<T> | Subscribable<T>
): IValueRequestState<T | undefined>;
/**
 * Create a static value
 * @param data - The value
 * @category RequestState
 */
function valueRequestState<T>(
  data: T
): StaticRequestState<T>;
/**
 * Create a RequestState from a request
 * @param data - The request
 * @category RequestState
 */
function valueRequestState<T>(
  data: PromiseLike<T> | Subscribable<T>|T
): IValueRequestState<T | undefined>;
/**
 * Create a RequestState from a request
 * @param data - The request
 * @param defaultValue - A default value for the request state
 * @category RequestState
 */
function valueRequestState<T>(
  data: PromiseLike<T> | Subscribable<T> | T,
  defaultValue: NoInfer<T>
): IValueRequestState<T>;
function valueRequestState<T>(
  data: T | PromiseLike<T> | Subscribable<T>,
  defaultValue?: NoInfer<T>
): IValueRequestState<T | undefined> {
  if (isSubscribable(data)) return new AsyncRequestState<T | undefined>(data, defaultValue);
  if (isPromiseLike(data)) return new AsyncRequestState<T | undefined>(data, defaultValue);
  if (!isDefined(data)) return new IdleRequestState<T|undefined>(undefined);
  return new StaticRequestState<T>(data);
}


function errorRequestState(error: Error | (() => Error), defaultValue?: unknown): IRequestState;
function errorRequestState<T>(
  error: Error | (() => Error)
): IValueRequestState<T|undefined>;
function errorRequestState<T>(
  error: Error | (() => Error)
): IValueRequestState<T|undefined> {
  return new ErrorRequestState<T|undefined>(error instanceof Error ? () => error : error, undefined);
}


function loadingRequestState(): IRequestState;
function loadingRequestState<T>(): IValueRequestState<T|undefined>;
function loadingRequestState(duration: number): IRequestState;
function loadingRequestState<T>(duration: number, value: T): IValueRequestState<T|undefined>;
function loadingRequestState<T>(duration?: number, value?: T): IRequestState | IValueRequestState<T|undefined> {
  if (duration === undefined) return new LoadingRequestState<T|undefined>(undefined);
  return valueRequestState(of(value).pipe(delay(duration)));
}

function idleRequestState(): IRequestState;
function idleRequestState<T>(): IValueRequestState<T|undefined>;
function idleRequestState<T>(defaultValue: T): IValueRequestState<T>;
function idleRequestState<T>(defaultValue?: T): IValueRequestState<T|undefined> {
  return new IdleRequestState<T|undefined>(defaultValue);
}

interface WritableRequestStateOptions<T> {
  onCancel?: () => void;
  defaultValue?: NoInfer<T>;
}

function writableRequestState<T>(options: WritableRequestStateOptions<T> & {defaultValue: NoInfer<T>}): WritableRequestState<T>;
function writableRequestState<T>(options?: WritableRequestStateOptions<T>): WritableRequestState<T|undefined>;
function writableRequestState<T>(options?: WritableRequestStateOptions<T>): WritableRequestState<T|undefined> {
  return new WritableRequestState<T|undefined>(options?.onCancel, options?.defaultValue);
}

/** @category RequestState */
interface AltConstructors {
  /**
   * Create a writable RequestState
   * @param options - Options for the request state
   * @category RequestState
   */
  writable<T>(options: WritableRequestStateOptions<T> & {defaultValue: NoInfer<T>}): WritableRequestState<T>;
  /**
   * Create a writable RequestState
   * @param options - Options for the request state
   * @category RequestState
   */
  writable<T>(options?: WritableRequestStateOptions<T>): WritableRequestState<T|undefined>;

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
  error<T>(error: Error | (() => Error)): IValueRequestState<T|undefined>;


  /**
   * Create a RequestState which is always loading
   * @category RequestState
   */
  loading(): IRequestState;

  /**
   * Create a typed RequestState which is always loading
   * @category RequestState
   */
  loading<T>(): IValueRequestState<T|undefined>;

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
  loading<T>(duration: number, value: T): IValueRequestState<T|undefined>;

  /**
   * Create an empty RequestState
   * @category RequestState
   */
  idle(): IRequestState;

  /**
   * Create a typed empty RequestState
   * @category RequestState
   */
  idle<T>(): IValueRequestState<T|undefined>;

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
