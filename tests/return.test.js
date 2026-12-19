import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { app, prisma, request, resetDatabase, seedBasics, tokenFor, activeLoans, stockOf } from './helpers.js';

let alice, bob, lena, newBook, tA, tB, tL, book;

before(() => { process.env.JWT_SECRET ??= 'test-secret'; });
beforeEach(async () => {
  await resetDatabase();
  ({ alice, bob, lena, book: newBook } = await seedBasics());
  [tA, tB, tL] = await Promise.all([tokenFor(alice), tokenFor(bob), tokenFor(lena)]);
  book = await newBook(2);
  await request(app).post(`/api/books/${book.id}/borrow`).set('Authorization', `Bearer ${tA}`).send({}); // Alice holds one copy, stock 1
});
after(() => prisma.$disconnect());

const giveBack = (bookId, token, body = {}) => {
  const r = request(app).post(`/api/books/${bookId}/return`);
  return (token ? r.set('Authorization', `Bearer ${token}`) : r).send(body);
};

describe('POST /api/books/:id/return', () => {
  test('200: the member who borrowed returns it: returnedAt is set and stock increases', async () => {
    const res = await giveBack(book.id, tA);
    assert.equal(res.status, 200);
    assert.ok(res.body.returnedAt);
    assert.equal(await stockOf(book.id), 2);
    assert.equal(await activeLoans(alice.id), 0);
  });

  test('200: a librarian returns it, naming the member', async () => {
    const res = await giveBack(book.id, tL, { memberId: alice.id });
    assert.equal(res.status, 200);
    assert.equal(await stockOf(book.id), 2);
  });

  test('200: a librarian without memberId when only one member holds the book', async () => {
    assert.equal((await giveBack(book.id, tL)).status, 200);
  });

  test('401: no token', async () => {
    assert.equal((await giveBack(book.id, null)).status, 401);
    assert.equal(await stockOf(book.id), 1);
  });

  test('403: another member cannot return Alice\'s book', async () => {
    const res = await giveBack(book.id, tB);
    assert.equal(res.status, 403);
    assert.equal(await stockOf(book.id), 1);
    assert.equal(await activeLoans(alice.id), 1);
  });

  test('403: a member cannot return a book in the name of another member', async () => {
    assert.equal((await giveBack(book.id, tB, { memberId: alice.id })).status, 403);
  });

  test('404: unknown book, and a book nobody has borrowed', async () => {
    assert.equal((await giveBack(999999, tA)).status, 404);
    const other = await newBook();
    assert.equal((await giveBack(other.id, tA)).status, 404);
  });

  test('a second return of the same loan fails and does not add stock twice', async () => {
    await giveBack(book.id, tA);
    assert.equal((await giveBack(book.id, tA)).status, 404);
    assert.equal(await stockOf(book.id), 2);
  });

  test('two simultaneous returns: stock increases only once', async () => {
    const results = await Promise.all([giveBack(book.id, tA), giveBack(book.id, tA)]);
    assert.equal(results.filter((r) => r.status === 200).length, 1);
    assert.equal(await stockOf(book.id), 2);
  });

  test('400: a librarian without memberId when two members hold the book', async () => {
    await request(app).post(`/api/books/${book.id}/borrow`).set('Authorization', `Bearer ${tB}`).send({});
    assert.equal((await giveBack(book.id, tL)).status, 400);
    assert.equal((await giveBack(book.id, tL, { memberId: bob.id })).status, 200);
  });
});

describe('PUT /api/loans/:id/return (same ownership rule)', () => {
  test('403 for another member, 200 for the owner', async () => {
    const loan = await prisma.loan.findFirst({ where: { memberId: alice.id } });
    const put = (t) => request(app).put(`/api/loans/${loan.id}/return`).set('Authorization', `Bearer ${t}`);
    assert.equal((await put(tB)).status, 403);
    assert.equal((await put(tA)).status, 200);
    assert.equal((await put(tA)).status, 409);
  });

  test('401 without a token', async () => {
    assert.equal((await request(app).put('/api/loans/1/return')).status, 401);
  });
});
