export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested gateway route does not exist.", requestId: req.id } });
}
export function errorHandler(err, req, res, next) {
  req.log?.error({ err }, "Unhandled gateway error");
  if (res.headersSent) return next(err);
  res.status(err.statusCode || 500).json({ error: {
    code: err.code || "INTERNAL_SERVER_ERROR",
    message: err.statusCode && err.statusCode < 500 ? err.message : "An unexpected gateway error occurred.",
    requestId: req.id
  } });
}
