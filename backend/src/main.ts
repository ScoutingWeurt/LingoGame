import "reflect-metadata";
import { randomBytes } from "node:crypto";
import { access, mkdir, readFile } from "node:fs/promises";
import { Body, ConflictException, Controller, ForbiddenException, Get, HttpStatus, Module, Post, Put, Req, Res, ServiceUnavailableException, UnauthorizedException, HttpException } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { ZodError } from "zod";
import { Store } from "./store.js";
import { RuleError } from "./engine.js";
import { environment, game } from "./settings.js";
import { ConfigurationRepository, normalizeEditable, validateEditable } from "./configuration.js";

const settings = environment.parse(process.env);
async function checkResources() { game.parse(JSON.parse(await readFile(settings.GAME_CONFIG, "utf8"))); await access(settings.DATA_DIR); }
@Controller("health") class Health { @Get("live") live() { return { status: "ok" }; } @Get("ready") async ready() { try { await checkResources(); } catch { throw new ServiceUnavailableException(); } return { status: "ready" }; } }
let store: Store;
let configurations: ConfigurationRepository;
type Session = { csrf: string; expires: number };
const sessions = new Map<string, Session>();
const attempts = new Map<string, { count: number; reset: number }>();
type RequestLike = { ip?: string; method: string; headers: Record<string,string| string[] | undefined> };
type ResponseLike = { cookie: (...args: unknown[]) => void; clearCookie: (...args: unknown[]) => void };
function value(req: RequestLike, name: string) { return typeof req.headers.cookie === "string" ? req.headers.cookie.split("; ").find((v: string) => v.startsWith(`${name}=`))?.slice(name.length + 1) : undefined; }
function protectedRequest(req: RequestLike) {
 if (!settings.PRESENTER_PIN || !settings.SESSION_SECRET) throw new ForbiddenException();
 const id = value(req, "lingo_session"), current = id && sessions.get(id);
 if (!id || !current || current.expires < Date.now()) { if (id) sessions.delete(id); throw new UnauthorizedException(); }
 if (req.method !== "GET" && req.headers["x-csrf-token"] !== current.csrf) throw new ForbiddenException(); return {id,current};
}
@Controller("game") class GameApi {
 @Get() snapshot() { return store.publicView(); }
 @Get("controller") controller(@Req() req: RequestLike) { protectedRequest(req); return store.privateView(); }
	@Post("commands") async execute(@Req() req: RequestLike,@Body() input: unknown) { protectedRequest(req); try { return await store.execute(input); } catch(e) { if(e instanceof RuleError) throw new ConflictException(e.message); if(e instanceof ZodError) throw new ConflictException("Invalid command"); if(e instanceof Error) throw new ConflictException(e.message); throw e; } }
}
@Controller("config") class ConfigApi {
 @Get() get(@Req() req: RequestLike) { protectedRequest(req); if (store.state.phase !== "LOBBY") throw new ForbiddenException("De configuratie is vergrendeld zodra het spel is gestart"); return configurations.snapshot(); }
 @Post("validate") validate(@Req() req: RequestLike, @Body() input: unknown) { protectedRequest(req); try { const parsed = normalizeEditable(input); return { config: parsed, validation: validateEditable(parsed) }; } catch { throw new ConflictException("Ongeldige configuratie"); } }
 @Put() async update(@Req() req: RequestLike, @Body() body: { revision?: number; config?: unknown }) { protectedRequest(req); if (typeof body.revision !== "number" || body.config === undefined) throw new ConflictException("Configuratie en revisie zijn verplicht"); const revision = body.revision; try { return await store.updateConfiguration(() => configurations.update(revision, body.config)); } catch (error) { if (error instanceof RuleError) throw new ForbiddenException(error.message); throw new ConflictException(error instanceof Error ? error.message : "Ongeldige configuratie"); } }
}
@Controller("auth") class AuthApi {
 @Post("login") login(@Req() req: RequestLike,@Body() body:{pin?:string},@Res({passthrough:true}) res:ResponseLike) {
  const ip=req.ip||"unknown",now=Date.now(),limit=attempts.get(ip); if(limit&&limit.reset>now&&limit.count>=5) throw new HttpException("Too many attempts",HttpStatus.TOO_MANY_REQUESTS);
  if(!settings.PRESENTER_PIN||!settings.SESSION_SECRET||body.pin!==settings.PRESENTER_PIN){attempts.set(ip,limit&&limit.reset>now?{count:limit.count+1,reset:limit.reset}:{count:1,reset:now+settings.AUTH_RATE_LIMIT_WINDOW_MS});throw new UnauthorizedException();}
  attempts.delete(ip);const id=randomBytes(32).toString("base64url"),csrf=randomBytes(24).toString("base64url");sessions.set(id,{csrf,expires:now+settings.SESSION_TTL_MS});
  res.cookie("lingo_session",id,{httpOnly:true,secure:settings.COOKIE_SECURE,sameSite:"strict",maxAge:settings.SESSION_TTL_MS,path:"/"});res.cookie("lingo_csrf",csrf,{httpOnly:false,secure:settings.COOKIE_SECURE,sameSite:"strict",maxAge:settings.SESSION_TTL_MS,path:"/"});return {authenticated:true,expires:now+settings.SESSION_TTL_MS,csrf};
 }
 @Get("session") status(@Req() req:RequestLike){const {current}=protectedRequest(req);return {authenticated:true,expires:current.expires,csrf:current.csrf};}
 @Post("logout") logout(@Req() req:RequestLike,@Res({passthrough:true}) res:ResponseLike){const {id}=protectedRequest(req);sessions.delete(id);res.clearCookie("lingo_session",{path:"/"});res.clearCookie("lingo_csrf",{path:"/"});return {authenticated:false};}
}
@WebSocketGateway() class Connectivity { @WebSocketServer() server!:Server; afterInit(){store.onUpdate=()=>this.server.emit("game:update",store.publicView());} handleConnection(socket:Socket){socket.emit("game:update",store.publicView());} }
@Module({controllers:[Health,GameApi,ConfigApi,AuthApi],providers:[Connectivity]}) class App {}
async function start(){await mkdir(settings.DATA_DIR,{recursive:true});await checkResources();const bootstrap=game.parse(JSON.parse(await readFile(settings.GAME_CONFIG,"utf8")));configurations=new ConfigurationRepository(settings.DATA_DIR,bootstrap);await configurations.load();store=await Store.open(bootstrap,settings.DATA_DIR,Date.now,()=>configurations.selectEngineConfig());const app=await NestFactory.create(App);app.setGlobalPrefix("api");app.enableShutdownHooks();const timer=setInterval(()=>{void store.tick();},200);timer.unref();await app.listen(settings.PORT,"0.0.0.0");}
void start();
