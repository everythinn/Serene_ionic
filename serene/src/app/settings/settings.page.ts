import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonListHeader, IonItem, IonLabel, IonIcon,
  IonToggle, IonSelect, IonSelectOption,
  IonButton, IonButtons, IonBackButton,
  AlertController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  moonOutline, sunnyOutline, timeOutline,
  musicalNotesOutline, trashOutline, informationCircleOutline,
  arrowBackOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SettingsService } from '../services/settings.service';
import { SessionService } from '../services/session.service';
import { Settings, AmbientSound } from '../models/session.model';

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  styleUrls: ['settings.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonList, IonListHeader, IonItem, IonLabel, IonIcon,
    IonToggle, IonSelect, IonSelectOption,
    IonButton, IonButtons, IonBackButton,
  ],
})
export class SettingsPage implements OnInit, OnDestroy {
  settings: Settings = {
    defaultDuration: 10,
    defaultSound: 'silence',
    intervalMinutes: 0,
    theme: 'dark',
  };

  private sub?: Subscription;

  constructor(
    private readonly settingsService: SettingsService,
    private readonly sessionService: SessionService,
    private readonly alertController: AlertController,
    private readonly router: Router,
  ) {
    addIcons({
      'moon-outline': moonOutline,
      'sunny-outline': sunnyOutline,
      'time-outline': timeOutline,
      'musical-notes-outline': musicalNotesOutline,
      'trash-outline': trashOutline,
      'information-circle-outline': informationCircleOutline,
      'arrow-back-outline': arrowBackOutline,
    });
  }

  ngOnInit(): void {
    this.sub = this.settingsService.settings.subscribe((s) => {
      this.settings = s;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  toggleTheme(event: CustomEvent): void {
    const isDark = event.detail.checked;
    this.settingsService.update({ theme: isDark ? 'dark' : 'light' });
  }

  changeDuration(value: number | null): void {
    if (value != null) {
      this.settingsService.update({ defaultDuration: value });
    }
  }

  changeSound(value: AmbientSound | null): void {
    if (value != null) {
      this.settingsService.update({ defaultSound: value });
    }
  }

  async confirmClear(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Supprimer les données',
      message: 'Toutes les sessions seront définitivement supprimées. Cette action est irréversible.',
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        {
          text: 'Supprimer',
          role: 'destructive',
          handler: () => this.sessionService.clearAll(),
        },
      ],
    });
    await alert.present();
  }

  goToAbout(): void {
    this.router.navigate(['/about']);
  }
}
