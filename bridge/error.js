export class BridgeError extends Error {
  constructor(message, { code = "BRIDGE_ERROR", category = "bridge", retryable = null, details = undefined, response = undefined } = {}) {
    super(message);
    this.name = "BridgeError";
    this.code = code;
    this.category = category;
    this.retryable = retryable;
    this.details = details;
    this.response = response;
  }
}
