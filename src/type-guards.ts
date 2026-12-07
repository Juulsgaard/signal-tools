import {Defined} from "@juulsgaard/ts-tools";

export function isDefined<T>(value: T): value is Defined<T> {
  return value !== undefined;
}
