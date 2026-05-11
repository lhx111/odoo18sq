import { Interaction } from "@web/public/interaction";
import { registry } from "@web/core/registry";

export class WebsiteAuthFormEdit extends Interaction {
    static selector = ".oe_login_form, .oe_signup_form";

    dynamicContent = {
        ".oe_login_buttons > button[type='submit']": {
            "t-att-disabled": () => false,
        },
    };
}

registry.category("public.interactions.edit").add("website.auth_form", {
    Interaction: WebsiteAuthFormEdit,
});
