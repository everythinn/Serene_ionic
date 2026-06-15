import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonIcon, IonButtons, IonBackButton,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  ribbonOutline, timeOutline, flameOutline,
  timerOutline, musicalNotesOutline, calendarOutline,
  arrowBackOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SessionService } from '../services/session.service';
import { Session } from '../models/session.model';

@Component({
  selector: 'app-stats',
  templateUrl: 'stats.page.html',
  styleUrls: ['stats.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonIcon, IonButtons, IonBackButton,
  ],
})
export class StatsPage implements OnInit, OnDestroy {
  totalSessions = 0;
  totalMinutes = 0;
  averageMinutes = 0;
  streak = 0;
  favoriteSound = '—';

  /** Last 7 days: array of { label, count, hasSession } */
  weekGrid: { label: string; count: number; hasSession: boolean }[] = [];

  private sub?: Subscription;

  constructor(private readonly sessionService: SessionService) {
    addIcons({
      'ribbon-outline': ribbonOutline,
      'time-outline': timeOutline,
      'flame-outline': flameOutline,
      'timer-outline': timerOutline,
      'musical-notes-outline': musicalNotesOutline,
      'calendar-outline': calendarOutline,
      'arrow-back-outline': arrowBackOutline,
    });
  }

  ngOnInit(): void {
    this.sub = this.sessionService.sessions.subscribe((sessions) => {
      const completed = sessions.filter((s) => s.completed);
      this.totalSessions = completed.length;

      const totalSec = completed.reduce((sum, s) => sum + s.duration, 0);
      this.totalMinutes = Math.floor(totalSec / 60);
      this.averageMinutes =
        completed.length > 0 ? Math.round(totalSec / 60 / completed.length) : 0;

      this.streak = this.calcStreak(completed);
      this.favoriteSound = this.calcFavoriteSound(completed);
      this.weekGrid = this.buildWeekGrid(completed);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  // ---------------------------------------------------------------------------
  // Calculations
  // ---------------------------------------------------------------------------

  private calcStreak(sessions: Session[]): number {
    if (sessions.length === 0) return 0;
    const days = new Set(sessions.map((s) => s.startTime.slice(0, 10)));
    let count = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      if (days.has(d.toISOString().slice(0, 10))) count++;
      else if (i > 0) break;
    }
    return count;
  }

  private calcFavoriteSound(sessions: Session[]): string {
    if (sessions.length === 0) return '—';
    const freq: Record<string, number> = {};
    sessions.forEach((s) => (freq[s.sound] = (freq[s.sound] || 0) + 1));
    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    const labels: Record<string, string> = {
      silence: 'Silence',
      'brown-noise': 'Bruit brun',
      'white-noise': 'Bruit blanc',
      rain: 'Pluie',
      ocean: 'Océan',
    };
    return labels[sorted[0][0]] ?? sorted[0][0];
  }

  private buildWeekGrid(sessions: Session[]): { label: string; count: number; hasSession: boolean }[] {
    const days: string[] = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const result = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = sessions.filter((s) => s.startTime.slice(0, 10) === key).length;
      result.push({
        label: days[d.getDay()],
        count,
        hasSession: count > 0,
      });
    }

    return result;
  }
}
