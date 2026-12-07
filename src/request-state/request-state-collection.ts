import {
  computed, Resource, ResourceSnapshot, ResourceStatus, Signal, signal, untracked, WritableSignal
} from "@angular/core";
import {IValueRequestState} from "./value-request-state";
import {requestState} from "./constructors";
import {CancelErrorSrc, RequestStateError} from "./request-state";
import {Defined} from "@juulsgaard/ts-tools";

export function requestStates<T>(options?: RequestStateCollectionOptions): RequestStateCollection<T> {
  options ??= {};
  return new RequestStateCollection<T>(options);
}

export interface RequestStateCollectionOptions {
  /** Cancel a pending request if a new one is added */
  cancelPending?: boolean;
}

export class RequestStateCollection<T> implements Resource<T|undefined> {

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
  readonly valueOrDefault: Signal<T|undefined> = computed(() => this.state().valueOrDefault());

  readonly value: Signal<T|undefined> = computed(() => {
    const error = this.error();
    if (error) throw new RequestStateError('error', error, 'Request State is in failed state');
    return this.valueOrDefault();
  });

  constructor(private readonly options: RequestStateCollectionOptions) {
    this.stableState = signal(requestState.idle<T>());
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

  readonly snapshot: Signal<ResourceSnapshot<T|undefined>> = computed((): ResourceSnapshot<T|undefined> => {
    const status = this.status();

    if (status === 'error') {
      return {status: 'error', error: this.error()!};
    }

    return {status, value: this.valueOrDefault()}
  });

  private readonly _hasValue = computed(() => {
    if (!this.succeeded()) return false;
    return this.valueOrDefault() !== undefined;
  });

  hasValue(this: T extends undefined ? this : never): this is Resource<Defined<T>>;
  hasValue(): boolean {
    return this._hasValue();
  }

  cancel(error?: CancelErrorSrc) {
    return untracked(this.pendingState)?.cancel() ?? false;
  }
}
