function ok(res, status, data) {
  return res.status(status).json({ success: true, ...data });
}

function fail(res, status, message, errors) {
  const payload = { success: false, message };
  if (errors) payload.errors = errors;
  return res.status(status).json(payload);
}

module.exports = { ok, fail };
