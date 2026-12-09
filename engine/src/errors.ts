/** Thrown by a diff function when the two inputs are too far apart to compare. */
export class DiffTooLargeError extends Error {
  constructor(message = "The two files are too different to compare") {
    super(message);
    this.name = "DiffTooLargeError";
  }
}
