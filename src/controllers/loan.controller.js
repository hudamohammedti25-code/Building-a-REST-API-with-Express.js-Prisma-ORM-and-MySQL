import * as loanService from '../services/loan.service.js';

export const index = async (req, res) => {
  res.json(await loanService.listLoans({ returned: req.query.returned, actor: req.user }));
};

export const show = async (req, res) => {
  res.json(await loanService.getLoan(Number(req.params.id), req.user));
};

export const store = async (req, res) => {
  res.status(201).json(await loanService.createLoan(req.body));
};

export const giveBack = async (req, res) => {
  res.json(await loanService.returnLoan(Number(req.params.id), req.user));
};
