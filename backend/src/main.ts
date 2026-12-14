import "reflect-metadata";
import {
	ConsoleLogger,
	Controller,
	Get,
	Module,
	ServiceUnavailableException,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { WebSocketGateway } from "@nestjs/websockets";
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
@WebSocketGateway()
class Connectivity {}
@Module({ controllers: [Health], providers: [Connectivity] })
class App {}
async function start() {
	await mkdir(settings.DATA_DIR, { recursive: true });
	await checkResources();
	const app = await NestFactory.create(App, {
		logger: new ConsoleLogger({ json: true }),
	});
	app.setGlobalPrefix("api");
	app.enableShutdownHooks();
	await app.listen(settings.PORT, "0.0.0.0");
}
void start();
