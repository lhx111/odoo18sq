import {
    registerWebsitePreviewTour,
    clickOnSave,
    clickOnEditAndWaitEditMode,
} from "@website/js/tours/tour_utils";

registerWebsitePreviewTour(
    "auth_signup_warning_hidden_in_edit_mode",
    {
        url: "/web/signup",
    },
    () => [
        {
            content: "Warning notification is shown",
            trigger: ":iframe .oe_signup_form p:contains('You are already signed in.')",
            timeout: 50000,
        },
        {
            content: "Submit button is disabled",
            trigger: ":iframe .oe_login_buttons > button[type='submit']:disabled",
        },
        ...clickOnEditAndWaitEditMode(),
        {
            content: "The signup warning should be hidden in edit mode",
            trigger: ":iframe .oe_signup_form p:contains('You are already signed in.'):hidden",
        },
        {
            content: "The signup button should be enabled in edit mode",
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
            content: "click on the dont have an account link to check for public user",
            trigger: ".oe_login_buttons > a",
            expectUnloadPage: true,
            run: "click",
        },
        {
            content: "Wait for signup page to fully reload",
            trigger: "body.o_auth_signup_signup",
        },
        {
            content: "The signup button should be enabled for public user",
            trigger: ".oe_login_buttons > button[type='submit']:not([disabled])",
        },
        {
            content: "The signup warning should be hidden for public user",
            trigger: "body:not(:has(p:contains('You are already signed in.')))",
        },
    ]
);
