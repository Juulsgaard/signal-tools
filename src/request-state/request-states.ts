import {
  computed, Resource, ResourceSnapshot, ResourceStatus, Signal, signal, untracked, WritableSignal
} from "@angular/core";
import {IValueRequestState} from "./value-request-state";
import {requestState} from "./constructors";

export function requestStates<T>(options: FullRequestStateCollectionOptions<T>): RequestStateCollection<T>;
export function requestStates<T>(options?: RequestStateCollectionOptions): RequestStateCollection<T|undefined>;
export function requestStates<T>(options?: RequestStateCollectionOptions|FullRequestStateCollectionOptions<T>): RequestStateCollection<T|undefined> {
  options ??= {};
  const defaultValue = 'defaultValue' in options ? options.defaultValue : undefined;
  return new RequestStateCollection<T|undefined>(defaultValue, options);
}

export interface RequestStateCollectionOptions {
  /** Cancel a pending request if a new one is added */
  cancelPending?: boolean;
}

export interface FullRequestStateCollectionOptions<T> extends RequestStateCollectionOptions {
  defaultValue: NoInfer<T>;
}

export class RequestStateCollection<T> implements Resource<T> {

  private readonly stableState: WritableSignal<IValueRequestState<T>>;
  private readonly pendingState: WritableSignal<IValueRequestState<T> | undefined> = signal(undefined);

  readonly state = computed(() => {
    const pending = this.pendingState();
    if (pending && pending.completed()) return pending;
    return this.stableState();
  });

  readonly loading: Signal<boolean> = computed(() => this.pendingState()?.loading() ?? false);

  readonly error: Signal<Error | undefined> = computed(() => this.state().error());
  readonly failed: Signal<boolean> = computed(() => this.error() !== undefined);

  readonly succeeded: Signal<boolean> = computed(() => this.state().succeeded());
  readonly valueOrDefault: Signal<T> = computed(() => this.state().valueOrDefault());
  readonly value: Signal<T> = computed(() => this.state().value());

  constructor(defaultValue: T, private readonly options: RequestStateCollectionOptions) {
    this.stableState = signal(requestState.idle(defaultValue));
  }

  public addState(state: IValueRequestState<T>) {

    const pending = untracked(this.pendingState);
    if (pending && untracked(pending.succeeded)) this.stableState.set(pending);

    if (this.options?.cancelPending) pending?.cancel();

    this.pendingState.set(state);
  }

  get isLoading(): Signal<boolean> {
    return this.loading;
  }

  readonly status: Signal<ResourceStatus> = computed(() => {
    if (this.failed()) return 'error';
    if (this.loading()) return 'loading';
    if (this.succeeded()) return 'resolved';
    return 'idle';
  });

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

  hasValue(): this is RequestStateCollection<Exclude<T, undefined>> {
    return this._hasValue();
  }
}
