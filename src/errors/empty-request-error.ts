export class EmptyRequestError extends Error {

  static Observable(): EmptyRequestError {
    return new EmptyRequestError("Request State observable completed before emitting a value");
  }

  static Undefined(): EmptyRequestError {
    return new EmptyRequestError("Request State received undefined. Use null instead");
  }

  constructor(message: string) {
    super(message);
  }
}
