# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.tests.common import TransactionCase


class TestPortalEntry(TransactionCase):

    def test_counter_config_cards_are_not_forced_visible(self):
        entry = self.env['portal.entry'].create({
            'name': 'Counter Card',
            'placeholder_count': 'record_count',
            'is_config_card': True,
        })

        self.assertFalse(entry.should_show_portal_card())

    def test_config_cards_without_counter_are_forced_visible(self):
        entry = self.env['portal.entry'].create({
            'name': 'Config Card',
            'is_config_card': True,
        })

        self.assertTrue(entry.should_show_portal_card())
