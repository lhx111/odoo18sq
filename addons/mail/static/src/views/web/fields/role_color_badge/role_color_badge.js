import { Component } from "@odoo/owl";

import { useColorPicker } from "@web/core/color_picker/color_picker";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { standardFieldProps } from "@web/views/fields/standard_field_props";

/**
 * Widget for the `res.role` color field.
 *
 * Displays a badge that previews the role's assigned color.
 * Clicking the badge opens a color picker, allowing the user to update the color.
 */
export class RoleColorBadge extends Component {
    static template = "mail.RoleColorBadge";
    static props = standardFieldProps;

    setup() {
        useColorPicker("colorPickerTrigger", {
            state: {
                selectedColor: this.hexCode,
                defaultTab: "solid",
            },
            getUsedCustomColors: () => [],
            applyColor: this.onColorPickerColorClicked.bind(this),
            colorPrefix: "",
            useDefaultThemeColors: false,
        });
    }

    /** @returns {string} */
    get style() {
        if (!this.hexCode) {
            return "";
        }
        return `background-color: ${this.hexCode};`;
    }

    /** @returns {string} */
    get hexCode() {
        return this.props.record.data[this.props.name] || "";
    }

    /** @param {string} hexCode */
    onColorPickerColorClicked(hexCode) {
        this.props.record.update({ [this.props.name]: hexCode });
    }
}

registry.category("fields").add("mail_role_color_badge", {
    component: RoleColorBadge,
    displayName: _t("Role Color Badge"),
    supportedTypes: ["char"],
    /**
     * At this point, `readonly` simply indicates whether the user has write
     * access to the field. We store this in `hasWriteAccess` because the final
     * `readonly` value also accounts for other factors, like whether the view
     * is currently in edit mode.
     */
    extractProps: (_fieldInfo, { readonly }) => ({ hasWriteAccess: !readonly }),
});
