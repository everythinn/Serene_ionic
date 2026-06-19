import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonListHeader, IonItem, IonLabel, IonIcon,
  IonToggle, IonSelect, IonSelectOption,
  IonButton, IonButtons,
  IonSegment, IonSegmentButton, IonInput, IonSpinner,
  AlertController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  moonOutline, sunnyOutline, timeOutline,
  musicalNotesOutline, trashOutline, informationCircleOutline,
  personOutline, logInOutline, logOutOutline, lockClosedOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SettingsService } from '../services/settings.service';
import { SessionService } from '../services/session.service';
import { AuthService } from '../services/auth.service';
import { Settings, AmbientSound } from '../models/session.model';

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  styleUrls: ['settings.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonList, IonListHeader, IonItem, IonLabel, IonIcon,
    IonToggle, IonSelect, IonSelectOption,
    IonButton, IonButtons,
    IonSegment, IonSegmentButton, IonInput, IonSpinner,
  ],
})
export class SettingsPage implements OnInit, OnDestroy {
  settings: Settings = {
    defaultDuration: 10,
    defaultSound: 'silence',
    intervalMinutes: 0,
    theme: 'dark',
    startDelay: 0,
  };

  isLoggedIn = false;
  username = '';
  authMode: 'login' | 'register' = 'login';
  authUsername = '';
  authPassword = '';
  authLoading = false;
  authError = '';
  authSuccess = '';

  private sub?: Subscription;
  private authSub?: Subscription;

  constructor(
    private readonly settingsService: SettingsService,
    private readonly sessionService: SessionService,
    private readonly authService: AuthService,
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
      'person-outline': personOutline,
      'log-in-outline': logInOutline,
      'log-out-outline': logOutOutline,
      'lock-closed-outline': lockClosedOutline,
    });
  }

  ngOnInit(): void {
    this.sub = this.settingsService.settings.subscribe((s) => {
      this.settings = s;
    });

    this.authSub = this.authService.currentUser.subscribe((user) => {
      this.isLoggedIn = user !== null;
      this.username = user?.username ?? '';
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.authSub?.unsubscribe();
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

  async handleAuthSubmit(): Promise<void> {
    this.authError = '';
    this.authSuccess = '';
    
    if (!this.authUsername || !this.authPassword) {
      this.authError = 'Veuillez remplir tous les champs';
      return;
    }

    this.authLoading = true;
    if (this.authMode === 'login') {
      try {
        await this.authService.login(this.authUsername, this.authPassword);
        this.authUsername = '';
        this.authPassword = '';
      } catch (err: any) {
        console.error(err);
        this.authError = err.error?.error ?? 'Erreur de connexion. Vérifiez que le serveur Symfony est démarré.';
      } finally {
        this.authLoading = false;
      }
    } else {
      this.authService.register(this.authUsername, this.authPassword).subscribe({
        next: () => {
          this.authSuccess = 'Inscription réussie ! Vous pouvez maintenant vous connecter.';
          this.authMode = 'login';
          this.authPassword = '';
          this.authLoading = false;
        },
        error: (err: any) => {
          console.error(err);
          this.authError = err.error?.error ?? 'Erreur d\'inscription. Le serveur est-il en ligne ?';
          this.authLoading = false;
        }
      });
    }
  }

  logout(): void {
    this.authService.logout();
    this.authSuccess = '';
    this.authError = '';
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
