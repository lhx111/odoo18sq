import {
    registerWebsitePreviewTour,
    clickOnSave,
    clickOnEditAndWaitEditMode,
} from "@website/js/tours/tour_utils";

registerWebsitePreviewTour(
    "auth_login_warning_hidden_in_edit_mode",
    {
        url: "/web/login",
    },
    () => [
        {
            content: "Warning notification is shown",
            trigger: ":iframe .oe_login_form p:contains('You are already logged in.')",
            timeout: 50000,
        },
        {
            content: "Submit button is disabled",
            trigger: ":iframe .oe_login_buttons > button[type='submit']:disabled",
        },
        ...clickOnEditAndWaitEditMode(),
        {
            content: "The login warning should be hidden in edit mode",
            trigger: ":iframe .oe_login_form p:contains('You are already logged in.'):hidden",
        },
        {
            content: "The login button should be enabled in edit mode",
            trigger: ":iframe .oe_login_buttons > button[type='submit']:not([disabled])",
        },
        ...clickOnSave(),
        {
            content: "Open the dropdown menu",
            trigger:
                ":iframe #o_main_nav .navbar-nav .dropdown.o_no_autohide_item > a.dropdown-toggle",
            run: "click",
        },
        {
            content: "Click on logout button",
            trigger: ":iframe #o_logout",
            expectUnloadPage: true,
            run: "click",
        },
        {
            content: "Wait for page to fully reload as public user",
            trigger: "body.o_website_url_home",
        },
        {
            content: "click the sign in button to check for public user",
            trigger: "#o_main_nav .o_no_autohide_item > a",
            expectUnloadPage: true,
            run: "click",
        },
        {
            content: "Wait for login page to fully reload",
            trigger: "body.o_web_login",
        },
        {
            content: "The login warning should not be shown for public user",
            trigger: "body:not(:has(p:contains('You are already signed in.')))",
        },
        {
            content: "The login button should be enabled for public user",
            trigger: ".oe_login_buttons > button[type='submit']:not([disabled])",
        },
    ]
);
