// error helpers: one error shape for the whole api
import { Request, Response, NextFunction } from "express";

// throw this anywhere, the error handler turns it into a response
export class AppError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// wraps async handlers so thrown errors reach the error handler
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {

  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// last middleware: turns errors into { error: { code, message } }
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) {

  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { code: "SERVER_ERROR", message: "Something went wrong" },
  });
}
