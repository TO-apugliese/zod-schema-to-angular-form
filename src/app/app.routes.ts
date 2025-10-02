import { Routes } from '@angular/router';
import { PublicForm } from './channels/public-form/public-form';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/public-form',
    pathMatch: 'full'
  },
  {
    path: 'public-form',
    component: PublicForm
  }
];
