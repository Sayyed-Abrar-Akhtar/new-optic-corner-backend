export function isAllowedOrigin(origin: string | null, env: NodeJS.ProcessEnv = process.env): boolean {
 if (!origin) return false;
 const allowed = [env.ALLOWED_ORIGINS, env.ALLOWED_ORIGIN].filter(Boolean).flatMap(v => (v as string).split(",")).map(v => v.trim());
 if (env.NODE_ENV !== "production") allowed.push("http://localhost:3000","http://localhost:3001");
 return allowed.includes(origin);
}
const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max: number): v is string => typeof v === "string" && !!v.trim() && v.trim().length <= max;
export function validateOrderPayload(v: unknown): {ok:true;data:Record<string,unknown>}|{ok:false;error:string} {
 if (!record(v)) return {ok:false,error:"Invalid order payload."};
 const name=typeof v.customerName==="string"?v.customerName.trim():"", phone=typeof v.customerPhone==="string"?v.customerPhone.trim():"", address=typeof v.deliveryAddress==="string"?v.deliveryAddress.trim():"";
 if (!str(name,120)) return {ok:false,error:"Customer name is required (120 characters max)."};
 if (!/^[+0-9().\s-]{7,25}$/.test(phone)) return {ok:false,error:"Valid customer phone is required."};
 if (!str(address,500)) return {ok:false,error:"Delivery address is required (500 characters max)."};
 if (!["upload","manual","none"].includes(String(v.prescriptionMethod))) return {ok:false,error:"Invalid prescription method."};
 let prescriptionFileUrl: string|undefined;
 if (v.prescriptionMethod==="upload") { if (!str(v.prescriptionFileUrl,2048)) return {ok:false,error:"HTTPS prescription URL required."}; try {const u=new URL(v.prescriptionFileUrl.trim());if(u.protocol!=="https:")throw 0;prescriptionFileUrl=u.toString();}catch{return {ok:false,error:"Prescription URL must use HTTPS."};}}
 if (!Array.isArray(v.cartItems)||v.cartItems.length<1||v.cartItems.length>50) return {ok:false,error:"Order must contain 1–50 items."};
 const cartItems:Record<string,unknown>[]=[];
 for(const i of v.cartItems){if(!record(i)||!str(i.id,128)||!str(i.name,160)||typeof i.price!=="number"||!Number.isFinite(i.price)||i.price<0||i.price>1e7||!Number.isInteger(i.quantity)||Number(i.quantity)<1||Number(i.quantity)>1000)return {ok:false,error:"Invalid cart item."};cartItems.push({id:i.id.trim(),name:i.name.trim(),price:i.price,quantity:i.quantity,...(typeof i.category==="string"?{category:i.category.slice(0,80)}:{}),...(typeof i.image==="string"?{image:i.image.slice(0,2048)}:{})});}
 let manualValues:Record<string,string>|undefined;
 if(v.manualValues!==undefined){if(!record(v.manualValues))return {ok:false,error:"Invalid manual prescription."};manualValues={};for(const k of ["odSph","odCyl","odAxis","odAdd","osSph","osCyl","osAxis","osAdd","pd"]){const x=v.manualValues[k];if(x!==undefined){if(typeof x!=="string"||x.length>32)return {ok:false,error:"Invalid manual prescription value."};manualValues[k]=x.trim();}}}
 if(v.additionalNotes!==undefined&&(typeof v.additionalNotes!=="string"||v.additionalNotes.length>1000))return {ok:false,error:"Notes must be 1,000 characters or fewer."};
 return {ok:true,data:{customerName:name,customerPhone:phone,deliveryAddress:address,prescriptionMethod:v.prescriptionMethod,...(prescriptionFileUrl?{prescriptionFileUrl}:{}),...(manualValues?{manualValues}:{}),cartItems,...(typeof v.additionalNotes==="string"&&v.additionalNotes.trim()?{additionalNotes:v.additionalNotes.trim()}: {})}};
}
export function validateProductPayload(v: unknown): {ok:true;data:Record<string,unknown>}|{ok:false;error:string} {
 if(!record(v)||!str(v.name,160)||!["sunglasses","powerglasses","contactlens","bluecut"].includes(String(v.category))||typeof v.price!=="number"||!Number.isFinite(v.price)||v.price<=0||v.price>1e7||!str(v.desc,2000))return {ok:false,error:"Invalid product fields."};
 const optional=(k:string,n:number)=>typeof v[k]==="string"&&(v[k] as string).length<=n?(v[k] as string).trim():undefined;
 return {ok:true,data:{name:v.name.trim(),category:v.category,price:v.price,desc:v.desc.trim(),image:optional("image",2048)||"👓",...(optional("tag",40)?{tag:optional("tag",40)}:{}),...(optional("shape",80)?{shape:optional("shape",80)}:{}),...(optional("duration",80)?{duration:optional("duration",80)}:{}),...(optional("lensType",120)?{lensType:optional("lensType",120)}:{})}};
}