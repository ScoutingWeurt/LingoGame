import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, RouterLink, RouterOutlet } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";

@Component({
	imports: [RouterLink, MatButtonModule],
	template:
		'<h1>Scherm kiezen</h1><nav class="flex flex-wrap gap-4"><a matButton="filled" routerLink="/beamer">Beamerscherm</a><a matButton="outlined" routerLink="/presentatie">Spelbediening</a></nav>',
})
class Selection {}
@Component({
	template: "<h1>Beamerscherm</h1><p>Wachten op de start van het spel.</p>",
})
class Projector {}
@Component({
	template:
		"<h1>Spelbediening</h1><p>De bediening is nog niet beschikbaar.</p>",
})
class Controller {}
@Component({
	selector: "lingo-root",
	imports: [RouterOutlet],
	template:
		"<header>Scouting Weurt · Kerstballen Lingo</header><main><router-outlet /></main>",
})
class App {}
bootstrapApplication(App, {
	providers: [
		provideRouter([
			{ path: "", component: Selection },
			{ path: "beamer", component: Projector },
			{ path: "presentatie", component: Controller },
		]),
	],
}).catch(console.error);
