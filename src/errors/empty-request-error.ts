export class EmptyRequestError extends Error {

  static Observable(): EmptyRequestError {
    return new EmptyRequestError("Request State observable completed before emitting a value");
  }

  static Promise(): EmptyRequestError {
    return new EmptyRequestError("Promise never returned value");
  }

  constructor(message: string) {
    super(message);
  }

  static Value() {
    return undefined;
  }
}
