// validate middleware: checks the body with a zod schema
import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

export function validate(schema: ZodSchema) {

  return (req: Request, res: Response, next: NextFunction) => {

    const result = schema.safeParse(req.body);

    if (!result.success) {
      const first = result.error.issues[0];
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: `${first.path.join(".")}: ${first.message}`,
        },
      });
      return;
    }

    req.body = result.data;
    next();
  };
}
