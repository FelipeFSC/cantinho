import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

export interface ConfirmData {
  title: string;
  message: string;
  action: string;
}

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="modal small">
      <h2>{{ data.title }}</h2>
      <p class="muted">{{ data.message }}</p>
      <footer class="modal-actions">
        <button class="btn ghost" (click)="ref.close(false)">Cancelar</button>
        <button class="btn danger" (click)="ref.close(true)">{{ data.action }}</button>
      </footer>
    </div>
  `,
})
export class ConfirmDialog {
  readonly data = inject<ConfirmData>(DIALOG_DATA);
  readonly ref = inject<DialogRef<boolean>>(DialogRef);
}
