const { requireUser } = require("../lib/auth");
const { send, method } = require("../lib/http");
module.exports = async (req,res) => {
 if(!method(req,res,["GET"])) return;
 try { const u=await requireUser(req); return send(res,200,{user:u}); }
 catch(e){ return send(res,e.message==="UNAUTHORIZED"?401:403,{error:"Please sign in again."}); }
};