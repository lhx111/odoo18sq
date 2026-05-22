import { BaseOptionComponent } from "@html_builder/core/base_option_component";
import { onWillStart } from "@odoo/owl";
import { registry } from "@web/core/registry";

export class PortalCardVisibilityOption extends BaseOptionComponent {
    static id = "portal_card_visibility_option";
    static template = "website.PortalCardVisibilityOption";
    static dependencies = ["portalOption"];

    setup() {
        super.setup();
        onWillStart(async () => {
            const entries = await this.dependencies.portalOption.loadPortalCardEntries();
            const editingElement = this.env.getEditingElement();
            // TODO DUAU: Maybe it's better to just have a disclaimer on the option or to force the card to be shown
            this.entries = entries.filter((entry) => {
                const cardEl = editingElement.querySelector(
                    `.o_portal_index_card[data-id='${entry.id}']`
                );
                // Keep builder-hidden cards re-enableable, but omit cards hidden by
                // portal business logic such as unavailable payment methods.
                return !entry.show_in_portal || (cardEl && !cardEl.classList.contains("d-none"));
            });
            this.dependencies.portalOption.setPortalCardEntries(this.entries);
        });
    }
}

registry.category("website-options").add(PortalCardVisibilityOption.id, PortalCardVisibilityOption);
