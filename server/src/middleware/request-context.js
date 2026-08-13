export function requestContext(request, _response, next) {
  request.context = {
    ipAddress: request.ip,
    userAgent: request.get('user-agent')?.slice(0, 500),
  };
  next();
}
