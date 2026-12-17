const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const config = require("./utils/config");
const { pool } = require("./utils/connection");
const app = express();
const production = process.env.NODE_ENV === "production";
const user = process.env.ADMIN_USER || "admin";
const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 16) throw Error("Set ADMIN_PASSWORD (16+ characters) in .env.local or hosting secrets.");
if (production && !process.env.DATABASE_URL) throw Error("Set DATABASE_URL on the host.");
const hash = value => crypto.createHash("sha256").update(value).digest();
const sessions = new Map();
const life = 8 * 3600000;
const cookie = { httpOnly:true, sameSite:"strict", secure:production, path:"/" };
const key = req => hash((req.headers.cookie || "").match(/(?:^|;\s*)sd=([a-f0-9]{64})(?:;|$)/)?.[1] || "").toString("hex");
if (process.env.RENDER) app.set("trust proxy", 1);
app.use(helmet({contentSecurityPolicy:{directives:{
  "upgrade-insecure-requests":production ? [] : null,
  "form-action":["'self'"]
}}}));
app.use((req,res,next) => {
  res.set("Cache-Control","no-store");
  if (production && req.path !== "/health" && !req.secure) return res.sendStatus(403);
  if (!["GET","HEAD"].includes(req.method) && req.get("X-SupplyDesk") !== "1") return res.sendStatus(403);
  next();
});
app.use(express.json({limit:"32kb"}));
app.get("/health", async (req,res) => {await pool.query("SELECT 1");res.send("OK");});
for (const file of ["login.html","login.js","styles.css"])
  app.get("/"+file,(req,res)=>res.sendFile(path.join(__dirname,"public",file)));
app.post("/api/login", rateLimit({windowMs:900000,limit:10,skipSuccessfulRequests:true,
  message:{message:"Too many attempts. Try again in 15 minutes."}}), (req,res)=>{
  const body = req.body || {};
  if (typeof body.password !== "string" || !crypto.timingSafeEqual(hash(body.password),hash(password)) || body.username !== user)
    return res.status(401).json({message:"Check your username and password."});
  for (const [id,end] of sessions) if(end <= Date.now()) sessions.delete(id);
  sessions.delete(key(req));
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(hash(token).toString("hex"), Date.now()+life);
  res.cookie("sd",token,{...cookie,maxAge:life}).json({success:true});
});
app.post("/api/logout",(req,res)=>{
  sessions.delete(key(req));
  res.clearCookie("sd",cookie).sendStatus(204);
});
app.use((req,res,next)=>{
  if (sessions.get(key(req)) > Date.now()) return next();
  if(req.path.startsWith("/api/")) return res.status(401).json({message:"Please sign in."});
  res.redirect("/login.html");
});
app.get("/api/overview",async (req,res)=>{
  const {rows:[stats]} = await pool.query(`
    SELECT count(*) AS total,
      count(*) FILTER (WHERE status='Active') AS active,
      count(*) FILTER (WHERE status='Inactive') AS inactive,
      count(*) FILTER (WHERE trim(email)<>'') AS contacts,
      count(*) FILTER (WHERE created_at >= now()-interval '7 days') AS added
    FROM public.suppliers`);
  res.json({stats,user});
});
app.use("/api/suppliers",require("./routes/supplierRoutes"));
app.use(express.static(path.join(__dirname,"public")));
app.use((err,req,res,next)=>res.status(err.status || 500).json({message:"Request failed"}));
async function start(){
  await pool.query(fs.readFileSync(path.join(__dirname,"supplier_db.sql"),"utf8"));
  app.listen(config.port,production?"0.0.0.0":"127.0.0.1",()=>console.log("SupplyDesk ready on port",config.port));
}
start().catch(err=>{console.error("Database startup failed",err.code);process.exit(1)});
