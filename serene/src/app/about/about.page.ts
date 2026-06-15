import { Component } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonIcon, IonButtons, IonBackButton,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { leafOutline, arrowBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-about',
  templateUrl: 'about.page.html',
  styleUrls: ['about.page.scss'],
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonIcon, IonButtons, IonBackButton,
  ],
})
export class AboutPage {
  readonly appVersion = '1.0.0';

  constructor() {
    addIcons({
      'leaf-outline': leafOutline,
      'arrow-back-outline': arrowBackOutline,
    });
  }
}
