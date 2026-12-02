// src/utils/reactivo.js
import {
  BehaviorSubject, Observable, Subject, EMPTY, of, merge, combineLatest, fromEvent, defer,
  debounceTime, map, startWith, switchMap, exhaustMap, catchError, finalize, tap,
} from 'rxjs';

/** Estado global reactivo: número de peticiones en curso. */
export const pendientes$ = new BehaviorSubject(0);

/**
 * Convierte una función async cancelable en un Observable.
 * Si alguien se desuscribe (por ejemplo, switchMap ante un filtro nuevo), se aborta el fetch.
 */
export const desdeApi = (fn) =>
  new Observable((suscriptor) => {
    const control = new AbortController();
    fn(control.signal).then(
      (valor) => { suscriptor.next(valor); suscriptor.complete(); },
      (error) => (error.name === 'AbortError' ? suscriptor.complete() : suscriptor.error(error)),
    );
    return () => control.abort(); // limpieza al desuscribirse
  });

const leerFiltros = (form) => Object.fromEntries(new FormData(form));

/**
 * Listado reactivo: filtros con debounce, recarga manual y cancelación de peticiones viejas.
 *   escribir "An" → (300 ms) → GET ?nombre=An
 *   escribir "Ana" antes de que responda → se CANCELA la anterior (switchMap) → GET ?nombre=Ana
 */
export function crearListado({ formFiltros, cargar, render, onError }) {
  const recargar$ = new Subject();

  const filtros$ = formFiltros
    ? merge(
        fromEvent(formFiltros, 'input'),
        fromEvent(formFiltros, 'reset'),
        fromEvent(formFiltros, 'submit').pipe(tap((evento) => evento.preventDefault())),
      ).pipe(
        debounceTime(300),
        map(() => leerFiltros(formFiltros)),
        startWith(leerFiltros(formFiltros)),
      )
    : of({});

  const suscripcion = combineLatest([filtros$, recargar$.pipe(startWith(null))])
    .pipe(
      switchMap(([filtros]) =>
        desdeApi((signal) => cargar(filtros, signal)).pipe(
          catchError((error) => { onError(error); return EMPTY; }), // el flujo sigue vivo tras un error
        ),
      ),
    )
    .subscribe(render);

  return { recargar: () => recargar$.next(null), suscripcion };
}

/**
 * Envío de formulario con exhaustMap: mientras la petición está en curso se IGNORAN nuevos submits
 * (doble clic, Enter repetido). Es control de concurrencia en el cliente.
 */
export function alEnviar(form, accion, onError) {
  const boton = form.querySelector('[type="submit"]');
  return fromEvent(form, 'submit')
    .pipe(
      tap((evento) => evento.preventDefault()),
      exhaustMap(() =>
        defer(() => { boton.disabled = true; return accion(); }).pipe(
          catchError((error) => { onError(error); return EMPTY; }),
          finalize(() => { boton.disabled = false; }),
        ),
      ),
    )
    .subscribe();
}
