import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonButton, IonIcon, IonButtons,
  IonList, IonListHeader, IonItem, IonLabel,
  IonSelect, IonSelectOption, IonRange,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  playOutline, pauseOutline, stopOutline,
  checkmarkOutline, musicalNotesOutline, arrowBackOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { TimerService } from '../services/timer.service';
import { AudioService } from '../services/audio.service';
import { SessionService } from '../services/session.service';
import { SettingsService } from '../services/settings.service';
import { TimerStatus, AmbientSound, Settings } from '../models/session.model';
import { TimerCircleComponent } from '../components/timer-circle/timer-circle.component';
import { SoundPickerComponent } from '../components/sound-picker/sound-picker.component';

@Component({
  selector: 'app-timer',
  templateUrl: 'timer.page.html',
  styleUrls: ['timer.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonButton, IonIcon, IonButtons,
    IonList, IonListHeader, IonItem, IonLabel,
    IonSelect, IonSelectOption, IonRange,
    TimerCircleComponent, SoundPickerComponent,
  ],
})
export class TimerPage implements OnInit, OnDestroy {
  status: TimerStatus = {
    remainingSeconds: 0,
    totalSeconds: 0,
    progress: 1,
    state: 'idle',
    minutes: 0,
    seconds: 0,
    isInfinite: false,
    elapsedSeconds: 0,
  };

  hint = 'Prêt à méditer';
  selectedSound: AmbientSound = 'silence';
  
  private sub?: Subscription;
  private settingsSub?: Subscription;
  private sessionSaved = false;
  private initialConfigApplied = false;

  constructor(
    readonly timerService: TimerService,
    readonly audioService: AudioService,
    private readonly sessionService: SessionService,
    private readonly settingsService: SettingsService,
    private readonly router: Router,
  ) {
    addIcons({
      'play-outline': playOutline,
      'pause-outline': pauseOutline,
      'stop-outline': stopOutline,
      'checkmark-outline': checkmarkOutline,
      'musical-notes-outline': musicalNotesOutline,
      'arrow-back-outline': arrowBackOutline,
    });
  }

  ngOnInit(): void {
    // Subscribe to settings to apply the default configuration
    this.settingsSub = this.settingsService.settings.subscribe((settings) => {
      if (!this.initialConfigApplied) {
        this.initialConfigApplied = true;
        this.applyDefaultSettings(settings);
      }
    });

    this.sub = this.timerService.status$.subscribe((s) => {
      const oldState = this.status.state;
      this.status = s;
      
      this.hint =
        s.state === 'running' ? 'En cours' :
        s.state === 'paused' ? 'En pause' :
        s.state === 'completed' ? 'Session terminée' :
        s.state === 'preparing' ? 'Préparation...' :
        'Prêt à méditer';

      // Transition from preparing to running or from idle to running
      if ((oldState === 'preparing' || oldState === 'idle') && s.state === 'running') {
        this.audioService.playBell();
        if (oldState === 'preparing' && this.selectedSound !== 'silence') {
          this.audioService.play(this.selectedSound);
        }
      }

      // Handle session completed
      if (s.state === 'completed' && !this.sessionSaved) {
        this.sessionSaved = true;
        this.audioService.playBell();
        this.saveSession(s);
      }

      // Interval gong trigger
      if (s.state === 'running' && this.timerService.intervalMinutes > 0) {
        const elapsed = s.elapsedSeconds ?? 0;
        const intervalSecs = this.timerService.intervalMinutes * 60;
        if (elapsed > 0 && elapsed % intervalSecs === 0) {
          this.audioService.playGong();
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.settingsSub?.unsubscribe();
    this.audioService.stop();
  }

  start(): void {
    this.sessionSaved = false;
    
    // Stop/pause ambient sound during preparation if start delay is active
    if (this.timerService.startDelay > 0) {
      this.audioService.stop();
    }
    
    this.timerService.start();
  }

  pause(): void {
    this.timerService.pause();
    this.audioService.pause();
  }

  resume(): void {
    this.timerService.resume();
    this.audioService.resume();
  }

  stop(): void {
    // If infinite meditation is stopped, complete it and save the session
    if (this.status.isInfinite && this.status.elapsedSeconds && this.status.elapsedSeconds > 0) {
      this.timerService.complete();
    } else {
      this.timerService.stop();
      this.audioService.stop();
    }
  }

  close(): void {
    this.timerService.stop();
    this.audioService.stop();
    // Navigate back to the timer tab to reset
    this.router.navigate(['/tabs/timer']);
  }

  changeDuration(value: number | null): void {
    if (value != null) {
      this.timerService.setDuration(value);
    }
  }

  selectSound(sound: AmbientSound): void {
    this.selectedSound = sound;
    if (this.status.state === 'idle') {
      this.audioService.play(sound);
    }
  }

  changeVolume(value: number | null): void {
    if (value != null) {
      this.audioService.setVolume(value as number);
    }
  }

  changeStartDelay(value: number | null): void {
    if (value != null) {
      this.timerService.setStartDelay(value);
    }
  }

  changeIntervalMinutes(value: number | null): void {
    if (value != null) {
      this.timerService.setIntervalMinutes(value);
    }
  }

  private applyDefaultSettings(settings: Settings): void {
    this.timerService.setDuration(settings.defaultDuration);
    this.timerService.setStartDelay(settings.startDelay ?? 0);
    this.timerService.setIntervalMinutes(settings.intervalMinutes ?? 0);

    this.selectedSound = settings.defaultSound;
    if (this.selectedSound !== 'silence') {
      this.audioService.play(this.selectedSound);
    }
  }

  private async saveSession(s: TimerStatus): Promise<void> {
    const now = new Date();
    const duration = s.elapsedSeconds ?? s.totalSeconds;
    await this.sessionService.add({
      startTime: new Date(now.getTime() - duration * 1000).toISOString(),
      endTime: now.toISOString(),
      duration: duration,
      completed: true,
      sound: this.selectedSound,
    });
  }
}
