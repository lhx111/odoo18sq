import base64
import io

import xlsxwriter
from odoo import _
from odoo.http import Controller, route, request


class StockTemplateController(Controller):

    @route('/stock/pdf/import_template', type='http', auth='user')
    def import_template(self):        
        # Creating the workbook in memory
        output = io.BytesIO()
        workbook = xlsxwriter.Workbook(output, {'in_memory': True})
        worksheet = workbook.add_worksheet("Physical Inventory")

        # Styling
        header_format = workbook.add_format({'bold': True, 'align': 'center'})
        center_aligned_cell = workbook.add_format({'align': 'center'})

        # Conditional rows
        user = request.env.user
        locations = user.has_group('stock.group_stock_multi_locations')
        lots = user.has_group("stock.group_production_lot")

        # Adding headers
        headers = [_('Product / Database ID'), _('Product'), _('Inventoried Quantity'), _('Counted'), _('Scheduled'), _('Assigned To')]
        if locations:
            headers.insert(0, _('Location'))
        if lots:
            headers.insert(3 if locations else 2, _('Lot or Serial Number'))
        for col_num, header in enumerate(headers):
            worksheet.write(0, col_num, header, header_format)

        # Adding the quants information to the xlsx
        quants = self.env['stock.quant'].search(["&", ("location_id.usage", "=", "internal"), ("location_id.warehouse_id", "!=", False)])
        sorted_quants = quants.sorted(key=lambda x: x.inventory_quantity)
        for row_number, quant in enumerate(sorted_quants, start=1):
            offset = 0
            product = quant.product_id
            if locations:
                worksheet.write(row_number, offset, quant.location_id.complete_name)
                offset += 1
            worksheet.write(row_number, offset, product.id, center_aligned_cell)
            worksheet.write(row_number, offset + 1, product.partner_ref)
            if lots:
                worksheet.write(row_number, offset + 2, quant.lot_id.name if quant.lot_id.name else '')
                offset += 1
            worksheet.write(row_number, offset + 2, quant.quantity, center_aligned_cell)
            worksheet.write(row_number, offset + 3, 0, center_aligned_cell)
            worksheet.write(row_number, offset + 4, str(quant.inventory_date) if quant.inventory_date else '')
            worksheet.write(row_number, offset + 5, quant.user_id.id or '')

        products = self.env['product.product'].search(["&", ("is_storable", "=", True), ("type", "=", "consu"), ('stock_quant_ids', '=', False), ('active', '=', True)])
        for row_number, product in enumerate(products, start=len(sorted_quants) + 1):
            offset = 0
            if locations:
                worksheet.write(row_number, offset, "WH/Stock")
                offset += 1
            worksheet.write(row_number, offset, product.id, center_aligned_cell)
            worksheet.write(row_number, offset + 1, product.partner_ref)
            if lots:
                offset += 1
            worksheet.write(row_number, offset + 2, 0, center_aligned_cell)
            worksheet.write(row_number, offset + 3, 0, center_aligned_cell)
        worksheet.autofit()

        # Saving the file
        workbook.close()
        output.seek(0)
        excel_file = output.read()
        output.close()

        headers = [
            ('Content-Type', 'application/pdf'),
            ('Content-Disposition', f'attachment; filename=stock_quant.xlsx;'),
            ('Content-Length', len(excel_file))
        ]

        # Stream the binary data back directly
        return request.make_response(excel_file, headers=headers)
