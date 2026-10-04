import {computed, linkedSignal, Signal, WritableSignal} from "@angular/core";
import {parseError} from "@juulsgaard/ts-tools";

/**
 * Create a signal containing the last 2 values emitted by the input signal
 * @param inputSignal - The signal emitting values
 * @param firstValue - The value to seed as the initial value in the new signal state
 */
export function pairwiseSignal<T>(inputSignal: Signal<T>, firstValue: T): Signal<[prev: T, next: T]> {

  let prevValue = firstValue;

  return computed(() => {
    const nextValue = inputSignal();

    const tuple: [prev: T, next: T] = [prevValue, nextValue];
    prevValue = nextValue;

    return tuple;
  });
}

/**
 * Create a writable signal that proxies another signal via a custom setter
 * @param signal - The signal to proxy
 * @param getter - The getter for the proxy
 * @param setter - The setter for the proxy
 */
export function proxySignal<T, TOut>(
  signal: WritableSignal<T>,
  getter: (value: T) => TOut,
  setter: (value: TOut) => T
): ProxySignal<TOut> {

  const output = linkedSignal(() => getter(signal()));

  const error = linkedSignal({
    source: signal,
    computation: () => undefined as Error | undefined
  });

  output.set = (value) => {
    try {
      signal.set(setter(value));
    } catch (e) {
      error.set(parseError(e));
    }
  };

  (output as any).error = error.asReadonly();

  return output as ProxySignal<TOut>;
}

export type ProxySignal<T> = WritableSignal<T> & {
  readonly error: Signal<Error|undefined>
}
