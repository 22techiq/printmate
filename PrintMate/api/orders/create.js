const { sql } = require("../../lib/db");
const { requireUser } = require("../../lib/auth");
const { send, method, body } = require("../../lib/http");
const { quote } = require("../../lib/pricing");
module.exports = async (req,res) => {
 if(!method(req,res,["POST"])) return;
 try {
  const user=await requireUser(req), b=body(req);
  const fileUrl=String(b.fileUrl||""), fileName=String(b.fileName||"").slice(0,200);
  if(!/^https:\/\/res\.cloudinary\.com\/[^/]+\/(raw|image)\/upload\//.test(fileUrl) || !fileName) return send(res,400,{error:"Upload a valid document first."});
  if(!["bw","colour"].includes(b.printType)||!["A4","A3","A5"].includes(b.paperSize)||!["single","double"].includes(b.sides)||!["collection","delivery"].includes(b.fulfilment)) return send(res,400,{error:"Invalid print configuration."});
  if(b.fulfilment==="delivery" && String(b.deliveryAddress||"").trim().length<8) return send(res,400,{error:"Enter a complete delivery address."});
  const q=quote(b), number="PM-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
  const rows=await sql`INSERT INTO orders(order_number,user_id,file_url,file_name,print_type,paper_size,sides,copies,pages,finishing,fulfilment,delivery_address,delivery_fee,subtotal,total)
  VALUES(${number},${user.id},${fileUrl},${fileName},${b.printType},${b.paperSize},${b.sides},${Number(b.copies)},${Number(b.pages)},${b.finishing||"none"},${b.fulfilment},${b.fulfilment==="delivery"?String(b.deliveryAddress).trim():null},${q.delivery},${q.subtotal},${q.total})
  RETURNING id,order_number,total,status,created_at`;
  await sql`INSERT INTO order_events(order_id,actor_id,event,note) VALUES(${rows[0].id},${user.id},'order_created','Customer submitted an order')`;
  return send(res,201,{order:rows[0],quote:q});
 } catch(e){ if(e.message==="UNAUTHORIZED"||e.message==="FORBIDDEN") return send(res,401,{error:"Please sign in to place an order."}); console.error("order create",e); return send(res,400,{error:e.message||"Could not create order."}); }
};