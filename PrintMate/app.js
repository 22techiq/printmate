const $=id=>document.getElementById(id);
let token=localStorage.getItem("pm_token")||"", authMode="login", uploaded=null, currentQuote=null;
const money=n=>"KES "+Number(n||0).toLocaleString("en-KE",{minimumFractionDigits:2,maximumFractionDigits:2});
$("year").textContent=new Date().getFullYear();
function headers(){return {"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})};}
async function api(url,opts={}){const r=await fetch(url,{...opts,headers:{...headers(),...(opts.headers||{})}});let d={};try{d=await r.json();}catch{}if(!r.ok)throw Error(d.error||"Request failed ("+r.status+")");return d;}
function setMsg(id,msg,bad=false){$(id).textContent=msg;$(id).className="message "+(bad?"error":"");}
function signedIn(){ $("accountBtn").textContent=token?"My account":"Sign in";$("logoutBtn").classList.toggle("hidden",!token);}
$("accountBtn").onclick=()=>document.querySelector("#account").scrollIntoView({behavior:"smooth"});
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{authMode=b.dataset.tab;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));$("nameField").classList.toggle("hidden",authMode!=="register");$("phoneField").classList.toggle("hidden",authMode!=="register");$("authSubmit").textContent=authMode==="login"?"Sign in":"Create account";$("password").autocomplete=authMode==="login"?"current-password":"new-password";setMsg("authMsg","");});
$("authForm").onsubmit=async e=>{e.preventDefault();try{const payload={email:$("email").value,password:$("password").value};if(authMode==="register")Object.assign(payload,{name:$("name").value,phone:$("phone").value});const d=await api("/api/auth/"+authMode,{method:"POST",body:JSON.stringify(payload)});token=d.token;localStorage.setItem("pm_token",token);signedIn();setMsg("authMsg","Welcome to PrintMate.");await loadOrders();}catch(e){setMsg("authMsg",e.message,true);}};
$("logoutBtn").onclick=()=>{token="";localStorage.removeItem("pm_token");signedIn();$("orders").textContent="Sign in to see your orders.";};
function config(){return {printType:$("printType").value,paperSize:$("paperSize").value,sides:$("sides").value,finishing:$("finishing").value,pages:Number($("pages").value),copies:Number($("copies").value),fulfilment:$("fulfilment").value};}
async function price(){try{const q=await api("/api/pricing",{method:"POST",body:JSON.stringify(config())});currentQuote=q;$("total").textContent=money(q.total);}catch(e){$("total").textContent="Check options";}}
["printType","paperSize","sides","finishing","pages","copies","fulfilment"].forEach(id=>$(id).addEventListener("change",price));
$("fulfilment").onchange=()=>{$("addressWrap").classList.toggle("hidden",$("fulfilment").value!=="delivery");price();};
$("file").onchange=()=>{uploaded=null;};
async function uploadFile(file){
 const sig=await api("/api/upload/signature");
 if(file.size>sig.maxBytes)throw Error("File exceeds the upload limit.");
 const fd=new FormData();fd.append("file",file);fd.append("api_key",sig.apiKey);fd.append("timestamp",sig.timestamp);fd.append("folder",sig.folder);fd.append("signature",sig.signature);
 const r=await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/raw/upload`,{method:"POST",body:fd});const d=await r.json();if(!r.ok||!d.secure_url)throw Error(d.error?.message||"Document upload failed.");return d;
}
$("orderForm").onsubmit=async e=>{e.preventDefault();try{
 if(!token)throw Error("Please sign in or create an account before placing an order.");
 const file=$("file").files[0];if(!file)throw Error("Choose a document to print.");
 setMsg("orderMsg","Uploading document securely…");
 const cloud=await uploadFile(file);
 setMsg("orderMsg","Creating your order…");
 const b=config();Object.assign(b,{fileUrl:cloud.secure_url,fileName:file.name,deliveryAddress:$("address").value});
 const d=await api("/api/orders/create",{method:"POST",body:JSON.stringify(b)});
 setMsg("orderMsg","Order "+d.order.order_number+" created. Starting payment…");
 const checkout=await api("/api/payments/checkout",{method:"POST",body:JSON.stringify({orderId:d.order.id})});
 window.location.href=checkout.checkoutUrl;
 }catch(e){setMsg("orderMsg",e.message,true);}};
async function loadOrders(){if(!token)return;try{const d=await api("/api/orders/mine");if(!d.orders.length){$("orders").textContent="You have not placed any orders yet.";return;}$("orders").innerHTML=d.orders.map(o=>`<article class="order-row"><div><b>${escapeHtml(o.order_number)}</b><small>${escapeHtml(o.file_name)} · ${new Date(o.created_at).toLocaleDateString()}</small></div><div><b>${money(o.total)}</b><small>${escapeHtml(o.status.replaceAll("_"," "))} · ${escapeHtml(o.payment_status)}</small></div></article>`).join("");}catch(e){$("orders").textContent=e.message;}}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("refreshOrders").onclick=loadOrders;signedIn();price();if(token)loadOrders();
