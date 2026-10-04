import {linkedSignal, Signal, ValueEqualityFn, WritableSignal} from "@angular/core";
import {parseError} from "@juulsgaard/ts-tools";

interface ProxySignalOptions<TOut> {
  equal?: ValueEqualityFn<TOut>;
}

export type ProxySignal<T> = WritableSignal<T> & {
  readonly error: Signal<Error | undefined>
}

/**
 * Create a writable signal that proxies another signal via a custom setter
 * @param signal - The signal to proxy
 * @param getter - The getter for the proxy
 * @param setter - The setter for the proxy
 * @param options - Options to change behaviour of the proxy
 */
export function proxySignal<T, TOut>(
  signal: WritableSignal<T>,
  getter: (value: T) => TOut,
  setter: (value: TOut, setError: (e: Error | string | undefined) => void) => T,
  options?: NoInfer<ProxySignalOptions<TOut>>
): ProxySignal<TOut> {

  const error = linkedSignal({
    source: signal,
    computation: () => undefined as Error | undefined
  });

  const output = linkedSignal(() => getter(signal()), {
    equal: options?.equal,
    set: (value, rawSet) => {

      let parserError: Error | undefined;
      const setError = (e: Error | string | undefined) => {
        parserError = e == null ? undefined : parseError(e)
      };

      try {
        const mapped = setter(value, setError);
        signal.set(mapped);
        error.set(parserError);
        rawSet(value);
      } catch (e) {
        error.set(parseError(e));
      }
    }
  });

  (output as any).error = error.asReadonly();

  return output as ProxySignal<TOut>;
}
