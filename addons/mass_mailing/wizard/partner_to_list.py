# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import fields, models


class PartnerToList(models.TransientModel):
    _name = 'res.partner.to.list'
    _description = "Add Contacts to Mailing List"

    partner_ids = fields.Many2many('res.partner', string='Contacts')
    mailing_list_id = fields.Many2one('mailing.list', string='Mailing List', required=True)

    def action_add_contacts(self):
        """Add contacts to the mailing list and go to the list."""
        contacts = self.env['mailing.contact']._from_partners(self.partner_ids)
        nb_subscribed, nb_opt_out = self.env['mailing.contact.to.list'].create({
            'mailing_list_id': self.mailing_list_id.id,
            'contact_ids': contacts.ids,
        })._add_contacts_to_mailing_list()
        notification_type, message = 'info', ''
        if nb_subscribed:
            notification_type = 'success'
            message = (
                self.env._("%(count)s Contacts added to your lists!", count=nb_subscribed)
                if len(contacts) > 1
                else self.env._("Contact added to your lists!")
            )
        if nb_ignored := (len(contacts) - nb_subscribed):
            if nb_ignored - nb_opt_out:
                message += (
                    self.env._("\n\n%(count)s Contacts already subscribed.", count=nb_ignored - nb_opt_out)
                    if len(contacts) > 1
                    else self.env._("Contact already subscribed.")
                )
            if nb_opt_out:
                message += (
                    self.env._("\n\n%(count)s Contacts ignored (already opted out).", count=nb_opt_out)
                    if len(contacts) > 1
                    else self.env._("Contact already opted out.")
                )
        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'type': notification_type,
                'message': message,
                'sticky': False,
                'next': {'type': 'ir.actions.act_window_close'}
            }
        }
