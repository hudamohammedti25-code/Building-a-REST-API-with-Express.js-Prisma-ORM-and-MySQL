import { Router } from 'express';
import * as books from '../controllers/book.controller.js';
import { validate, validateIdParam } from '../middlewares/validate.js';
import { authenticate, selfOrLibrarian } from '../middlewares/auth.js';
import { createBookSchema, updateBookSchema, borrowSchema, returnSchema } from '../validators/book.schema.js';

const router = Router();
router.param('id', validateIdParam);

router.get('/', books.index);
router.get('/:id', books.show);
router.post('/', validate(createBookSchema), books.store);

// borrow and return share one chain: 401 (authenticate) -> 400 (validate) -> 403 (selfOrLibrarian) -> controller -> service
router.post('/:id/borrow', authenticate, validate(borrowSchema), selfOrLibrarian, books.borrow);
router.post('/:id/return', authenticate, validate(returnSchema), selfOrLibrarian, books.giveBack);

router.put('/:id', validate(createBookSchema), books.update);
router.patch('/:id', validate(updateBookSchema), books.update);
router.delete('/:id', books.destroy);

export default router;
