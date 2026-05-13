# -*- coding: utf-8 -*-
# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import api, fields, models


class ResPartner(models.Model):
    _inherit = 'res.partner'
    _mailing_enabled = True

    mailing_contact_id = fields.Many2one('mailing.contact', compute='_compute_mailing_contact_id', string="Contact")
    mailing_contact_ids = fields.One2many('mailing.contact', 'partner_id', string="Contacts (technical)")

    @api.depends('mailing_contact_ids')
    def _compute_mailing_contact_id(self):
        for partner in self:
            partner.mailing_contact_id = partner.mailing_contact_ids  # relies on unique constraint on mailing.contact

    def action_open_mailing_contact(self):
        self.ensure_one()
        contact = self.env['mailing.contact']._from_partners(self)
        action = self.env['ir.actions.actions']._for_xml_id('mass_mailing.action_view_mass_mailing_contacts')
        return action | {
            'views': [(False, 'form')],
            'target': 'current',
            'res_id': contact.id,
        }
