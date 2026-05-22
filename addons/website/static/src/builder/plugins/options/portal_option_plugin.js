import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";
import { StyleAction } from "@html_builder/core/core_builder_action_plugin";
import { BuilderAction } from "@html_builder/core/builder_action";

export class PortalOptionPlugin extends Plugin {
    static id = "portalOption";
    static dependencies = ["customizeWebsite"];
    static shared = ["loadPortalCardEntries", "getPortalCardEntries", "setPortalCardEntries"];
    /** @type {import("plugins").WebsiteResources} */
    resources = {
        builder_actions: {
            SetStylePortalCardAction,
            UpdatePortalCardListAction,
        },
        immutable_link_selectors: [".o_portal_index_card > *"],
        on_ready_to_save_document_handlers: this.savePortalCardEntries.bind(this),
    };

    async loadPortalCardEntries() {
        if (!this.portalCardEntriesPromise) {
            this.portalCardEntriesPromise = this.services.orm.searchRead(
                "portal.entry",
                [["category", "!=", "alert"]],
                ["name", "id", "sequence", "show_in_portal"]
            );
        }
        this.portalCardEntries = await this.portalCardEntriesPromise;
        return this.portalCardEntries;
    }

    getPortalCardEntries() {
        return JSON.stringify(this.portalCardEntries || []);
    }

    setPortalCardEntries(entries) {
        this.portalCardEntries = typeof entries === "string" ? JSON.parse(entries) : entries;
        this.portalCardEntriesPromise = Promise.resolve(this.portalCardEntries);
        this.portalCardEntriesDirty = true;
    }

    async savePortalCardEntries() {
        if (!this.portalCardEntriesDirty) {
            return false;
        }
        await Promise.all(
            // TODO DUAU: do it in a single write if possible
            this.portalCardEntries.map((entry, index) =>
                this.services.orm.write("portal.entry", [parseInt(entry.id)], {
                    sequence: (index + 1) * 10,
                    show_in_portal: entry.show_in_portal,
                })
            )
        );
        this.portalCardEntriesDirty = false;
        return true;
    }
}

export class SetStylePortalCardAction extends StyleAction {
    static id = "setStylePortalCard";
    static dependencies = ["customizeWebsite", "color"];

    setup() {
        this.preview = false;
        this.dependencies.customizeWebsite.withCustomHistory(this);
    }
    /**
     * Applies the specified style to portal cards.
     *
     * @param {Object} params - Contains mainParam with the CSS property name
     * @param {string} value - The value to apply for the style property
     *
     */
    async apply({ params, value }) {
        const styleName = params.mainParam;
        const variableMap = {
            "border-style": "portal-card-border-style",
            "border-radius": "portal-card-border-radius",
            "border-width": "portal-card-border-width",
            "border-color": "portal-card-border-color",
        };

        if (styleName in variableMap) {
            if (styleName === "border-color") {
                return this.dependencies.customizeWebsite.customizeWebsiteColors({
                    [variableMap[styleName]]: value,
                });
            }
            return this.dependencies.customizeWebsite.customizeWebsiteVariables({
                [variableMap[styleName]]: value,
            });
        }
    }
}

export class UpdatePortalCardListAction extends BuilderAction {
    static id = "updatePortalCardList";
    static dependencies = ["portalOption"];

    setup() {
        this.preview = false;
    }
    apply({ value }) {
        // TODO DUAU: It sets it but doesn't update anything on the page, as it's usually on the reload, so we need custom stuff
        this.dependencies.portalOption.setPortalCardEntries(value);
    }
    getValue() {
        return this.dependencies.portalOption.getPortalCardEntries();
    }
}

registry.category("website-plugins").add(PortalOptionPlugin.id, PortalOptionPlugin);
