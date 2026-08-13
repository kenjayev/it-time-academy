export function notFound(request, response) {
  response.status(404).json({
    success: false,
    message: `API manzili topilmadi: ${request.method} ${request.originalUrl}`,
  });
}
