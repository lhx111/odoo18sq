import { useState } from "@web/owl2/utils";
import { SearchMedia } from "./search_media";
import { fonts } from "@html_editor/utils/fonts";
import { _t } from "@web/core/l10n/translation";
import { MS_ICONS_BY_CATEGORY, MS_CATEGORY_LABELS } from "./material_symbols_icons";
import MS_ICONS from "./ms_icons";
import OI_ICONS from "./oi_icons";
import { Component, onWillStart } from "@odoo/owl";

export class IconSelector extends Component {
    static mediaSpecificClasses = ["oi"];
    static mediaSpecificStyles = ["color", "background-color"];
    static mediaExtraClasses = [/^text-\S+$/, /^bg-\S+$/, /^fa-\S+$/];
    static tagNames = ["SPAN", "I"];
    static template = "html_editor.IconSelector";
    static components = {
        SearchMedia,
    };
    static props = ["*"];

    setup() {
        // Pre-populate filled state when editing an existing filled icon
        this.state = useState({
            // `wishlistCategories` holds the MS-filtered set once the wishlist
            // has been fetched; every other source (OI, FA) is kept as-is.
            wishlistCategories: this.props.categories,
            categories: this.props.categories,
            needle: "",
            selectedCategory: "",
        });

        onWillStart(async () => {
            this.state.wishlistCategories = this.props.categories
                .map((category) => {
                    if (category.source !== "ms") {
                        return category;
                    }
                    const icons = category.icons.filter((icon) => icon.name in MS_ICONS);
                    icons.forEach((icon) => {
                        icon.hasFilledVersion = MS_ICONS[icon.name];
                    });
                    return { ...category, icons };
                })
                .filter((category) => category.icons.length > 0);
            // Re-apply current text/category filters against the narrowed set
            this.applyFilters();
        });
    }

    get selectedMediaIds() {
        return this.props.selectedMedia[this.props.id].map(({ id }) => id);
    }

    /**
     * Applies the current text needle and selected category as combined filters.
     * If the needle matches a category label, all icons in that category are shown
     * regardless of individual icon search terms.
     */
    applyFilters() {
        const lower = this.state.needle.toLowerCase();
        const catId = this.state.selectedCategory;

        this.state.categories = this.state.wishlistCategories
            .filter((category) => !catId || category.id === catId)
            .map((category) => {
                if (!lower) {
                    return category;
                }
                // Full category match: show all icons when the label contains the needle
                if (category.label.toLowerCase().includes(lower)) {
                    return category;
                }
                // Partial match: filter icons individually by name and tags
                return {
                    ...category,
                    icons: category.icons.filter((icon) => icon.searchTerms.includes(lower)),
                };
            });
    }

    search(needle) {
        this.state.needle = needle;
        this.applyFilters();
    }

    onCategoryChange(ev) {
        this.state.selectedCategory = ev.target.value;
        this.applyFilters();
    }

    /**
     * Determines whether the icon being selected differs from the current media element.
     * For MS/OI icons this compares the data-icon attribute and filled state;
     * for FA icons it compares class names.
     *
     * @param {Object} icon
     * @returns {boolean}
     */
    iconHasChanged(icon) {
        if (!this.props.media) {
            return false;
        }
        if (icon.source === "fa") {
            return !icon.names.some((name) => this.props.media.classList.contains(name));
        }
        // Material Symbols and Odoo UI icons: compare data-icon and filled state
        const dataIconChanged = this.props.media.dataset.icon !== icon.dataIcon;
        return dataIconChanged;
    }

    async onClickIcon(category, icon, filled) {
        this.props.selectMedia({
            ...icon,
            filled: icon.hasFilledVersion && filled,
            initialIconChanged: this.iconHasChanged(icon),
        });
        await this.props.save();
    }

    /**
     * Utility methods, used by the MediaDialog component.
     */
    static createElements(selectedMedia) {
        return selectedMedia.map((icon) => {
            const iconEl = document.createElement("span");
            if (icon.source === "fa") {
                // Legacy FontAwesome: icon is identified by CSS classes
                iconEl.classList.add(icon.fontBase, icon.names[0]);
            } else {
                // Material Symbols and Odoo UI icons: icon is identified by data-icon attribute
                iconEl.classList.add("oi");
                if (icon.filled) {
                    iconEl.classList.add("oi-filled");
                }
                iconEl.dataset.icon = icon.dataIcon;
            }
            return iconEl;
        });
    }

    /**
     * Builds the full list of icon categories for the picker, merging:
     *   1. Material Symbols (from the bundled icons data module)
     *   2. Odoo UI custom icons (brands, views, misc)
     *   3. Legacy FontAwesome icons (CSS-parsed, kept for retro-compatibility)
     *
     * @returns {Array.<{id: string, label: string, source: string, base: string, icons: Array}>}
     */
    static initFonts() {
        // 1. Material Symbols — one category object per Google Fonts category
        const msCategories = Object.keys(MS_ICONS_BY_CATEGORY)
            .sort()
            .map((catId) => ({
                id: `ms_${catId}`,
                label: MS_CATEGORY_LABELS[catId] || catId,
                source: "ms",
                base: "oi",
                icons: MS_ICONS_BY_CATEGORY[catId].map((icon) => ({
                    id: `ms_${icon.name}`,
                    name: icon.name,
                    dataIcon: icon.name,
                    // tags is a space-separated string for efficient substring search
                    searchTerms: `${icon.name} ${icon.tags}`.toLowerCase(),
                    source: "ms",
                })),
            }));

        // 2. Odoo UI custom icons (oi font) — brands, views, and misc
        const oiCategories = Object.entries(OI_ICONS).map(([label, names]) => ({
            id: `oi_${label.toLowerCase()}`,
            label: `Odoo - ${label}`,
            source: "oi",
            base: "oi",
            icons: names.map((name) => ({
                id: `oi_${name}`,
                name,
                dataIcon: `oi_${name}`,
                searchTerms: name.toLowerCase().replace(/-/g, " "),
                source: "oi",
            })),
        }));

        // 3. Legacy FontAwesome — CSS-parsed, same logic as before
        fonts.computeFonts();
        const faCategories = fonts.fontIcons.map(({ cssData, base }) => {
            const uniqueIcons = Array.from(
                new Map(
                    cssData.map((icon) => {
                        const alias = icon.names.join(",");
                        const id = `${base}_${alias}`;
                        const searchTerms = alias
                            .replace(/fa-/g, "")
                            .replace(/,/g, " ")
                            .toLowerCase();
                        return [
                            id,
                            { ...icon, alias, id, searchTerms, source: "fa", fontBase: base },
                        ];
                    })
                ).values()
            );
            return {
                id: `fa_${base}`,
                label: _t("Legacy (FontAwesome)"),
                source: "fa",
                base,
                icons: uniqueIcons,
            };
        });

        return [...msCategories, ...oiCategories, ...faCategories];
    }
}
