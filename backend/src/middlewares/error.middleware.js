function errorMiddleware(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const requestedStatus = Number.isInteger(error.status)
    ? error.status
    : Number.isInteger(error.statusCode)
      ? error.statusCode
      : 500;
  const status =
    requestedStatus >= 400 && requestedStatus <= 599 ? requestedStatus : 500;
  const isClientError = status >= 400 && status < 500;

  if (!isClientError) {
    req.log.error({ err: error }, 'Unhandled request error');
  }

  return res.status(status).json({
    error: {
      code: isClientError ? 'request_error' : 'internal_error',
      message: isClientError ? error.message : 'Internal server error',
      requestId: req.id,
    },
  });
}

module.exports = errorMiddleware;