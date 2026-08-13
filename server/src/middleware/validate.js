import { AppError } from '../lib/app-error.js';

export const validate = (schema) => (request, _response, next) => {
  const result = schema.safeParse({
    body: request.body,
    query: request.query,
    params: request.params,
  });
  if (!result.success) {
    return next(
      new AppError(
        'Kiritilgan ma’lumotlarni tekshiring.',
        422,
        result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      ),
    );
  }
  request.validated = result.data;
  return next();
};
