const crypto=require("crypto"); const {send,method}=require("../../lib/http"); const {requireUser}=require("../../lib/auth");
module.exports=async(req,res)=>{
 if(!method(req,res,["GET"]))return;
 try{
  await requireUser(req);
  const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
  if(!cloud||!key||!secret)return send(res,503,{error:"Document storage is not configured."});
  const timestamp=Math.floor(Date.now()/1000),folder=process.env.CLOUDINARY_FOLDER||"printmate";
  const params=`folder=${folder}&timestamp=${timestamp}`;
  const signature=crypto.createHash("sha1").update(params+secret).digest("hex");
  return send(res,200,{cloudName:cloud,apiKey:key,timestamp,folder,signature,resourceType:"raw",maxBytes:(Number(process.env.MAX_UPLOAD_MB)||15)*1024*1024});
 }catch(e){return send(res,401,{error:"Please sign in to upload documents."});}
};