import {IValueRequestState} from "./value-request-state";
import {Subscribable} from "rxjs";
import {assertInInjectionContext, effect, Injector, untracked} from "@angular/core";
import {requestState} from "./constructors";
import {RequestStateCollection, RequestStateCollectionOptions, requestStates} from "./request-state-collection";

export interface RequestResourceOptions<T, TParams> extends RequestStateCollectionOptions {
  params: () => TParams;
  loader: (payload: { params: TParams }) => IValueRequestState<T> | PromiseLike<T> | Subscribable<T>;
  defaultValue?: NoInfer<T>;
  injector?: Injector;
}

export function requestResource<T, TParams>(options: RequestResourceOptions<T, TParams> & {
  defaultValue: NoInfer<T>
}): RequestStateCollection<T>;
export function requestResource<T, TParams>(options: RequestResourceOptions<T, TParams>): RequestStateCollection<T | undefined>;
export function requestResource<T, TParams>(options: RequestResourceOptions<T, TParams>): RequestStateCollection<T | undefined> {

  if (!options.injector) assertInInjectionContext(requestResource);

  const state = requestStates<T | undefined>(options);

  if (options.defaultValue !== undefined) {
    state.addState(requestState(options.defaultValue));
  }

  effect(() => {
    const params = options.params();
    const result = untracked(() => options.loader({params}));

    if (result instanceof IValueRequestState) {
      state.addState(result);
      return;
    }

    const resultState = requestState<T | undefined>(result);
    state.addState(resultState);
  }, {injector: options.injector});

  return state;
}
