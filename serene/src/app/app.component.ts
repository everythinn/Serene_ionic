import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { SessionService } from './services/session.service';
import { SettingsService } from './services/settings.service';

@Component({
  selector: 'app-root',
  template: '<ion-app><ion-router-outlet /></ion-app>',
  imports: [IonApp, IonRouterOutlet],
  standalone: true,
})
export class AppComponent implements OnInit {
  constructor(
    private readonly sessionService: SessionService,
    private readonly settingsService: SettingsService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.settingsService.load();
    await this.sessionService.load();
  }
}
