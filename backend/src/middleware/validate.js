/**
 * Reusable Zod Request Validation Middleware
 */
export const validate = (schema) => (req, res, next) => {
  try {
    const validatedData = schema.parse(req.body);
    req.body = validatedData;
    next();
  } catch (err) {
    if (err.errors) {
      const formattedErrors = err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return res.status(400).json({
        success: false,
        message: 'Request validation failed',
        errors: formattedErrors,
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Invalid request payload',
      details: err.message,
    });
  }
};
