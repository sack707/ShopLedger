'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(id, name, price, qty, hsn, gstRate) {
  return { id, name, sku: 'SKU-' + id, price, qty, hsn, gstRate };
}

test('CORRECT BEHAVIOUR: invoices match checkout HSN tax, capped discount, and totals', function () {
  const cases = [
    {
      id: 1001,
      coupon: '',
      items: [item(2, 'Toor Dal', 165, 2, '0713'), item(7, 'Table Butter', 260, 1, '0405')],
      expected: { subtotal: 590, discount: 0, tax: 47.7, cgst: 23.85, sgst: 23.85, total: 637.7 },
      rowTaxes: [16.5, 31.2],
      rowRates: [5, 12]
    },
    {
      id: 1002,
      coupon: 'SAVE10',
      items: [item(1, 'Rice', 640, 1, '1006'), item(4, 'Sunflower Oil', 190, 2, '1512')],
      expected: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 },
      rowTaxes: [28.8, 17.1],
      rowRates: [5, 5]
    },
    {
      id: 1004,
      coupon: 'SAVE10',
      items: [item(5, 'Groundnut Oil', 1120, 2, '1508')],
      expected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
      rowTaxes: [104.5],
      rowRates: [5]
    },
    {
      id: 1008,
      coupon: '',
      items: [item(8, 'Tea', 140, 1, '0902'), item(12, 'Sherbet', 180, 2, '2106')],
      expected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
      rowTaxes: [25.2, 64.8],
      rowRates: [18, 18]
    }
  ];

  cases.forEach(function (scenario) {
    const order = { id: scenario.id, items: scenario.items, coupon: scenario.coupon };
    const result = invoice.computeInvoiceFigures(order);
    const billed = pricing.computeTotals(scenario.items, scenario.coupon);
    const invoiceTotals = {
      subtotal: result.subtotal,
      discount: result.discount,
      tax: result.tax,
      cgst: result.cgst,
      sgst: result.sgst,
      total: result.total
    };
    const billedTotals = {
      subtotal: billed.subtotal,
      discount: billed.discount,
      tax: billed.tax,
      cgst: billed.cgst,
      sgst: billed.sgst,
      total: billed.total
    };

    assert.deepEqual(invoiceTotals, scenario.expected, 'invoice totals for #' + scenario.id);
    assert.deepEqual(invoiceTotals, billedTotals, 'invoice matches checkout for #' + scenario.id);
    assert.deepEqual(result.rows.map(function (row) { return row.gstPercent; }), scenario.rowRates);
    assert.deepEqual(result.rows.map(function (row) { return row.lineTax; }), scenario.rowTaxes);
  });
});

test('CURRENT BEHAVIOUR: #1001 mixed 5% and 12% items without a coupon', function () {
  const items = [
    item(2, 'Toor Dal', 165, 2, '0713', 5),
    item(7, 'Table Butter', 260, 1, '0405', 12)
  ];
  const order = { id: 1001, items, coupon: '' };
  const result = invoice.computeInvoiceFigures(order);
  const billed = pricing.computeTotals(items, order.coupon);

  assert.deepEqual(
    { subtotal: result.subtotal, discount: result.discount, tax: result.tax, cgst: result.cgst, sgst: result.sgst, total: result.total },
    { subtotal: 590, discount: 0, tax: 47.7, cgst: 23.85, sgst: 23.85, total: 637.7 }
  );
  assert.deepEqual(result.rows.map(function (row) { return [row.hsn, row.gstPercent, row.lineTax]; }), [
    ['0713', 5, 16.5],
    ['0405', 12, 31.2]
  ]);
  assert.equal(billed.total, 637.7);
  assert.equal(billed.tax, 47.7);
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 applies discount before GST', function () {
  const items = [
    item(1, 'Rice', 640, 1, '1006', 5),
    item(4, 'Sunflower Oil', 190, 2, '1512', 5)
  ];
  const order = { id: 1002, items, coupon: 'SAVE10' };
  const result = invoice.computeInvoiceFigures(order);
  const billed = pricing.computeTotals(items, order.coupon);

  assert.deepEqual(
    { subtotal: result.subtotal, discount: result.discount, tax: result.tax, cgst: result.cgst, sgst: result.sgst, total: result.total },
    { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 }
  );
  assert.deepEqual(result.rows.map(function (row) { return row.lineTax; }), [28.8, 17.1]);
  assert.equal(billed.discount, 102);
  assert.equal(billed.tax, 45.9);
  assert.equal(billed.total, 963.9);
});

test('CURRENT BEHAVIOUR: #1004 SAVE10 on ₹2,240 respects the cap and discounts before GST', function () {
  const items = [
    item(5, 'Groundnut Oil', 1120, 2, '1508', 5)
  ];
  const order = { id: 1004, items, coupon: 'SAVE10' };
  const result = invoice.computeInvoiceFigures(order);
  const billed = pricing.computeTotals(items, order.coupon);

  assert.deepEqual(
    { subtotal: result.subtotal, discount: result.discount, tax: result.tax, cgst: result.cgst, sgst: result.sgst, total: result.total },
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  );
  assert.deepEqual(result.rows.map(function (row) { return row.lineTax; }), [104.5]);
  assert.equal(billed.discount, 150);
  assert.equal(billed.tax, 104.5);
  assert.equal(billed.total, 2194.5);
});

test('CURRENT BEHAVIOUR: #1008 all 18% items without a coupon', function () {
  const items = [
    item(8, 'Tea', 140, 1, '0902', 18),
    item(12, 'Sherbet', 180, 2, '2106', 18)
  ];
  const order = { id: 1008, items, coupon: '' };
  const result = invoice.computeInvoiceFigures(order);
  const billed = pricing.computeTotals(items, order.coupon);

  assert.deepEqual(
    { subtotal: result.subtotal, discount: result.discount, tax: result.tax, cgst: result.cgst, sgst: result.sgst, total: result.total },
    { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 }
  );
  assert.deepEqual(result.rows.map(function (row) { return row.gstPercent; }), [18, 18]);
  assert.equal(billed.total, 590);
  assert.equal(billed.tax, 90);
});
