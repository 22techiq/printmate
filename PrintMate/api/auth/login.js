const bcrypt = require("bcryptjs");
const { sql } = require("../../lib/db");
const { send, method, body } = require("../../lib/http");
const { sign } = require("../../lib/auth");
module.exports = async (req,res) => {
  if(!method(req,res,["POST"])) return;
  try {
    const b=body(req), email=String(b.email||"").trim().toLowerCase(), password=String(b.password||"");
    const rows=await sql`SELECT id,name,email,phone,role,password_hash,is_active FROM users WHERE email=${email} LIMIT 1`;
    const u=rows[0];
    if(!u || !u.is_active || !(await bcrypt.compare(password,u.password_hash))) return send(res,401,{error:"Invalid email or password."});
    delete u.password_hash; delete u.is_active;
    return send(res,200,{token:sign(u),user:u});
  } catch(e){ console.error("login",e); return send(res,500,{error:"Sign-in failed."}); }
};