const { sql } = require("../../lib/db");
const { requireUser } = require("../../lib/auth");
const { send, method } = require("../../lib/http");
module.exports = async(req,res)=>{
 if(!method(req,res,["GET"])) return;
 try { const u=await requireUser(req); const rows=await sql`SELECT id,order_number,file_name,print_type,paper_size,sides,copies,pages,finishing,fulfilment,delivery_address,total,status,payment_status,created_at,updated_at FROM orders WHERE user_id=${u.id} ORDER BY created_at DESC LIMIT 100`; return send(res,200,{orders:rows}); }
 catch(e){return send(res,401,{error:"Please sign in again."});}
};