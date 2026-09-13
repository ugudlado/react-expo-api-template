export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export const unauthorized = (message = "Authentication required") =>
  new AppError(401, "UNAUTHORIZED", message);
export const forbidden = (message = "Permission denied") =>
  new AppError(403, "FORBIDDEN", message);
export const conflict = (message: string) =>
  new AppError(409, "CONFLICT", message);
