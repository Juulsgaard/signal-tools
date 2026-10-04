import {computed, linkedSignal, Signal, WritableSignal} from "@angular/core";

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
): WritableSignal<TOut> {

  const output = linkedSignal(() => getter(signal()));
  output.set = (value) => signal.set(setter(value));
  return output;

}
