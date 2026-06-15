import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonItem, IonLabel, IonIcon,
  IonItemSliding, IonItemOptions, IonItemOption,
  IonButtons, IonBackButton,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  trashOutline, checkmarkCircleOutline, closeCircleOutline,
  timeOutline, arrowBackOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SessionService } from '../services/session.service';
import { Session } from '../models/session.model';

@Component({
  selector: 'app-history',
  templateUrl: 'history.page.html',
  styleUrls: ['history.page.scss'],
  imports: [
    CommonModule, DatePipe,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonList, IonItem, IonLabel, IonIcon,
    IonItemSliding, IonItemOptions, IonItemOption,
    IonButtons, IonBackButton,
  ],
})
export class HistoryPage implements OnInit, OnDestroy {
  sessions: Session[] = [];
  private sub?: Subscription;

  constructor(private readonly sessionService: SessionService) {
    addIcons({
      'trash-outline': trashOutline,
      'checkmark-circle-outline': checkmarkCircleOutline,
      'close-circle-outline': closeCircleOutline,
      'time-outline': timeOutline,
      'arrow-back-outline': arrowBackOutline,
    });
  }

  ngOnInit(): void {
    this.sub = this.sessionService.sessions.subscribe((sessions) => {
      // Most recent first
      this.sessions = [...sessions].reverse();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  deleteSession(id: string): void {
    this.sessionService.delete(id);
  }

  formatDuration(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return s > 0 ? `${m} min ${s} s` : `${m} min`;
  }

  soundLabel(sound: string): string {
    const map: Record<string, string> = {
      silence: 'Silence',
      'brown-noise': 'Bruit brun',
      'white-noise': 'Bruit blanc',
      rain: 'Pluie',
      ocean: 'Océan',
    };
    return map[sound] ?? sound;
  }
}
