// Suma en centavos en enteros , para evitar errores
export const calcularTotal = (carrito) =>
  carrito.reduce((suma, i) => suma + Math.round(i.precio * 100) * i.cantidad, 0) / 100;