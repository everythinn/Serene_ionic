import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonButton, IonIcon, IonGrid, IonRow, IonCol,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  playCircleOutline, timeOutline, statsChartOutline,
  settingsOutline, flameOutline, ribbonOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SessionService } from '../services/session.service';
import { Session } from '../models/session.model';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonButton, IonIcon, IonGrid, IonRow, IonCol,
  ],
})
export class HomePage implements OnInit, OnDestroy {
  totalSessions = 0;
  streak = 0;
  totalMinutes = 0;

  private sub?: Subscription;

  constructor(
    private readonly sessionService: SessionService,
    private readonly router: Router,
  ) {
    addIcons({
      'play-circle-outline': playCircleOutline,
      'time-outline': timeOutline,
      'stats-chart-outline': statsChartOutline,
      'settings-outline': settingsOutline,
      'flame-outline': flameOutline,
      'ribbon-outline': ribbonOutline,
    });
  }

  ngOnInit(): void {
    this.sub = this.sessionService.sessions.subscribe((sessions) => {
      const completed = sessions.filter((s) => s.completed);
      this.totalSessions = completed.length;
      this.streak = this.calcStreak(completed);
      const totalSec = completed.reduce((sum, s) => sum + s.duration, 0);
      this.totalMinutes = Math.floor(totalSec / 60);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  startSession(): void {
    this.router.navigate(['/timer']);
  }

  goTo(path: string): void {
    this.router.navigate([path]);
  }

  private calcStreak(sessions: Session[]): number {
    if (sessions.length === 0) return 0;
    const days = new Set(sessions.map((s) => s.startTime.slice(0, 10)));
    let count = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      if (days.has(d.toISOString().slice(0, 10))) {
        count++;
      } else if (i > 0) {
        break;
      }
    }
    return count;
  }
}
