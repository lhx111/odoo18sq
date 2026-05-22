from odoo.tests import tagged
from odoo.addons.account.tests.common import AccountTestInvoicingCommon


@tagged('post_install', 'post_install_l10n', '-at_install')
class TestL10nPlBankAccountVerification(AccountTestInvoicingCommon):

    @classmethod
    @AccountTestInvoicingCommon.setup_country('pl')
    def setUpClass(cls):
        super().setUpClass()

        cls.split_payment_product = cls._create_product(
            name='split_payment_product',
            l10n_pl_subject_to_split_payment=True,
        )

    def test_mpp_value(self):
        #TODO
        pass
