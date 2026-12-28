function send(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").json(data);
}
function method(req, res, allowed) {
  if (!allowed.includes(req.method)) { send(res, 405, { error: "Method not allowed" }); return false; }
  return true;
}
function body(req) {
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  return req.body || {};
}
module.exports = { send, method, body };