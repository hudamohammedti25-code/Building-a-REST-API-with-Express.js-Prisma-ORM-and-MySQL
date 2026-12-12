import * as memberService from '../services/member.service.js';

export const index = async (req, res) => {
  res.json(await memberService.listMembers());
};

export const show = async (req, res) => {
  res.json(await memberService.getMember(Number(req.params.id)));
};

export const store = async (req, res) => {
  res.status(201).json(await memberService.createMember(req.body));
};

export const update = async (req, res) => {
  res.json(await memberService.updateMember(Number(req.params.id), req.body));
};

export const destroy = async (req, res) => {
  await memberService.deleteMember(Number(req.params.id));
  res.status(204).end();
};