import * as bookService from '../services/book.service.js';

export const index = async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  res.json(await bookService.listBooks({ q: req.query.q, page }));
};

export const show = async (req, res) => {
  res.json(await bookService.getBook(Number(req.params.id)));
};

export const store = async (req, res) => {
  res.status(201).json(await bookService.createBook(req.body));
};

export const update = async (req, res) => {
  res.json(await bookService.updateBook(Number(req.params.id), req.body));
};

export const destroy = async (req, res) => {
  await bookService.deleteBook(Number(req.params.id));
  res.status(204).end();
};

export const borrow = async (req, res) => {
  res.status(201).json(
    await bookService.borrowBook(Number(req.params.id), req.body.memberId),
  );
};