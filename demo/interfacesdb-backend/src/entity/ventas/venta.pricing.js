const {
  assert
} = require('../../utils/assert');
const cents = value => Math.round(Number(value) * 100 + Number.EPSILON);
const money = value => Number((value / 100).toFixed(2));
const calculateLine = (product, input) => {
  const unit = cents(product.PREC);
  const discount = cents(input.DESCUENTO);
  const gross = unit * input.CANTIDAD;
  assert(discount <= gross, 400, `Descuento excede el precio del producto ${input.ID_PRO}`);
  return {
    id: input.ID_PRO,
    quantity: input.CANTIDAD,
    price: money(unit),
    discount: money(discount),
    amount: money(gross - discount),
    note: input.OBSERVACION ?? null
  };
};
const calculateTotals = (lines, cargo, rate) => {
  const subtotal = lines.reduce((sum, line) => sum + cents(line.price) * line.quantity, 0);
  const discount = lines.reduce((sum, line) => sum + cents(line.discount), 0);
  const taxable = subtotal - discount + cents(cargo);
  const tax = Math.round(taxable * rate / 100);
  return {
    subtotal: money(subtotal),
    discount: money(discount),
    tax: money(tax),
    total: money(taxable + tax)
  };
};
module.exports = {
  calculateLine,
  calculateTotals
};
