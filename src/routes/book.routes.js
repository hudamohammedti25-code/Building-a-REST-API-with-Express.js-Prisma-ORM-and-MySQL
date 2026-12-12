import { Router } from 'express';
import * as books from '../controllers/book.controller.js';
import { validate } from '../middlewares/validate.js';
import { createBookSchema, updateBookSchema, borrowSchema } from '../validators/book.schema.js';

const router = Router();

router.get('/', books.index);
router.get('/:id', books.show);
router.post('/', validate(createBookSchema), books.store);
router.post('/:id/borrow', validate(borrowSchema), books.borrow);
router.put('/:id', validate(createBookSchema), books.update);
router.patch('/:id', validate(updateBookSchema), books.update);
router.delete('/:id', books.destroy);

export default router;
