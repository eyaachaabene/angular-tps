import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, catchError, map, Observable, of } from 'rxjs';
import type { User } from '../../features/users/models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  readonly id = Math.random().toString(36).slice(2, 8);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/users';
  private readonly users$ = new BehaviorSubject<User[]>([]);
  private loaded = false;
  loading = signal(false);
  error = signal<string | null>(null);

  constructor() {
    console.log('UserService créé, id =', this.id);
  }

  getUsers(): Observable<User[]> {
    if (!this.loaded) {
      this.loaded = true;
      this.load();
    }
    return this.users$.asObservable();
  }

  getUserById(id: number): Observable<User | undefined> {
    return this.http.get<User>(`${this.apiUrl}/${id}`).pipe(
      map((user) => ({ ...user, id: Number(user.id) })),
      catchError(() => {
        this.error.set('Impossible de charger les utilisateurs (API indisponible).');
        return of(undefined);
      }),
    );
  }

  // TP7 (bonus) : vrai si un utilisateur enregistré possède cette adresse (comparaison sans casse).
  emailExists(email: string): Observable<boolean> {
    const wanted = email.trim().toLowerCase();
    return this.http
      .get<User[]>(this.apiUrl)
      .pipe(map((users) => users.some((user) => user.email.toLowerCase() === wanted)));
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<User[]>(this.apiUrl).subscribe({
      next: (users) => {
        this.users$.next(users.map((user) => ({ ...user, id: Number(user.id) })));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les utilisateurs (API indisponible).');
        this.loading.set(false);
      },
    });
  }
}
