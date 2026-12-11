// Un script clásico compartido aplica el tema antes de que se carguen las hojas de estilo.
(() => {
    const clave = 'eventhub_apariencia';
    const modos = new Map([
        ['light', ['Claro', 'sun']],
        ['dark', ['Oscuro', 'moon-stars']],
        ['auto', ['Automático', 'display']]
    ]);
    const sistema = window.matchMedia('(prefers-color-scheme: dark)');
    let preferencia = 'auto';
    try {
        const guardada = localStorage.getItem(clave);
        if (modos.has(guardada)) preferencia = guardada;
    } catch {
        // La elección sigue disponible en memoria si el navegador bloquea el almacenamiento.
    }

    let dibujarSelector;
    function aplicar() {
        document.documentElement.dataset.bsTheme = preferencia === 'auto' ? (sistema.matches ? 'dark' : 'light') : preferencia;
        dibujarSelector?.();
    }
    aplicar();

    sistema.addEventListener('change', () => {
        if (preferencia === 'auto') aplicar();
    });
    window.addEventListener('storage', evento => {
        if (evento.key !== clave && evento.key !== null) return;
        preferencia = modos.has(evento.newValue) ? evento.newValue : 'auto';
        aplicar();
    });

    document.addEventListener('DOMContentLoaded', () => {
        const punto = document.querySelector('[data-apariencia]');
        if (!punto) return;
        const selector = document.createElement('details');
        const resumen = document.createElement('summary');
        const etiqueta = document.createElement('span');
        const iconoActual = document.createElement('i');
        const textoActual = document.createElement('span');
        const opciones = document.createElement('fieldset');
        const leyenda = document.createElement('legend');
        const radios = new Map();
        selector.className = 'apariencia';
        opciones.className = 'apariencia-menu';
        leyenda.className = 'visually-hidden';
        leyenda.textContent = 'Modo de apariencia';
        etiqueta.className = 'visually-hidden';
        etiqueta.textContent = 'Apariencia: ';
        iconoActual.setAttribute('aria-hidden', 'true');
        resumen.append(etiqueta, iconoActual, textoActual);
        opciones.append(leyenda);

        for (const [valor, [texto, icono]] of modos) {
            const opcion = document.createElement('label');
            const radio = document.createElement('input');
            const imagen = document.createElement('i');
            const nombre = document.createElement('span');
            radio.id = 'eventhub-apariencia-' + valor;
            radio.type = 'radio';
            radio.name = 'apariencia';
            radio.value = valor;
            radio.className = 'form-check-input';
            opcion.htmlFor = radio.id;
            imagen.className = 'bi bi-' + icono;
            imagen.setAttribute('aria-hidden', 'true');
            nombre.textContent = 'Modo ' + texto.toLowerCase();
            opcion.append(radio, imagen, nombre);
            opciones.append(opcion);
            radios.set(valor, radio);
        }
        dibujarSelector = () => {
            const [texto, icono] = modos.get(preferencia);
            textoActual.textContent = texto;
            iconoActual.className = 'bi bi-' + icono;
            radios.get(preferencia).checked = true;
        };
        opciones.addEventListener('change', ({ target: radio }) => {
            const valor = radio.value;
            if (radios.get(valor) !== radio || !radio.checked || valor === preferencia) return;
            preferencia = valor;
            try {
                localStorage.setItem(clave, preferencia);
            } catch {
                // La selección se aplica igualmente a la página actual.
            }
            aplicar();
        });
        selector.addEventListener('keydown', evento => {
            if (!selector.open) return;
            if (evento.key === 'Escape') {
                evento.preventDefault();
                selector.open = false;
                resumen.focus();
            } else if (evento.key === 'Tab') {
                requestAnimationFrame(() => {
                    if (!selector.contains(document.activeElement)) selector.open = false;
                });
            }
        });
        // El puntero puede mover el foco antes del clic que activa el radio asociado.
        document.addEventListener('pointerdown', evento => {
            if (!selector.contains(evento.target)) selector.open = false;
        });
        selector.append(resumen, opciones);
        punto.append(selector);
        aplicar();
    }, { once: true });
})();
