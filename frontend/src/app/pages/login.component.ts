import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, OfficeUser } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-shell">
      <div class="login-card">
        <!-- Left architectural showcase -->
        <div class="login-visual">
          <div class="brand-lockup">
            <div class="brand-mark-lg" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square">
                <path d="M3 21h18"/>
                <path d="M5 21V7l7-4 7 4v14"/>
                <path d="M9 21v-6h6v6"/>
              </svg>
            </div>
            <div>
              <div class="visual-brand">EstateLedger</div>
              <div class="visual-sub">Property Rental &amp; Lease Administration</div>
            </div>
          </div>

          <h1 class="visual-heading">Structured control over every building, lease, and service request.</h1>
          <p class="visual-copy">
            Centralized office workspace for live occupancy tracking, 60-day expiry alerts, overlap-safe leasing, and maintenance workflows.
          </p>

          <!-- Pure CSS 3D miniature building graphic -->
          <div class="mini-iso-stage" aria-hidden="true">
            <div class="mini-iso-grid">
              <div class="mini-cube c-olive"></div>
              <div class="mini-cube c-olive"></div>
              <div class="mini-cube c-terra"></div>
              <div class="mini-cube c-olive"></div>
              <div class="mini-cube c-grey"></div>
              <div class="mini-cube c-olive"></div>
            </div>
          </div>

          <div class="visual-footer tabular">
            Office Edition &middot; INR (&#8377;) &middot; DD-MM-YYYY
          </div>
        </div>

        <!-- Right sign-in form -->
        <div class="login-form-pane">
          <div class="form-kicker">Office Staff Sign In</div>
          <h2 class="form-title">Welcome back</h2>
          <p class="form-subtitle">Choose your workspace role to continue into the live MySQL dashboard.</p>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="role-grid mb-3">
              <button *ngFor="let r of roles"
                      type="button"
                      class="role-pill"
                      [class.is-selected]="selectedRole === r"
                      (click)="selectedRole = r">
                {{ r }}
              </button>
            </div>

            <div class="mb-3">
              <label class="form-label" for="displayName">Full Name</label>
              <input id="displayName" type="text" class="form-control" formControlName="name" placeholder="Raghavendra Kulkarni">
            </div>

            <div class="mb-3">
              <label class="form-label" for="email">Office Email</label>
              <input id="email" type="email" class="form-control" formControlName="email" placeholder="manager@example.com">
              <div class="field-error" *ngIf="form.get('email')?.touched && form.get('email')?.invalid">
                Enter a valid email address.
              </div>
            </div>

            <div class="mb-4">
              <label class="form-label" for="password">Password</label>
              <input id="password" type="password" class="form-control" formControlName="password" placeholder="Enter any 4+ characters (local office mode)">
              <div class="field-error" *ngIf="form.get('password')?.touched && form.get('password')?.invalid">
                Password must be at least 4 characters.
              </div>
            </div>

            <button type="submit" class="btn btn-olive w-100">
              Sign In as {{ selectedRole }}
            </button>
          </form>

          <div class="login-note">
            Local office session only &mdash; no external authentication server required. All portfolio records stay in your MySQL database.
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-shell {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 1.25rem;
    }
    .login-card {
      width: 100%;
      max-width: 1060px;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
      background: #FFFBF2;
      border: 1px solid #C5B490;
      border-radius: 16px;
      box-shadow: 0 12px 26px rgba(74, 56, 32, 0.14), 0 28px 60px rgba(74, 56, 32, 0.11), inset 0 1px 0 rgba(255,255,255,0.85);
      overflow: hidden;
    }
    .login-visual {
      background: linear-gradient(155deg, #4C5A34 0%, #3A4626 100%);
      color: #FFFBF2;
      padding: 2.6rem 2.4rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
    }
    .brand-lockup { display: flex; align-items: center; gap: 0.85rem; }
    .brand-mark-lg {
      width: 48px; height: 48px;
      border-radius: 12px;
      background: rgba(255, 251, 242, 0.14);
      border: 1px solid rgba(255, 251, 242, 0.28);
      display: flex; align-items: center; justify-content: center;
      color: #FFFBF2;
    }
    .visual-brand { font-family: 'Source Serif 4', Georgia, serif; font-size: 24px; font-weight: 700; line-height: 1.1; }
    .visual-sub { font-size: 13.5px; opacity: 0.82; }
    .visual-heading {
      font-family: 'Source Serif 4', Georgia, serif;
      font-size: 30px;
      line-height: 1.25;
      color: #FFFBF2;
      margin: 2.2rem 0 0.9rem;
    }
    .visual-copy { font-size: 16px; line-height: 1.55; opacity: 0.88; margin-bottom: 1.8rem; }
    .mini-iso-stage {
      perspective: 700px;
      display: flex;
      justify-content: center;
      padding: 1.1rem 0 1.4rem;
    }
    .mini-iso-grid {
      display: grid;
      grid-template-columns: repeat(3, 52px);
      gap: 12px;
      transform: rotateX(55deg) rotateZ(-30deg);
      transform-style: preserve-3d;
    }
    .mini-cube {
      height: 44px;
      border-radius: 6px;
      box-shadow: 6px 8px 0 rgba(20, 24, 14, 0.35), 10px 14px 16px rgba(0, 0, 0, 0.22);
      border: 1px solid rgba(255, 251, 242, 0.25);
    }
    .c-olive { background: #6A7D4A; }
    .c-terra { background: #B8603E; }
    .c-grey { background: #ABA293; }
    .visual-footer { font-size: 13px; opacity: 0.78; border-top: 1px solid rgba(255,251,242,0.18); padding-top: 0.85rem; }

    .login-form-pane {
      padding: 2.75rem 2.6rem;
      background: linear-gradient(180deg, #FFFEFB 0%, #FAF3E5 100%);
    }
    .form-kicker {
      font-size: 12.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #A14F2F;
      margin-bottom: 0.35rem;
    }
    .form-title { font-family: 'Source Serif 4', Georgia, serif; font-size: 32px; font-weight: 700; color: #2E2A24; margin: 0 0 0.35rem; }
    .form-subtitle { font-size: 15.5px; color: #6B6255; margin-bottom: 1.4rem; }
    .role-grid { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .role-pill {
      border: 1px solid #C5B490;
      background: #FFFBF2;
      color: #2E2A24;
      padding: 0.45rem 0.8rem;
      border-radius: 999px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 160ms ease, color 160ms ease, transform 150ms ease;
    }
    .role-pill:hover { background: #EDE3CC; }
    .role-pill.is-selected {
      background: #4C5A34;
      border-color: #384326;
      color: #FFFBF2;
    }
    .login-note {
      margin-top: 1.4rem;
      font-size: 13.5px;
      color: #6B6255;
      border-top: 1px solid #E5DAC2;
      padding-top: 0.9rem;
    }
    @media (max-width: 860px) {
      .login-card { grid-template-columns: 1fr; }
      .login-visual { display: none; }
      .login-form-pane { padding: 2rem 1.4rem; }
    }
  `]
})
export class LoginComponent {
  roles: OfficeUser['role'][] = ['Property Manager', 'Leasing Coordinator', 'Maintenance Coordinator'];
  selectedRole: OfficeUser['role'] = 'Property Manager';
  form: FormGroup;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      name: ['Raghavendra Kulkarni'],
      email: ['manager@example.com', [Validators.required, Validators.email]],
      password: ['office123', [Validators.required, Validators.minLength(4)]]
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.auth.login(this.form.value.email, this.selectedRole, this.form.value.name);
    this.router.navigate(['/']);
  }
}
