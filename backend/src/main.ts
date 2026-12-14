import { Store } from "./store.js";
import { RuleError } from "./engine.js";
import { ZodError } from "zod";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Server, Socket } from "socket.io";
import "reflect-metadata";
import {
	ConsoleLogger,
	Body,
	Headers,
	Post,
	ForbiddenException,
	ConflictException,
	BadRequestException,
	Controller,
	Get,
	Module,
	ServiceUnavailableException,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { access, mkdir, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { environment, game } from "./settings.js";

const settings = environment.parse(process.env);
async function checkResources() {
	game.parse(JSON.parse(await readFile(settings.GAME_CONFIG, "utf8")));
	await access(settings.DATA_DIR, constants.W_OK | constants.X_OK);
}
@Controller("health")
class Health {
	@Get("live") live() {
		return { status: "ok" };
	}
	@Get("ready") async ready() {
		try {
			await checkResources();
		} catch {
			throw new ServiceUnavailableException();
		}
		return { status: "ready" };
	}
}
let store: Store;
function authorize(header: string | undefined) {
	const token = process.env.CONTROLLER_TOKEN;
	if (
		!token ||
		token.length < 32 ||
		!header ||
		!timingSafeEqual(hash(header), hash("Bearer " + token))
	)
		throw new ForbiddenException();
}
function hash(value: string) {
	return createHash("sha256").update(value).digest();
}
@Controller("game")
class GameApi {
	@Get() snapshot() {
		return store.publicView();
	}
	@Get("controller") controller(@Headers("authorization") header: string) {
		authorize(header);
		return store.privateView();
	}
	@Post("commands") async execute(
		@Headers("authorization") header: string,
		@Body() input: unknown,
	) {
		authorize(header);
		try {
			return await store.execute(input);
		} catch (e) {
			if (e instanceof RuleError) throw new ConflictException(e.message);
			if (e instanceof ZodError)
				throw new BadRequestException("Invalid command");
			throw e;
		}
	}
}
@WebSocketGateway()
class Connectivity {
	@WebSocketServer() server!: Server;
	afterInit() {
		store.onUpdate = () => this.server.emit("game:update", store.publicView());
	}
	handleConnection(socket: Socket) {
		socket.emit("game:update", store.publicView());
	}
}
@Module({ controllers: [Health, GameApi], providers: [Connectivity] })
class App {}
async function start() {
	await mkdir(settings.DATA_DIR, { recursive: true });
	await checkResources();
	store = await Store.open(
		game.parse(JSON.parse(await readFile(settings.GAME_CONFIG, "utf8"))),
		settings.DATA_DIR,
	);
	const app = await NestFactory.create(App, {
		logger: new ConsoleLogger({ json: true }),
	});
	app.setGlobalPrefix("api");
	app.enableShutdownHooks();
	const timer = setInterval(() => {
		void store.tick().catch((e) => console.error(e));
	}, 200);
	timer.unref();
	await app.listen(settings.PORT, "0.0.0.0");
}
void start();
