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

  // bad json body from the client
  if ((err as { type?: string }).type === "entity.parse.failed") {
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Invalid JSON body" },
    });
    return;
  }

  // file upload errors from multer
  if ((err as { name?: string }).name === "MulterError") {
    if ((err as { code?: string }).code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        error: { code: "PAYLOAD_TOO_LARGE", message: "Resume must be under 5 MB" },
      });
      return;
    }
    res.status(400).json({
      error: { code: "INVALID_FILE", message: "Invalid file upload" },
    });
    return;
  }

  // body bigger than the limit
  if ((err as { type?: string }).type === "entity.too.large") {
    res.status(413).json({
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request body too large" },
    });
    return;
  }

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
