const { send, method } = require("../lib/http");
const { quote } = require("../lib/pricing");
module.exports = async (req,res) => {
 if(!method(req,res,["POST"])) return;
 try { return send(res,200,quote(req.body||{})); }
 catch(e){ return send(res,400,{error:e.message}); }
};