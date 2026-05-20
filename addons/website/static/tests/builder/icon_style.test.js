import { expect, test } from "@odoo/hoot";
import { click, dblclick, waitFor, waitForNone } from "@odoo/hoot-dom";
import { defineWebsiteModels, setupWebsiteBuilder } from "./website_helpers";

defineWebsiteModels();

test("Icon styles should be retained when it is replaced with another icon", async () => {
    const extractClasses = "rounded-circle rounded shadow img-thumbnail";
    await setupWebsiteBuilder(`<i class="fa fa-search ${extractClasses}"/>`);

    await dblclick(":iframe .fa");
    await waitFor(".o_select_media_dialog");

    await click(".fa-heart");
    await waitForNone(".o_select_media_dialog");

    expect(":iframe .fa-heart").toHaveClass(extractClasses);
});
