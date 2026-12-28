const bcrypt = require("bcryptjs");
const { sql } = require("../../lib/db");
const { send, method, body } = require("../../lib/http");
const { sign } = require("../../lib/auth");
module.exports = async (req, res) => {
  if (!method(req,res,["POST"])) return;
  try {
    const b = body(req), name = String(b.name||"").trim(), email = String(b.email||"").trim().toLowerCase();
    const phone = String(b.phone||"").trim(), password = String(b.password||"");
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190 ||
        !/^(\+?254|0)7\d{8}$/.test(phone) || password.length < 10 || password.length > 72) {
      return send(res,400,{error:"Enter valid details. Password must be at least 10 characters."});
    }
    const hash = await bcrypt.hash(password,12);
    const rows = await sql`INSERT INTO users(name,email,phone,password_hash) VALUES(${name},${email},${phone},${hash}) ON CONFLICT(email) DO NOTHING RETURNING id,name,email,phone,role`;
    if (!rows.length) return send(res,409,{error:"An account with this email already exists."});
    return send(res,201,{token:sign(rows[0]),user:rows[0]});
  } catch(e) { console.error("register",e); return send(res,500,{error:"Registration failed. Please try again."}); }
};