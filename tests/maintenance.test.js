import { test, describe, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { maintenanceMode } from '../src/middlewares/maintenance.js';

// A tiny app: this test needs no database
const app = express();
app.use(maintenanceMode({ retryAfterSeconds: 90 }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/books', (req, res) => res.json([]));
app.post('/api/books/1/borrow', (req, res) => res.status(201).json({}));

const original = process.env.MAINTENANCE;
afterEach(() => { process.env.MAINTENANCE = original; });
after(() => { if (original === undefined) delete process.env.MAINTENANCE; });

describe('maintenanceMode()', () => {
  test('MAINTENANCE=true: GET /health still works', async () => {
    process.env.MAINTENANCE = 'true';
    assert.equal((await request(app).get('/health')).status, 200);
  });

  test('MAINTENANCE=true: every other request gets 503 with Retry-After', async () => {
    process.env.MAINTENANCE = 'true';
    for (const res of [await request(app).get('/api/books'), await request(app).post('/api/books/1/borrow'),
                       await request(app).get('/unknown'), await request(app).post('/health')]) {
      assert.equal(res.status, 503);
      assert.equal(res.headers['retry-after'], '90');
    }
  });

  test('not "true" (false, empty, unset, "TRUE"): normal behaviour', async () => {
    for (const value of ['false', '', undefined, 'TRUE']) {
      if (value === undefined) delete process.env.MAINTENANCE; else process.env.MAINTENANCE = value;
      assert.equal((await request(app).get('/api/books')).status, 200);
    }
  });

  test('the mode can be switched at run time', async () => {
    process.env.MAINTENANCE = 'true';
    assert.equal((await request(app).get('/api/books')).status, 503);
    process.env.MAINTENANCE = 'false';
    assert.equal((await request(app).get('/api/books')).status, 200);
  });
});
