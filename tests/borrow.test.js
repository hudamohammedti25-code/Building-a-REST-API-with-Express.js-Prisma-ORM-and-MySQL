import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { app, prisma, request, resetDatabase, seedBasics, tokenFor, activeLoans, stockOf } from './helpers.js';

let alice, bob, lena, newBook, tA, tB, tL;

before(() => { process.env.JWT_SECRET ??= 'test-secret'; });
beforeEach(async () => {
  await resetDatabase();
  ({ alice, bob, lena, book: newBook } = await seedBasics());
  [tA, tB, tL] = await Promise.all([tokenFor(alice), tokenFor(bob), tokenFor(lena)]);
});
after(() => prisma.$disconnect());

const borrow = (bookId, token, body = {}) => {
  const r = request(app).post(`/api/books/${bookId}/borrow`);
  return (token ? r.set('Authorization', `Bearer ${token}`) : r).send(body);
};

describe('POST /api/books/:id/borrow', () => {
  test('201: a member borrows a book for themselves and the stock decreases', async () => {
    const book = await newBook(2);
    const res = await borrow(book.id, tA);
    assert.equal(res.status, 201);
    assert.equal(res.body.memberId, alice.id);
    assert.equal(res.body.returnedAt, null);
    assert.equal(await stockOf(book.id), 1);
  });

  test('201: a librarian may borrow on behalf of a member', async () => {
    const book = await newBook();
    const res = await borrow(book.id, tL, { memberId: bob.id });
    assert.equal(res.status, 201);
    assert.equal(res.body.memberId, bob.id);
  });

  test('401: no token', async () => {
    const book = await newBook();
    assert.equal((await borrow(book.id, null)).status, 401);
    assert.equal(await stockOf(book.id), 3); // nothing changed
  });

  test('401: malformed or forged token', async () => {
    const book = await newBook();
    assert.equal((await borrow(book.id, 'not.a.token')).status, 401);
  });

  test('401: token of a member who no longer exists', async () => {
    const book = await newBook();
    await prisma.member.delete({ where: { id: alice.id } });
    assert.equal((await borrow(book.id, tA)).status, 401);
  });

  test('403: a member cannot borrow in the name of another member', async () => {
    const book = await newBook();
    const res = await borrow(book.id, tA, { memberId: bob.id });
    assert.equal(res.status, 403);
    assert.equal(await stockOf(book.id), 3);
  });

  test('404: book does not exist', async () => {
    assert.equal((await borrow(999999, tA)).status, 404);
  });

  test('404: member does not exist (librarian names a missing member)', async () => {
    const book = await newBook();
    assert.equal((await borrow(book.id, tL, { memberId: 999999 })).status, 404);
  });

  test('409: out of stock', async () => {
    const book = await newBook(0);
    const res = await borrow(book.id, tA);
    assert.equal(res.status, 409);
    assert.match(res.body.error, /stock/i);
  });

  test('409: loan limit (a member with 3 unreturned loans cannot borrow a 4th)', async () => {
    for (let i = 0; i < 3; i++) assert.equal((await borrow((await newBook()).id, tA)).status, 201);
    const fourth = await newBook();
    const res = await borrow(fourth.id, tA);
    assert.equal(res.status, 409);
    assert.match(res.body.error, /limit/i);
    assert.equal(await stockOf(fourth.id), 3); // the failed attempt did not take a copy
  });

  test('the limit counts only unreturned loans: returning a book frees a slot', async () => {
    const books = [await newBook(), await newBook(), await newBook()];
    for (const b of books) await borrow(b.id, tA);
    await request(app).post(`/api/books/${books[0].id}/return`).set('Authorization', `Bearer ${tA}`).send({});
    assert.equal((await borrow((await newBook()).id, tA)).status, 201);
  });

  test('the limit is per member: Bob can still borrow when Alice is at the limit', async () => {
    for (let i = 0; i < 3; i++) await borrow((await newBook()).id, tA);
    assert.equal((await borrow((await newBook()).id, tB)).status, 201);
  });

  test('409 even when requests arrive at the same time: never more than 3 active loans', async () => {
    const books = await Promise.all([1, 2, 3, 4, 5].map(() => newBook()));
    const results = await Promise.all(books.map((b) => borrow(b.id, tA)));
    assert.equal(results.filter((r) => r.status === 201).length, 3);
    assert.equal(results.filter((r) => r.status === 409).length, 2);
    assert.equal(await activeLoans(alice.id), 3);
  });

  test('two members racing for the last copy: exactly one succeeds', async () => {
    const book = await newBook(1);
    const results = await Promise.all([borrow(book.id, tA), borrow(book.id, tB)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal(await stockOf(book.id), 0);
  });

  test('400: invalid body, and invalid id', async () => {
    const book = await newBook();
    assert.equal((await borrow(book.id, tA, { memberId: 'abc' })).status, 400);
    assert.equal((await borrow('abc', tA)).status, 400);
  });
});
