// src/app.js — se importa al inicio de cada *.page.js
import './styles.css';
import './api/middlewares.js';
import { distinctUntilChanged, map } from 'rxjs';
import { pendientes$ } from './utils/reactivo.js';

// Reactivo: la clase "cargando" del <body> sigue al número de peticiones en curso.
pendientes$
  .pipe(map((n) => n > 0), distinctUntilChanged())
  .subscribe((cargando) => document.body.classList.toggle('cargando', cargando));
