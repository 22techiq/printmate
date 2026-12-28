const jwt = require("jsonwebtoken");
const { sql } = require("./db");

function sign(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: "12h", issuer: "printmate" });
}
async function requireUser(req, roles = []) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("UNAUTHORIZED");
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: "printmate" }); } catch { throw new Error("UNAUTHORIZED"); }
  const rows = await sql`SELECT id, name, email, phone, role, is_active FROM users WHERE id=${payload.sub} LIMIT 1`;
  const user = rows[0];
  if (!user || !user.is_active || (roles.length && !roles.includes(user.role))) throw new Error("FORBIDDEN");
  return user;
}
module.exports = { sign, requireUser };