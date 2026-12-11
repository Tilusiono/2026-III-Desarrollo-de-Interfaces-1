export function invalido(campo, mensaje) {
    return Object.assign(new Error(mensaje), { campo });
}

export function validarIdentidad(entrada) {
    const datos = Object.fromEntries(['nombre', 'apellido', 'correo', 'telefono'].map(campo =>
        [campo, (entrada[campo] ?? '').trim()]));

    for (const clave of ['nombre', 'apellido']) {
        if (datos[clave].length < 2 || datos[clave].length > 80 || !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(datos[clave])) {
            throw invalido(clave, 'Ingresa ' + (clave === 'nombre' ? 'un nombre' : 'un apellido') + ' válido.');
        }
    }
    if (datos.correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)) {
        throw invalido('correo', 'Ingresa un correo electrónico válido.');
    }
    const { telefono } = datos;
    if (telefono && (telefono.length > 40 || !/^\+?[\d\s()-]+$/.test(telefono) || !/^\d{7,15}$/.test(telefono.replace(/\D/g, '')))) {
        throw invalido('telefono', 'Ingresa un teléfono válido de 7 a 15 dígitos.');
    }
    return { ...datos, correo: datos.correo.toLowerCase(), telefono: telefono || null };
}
