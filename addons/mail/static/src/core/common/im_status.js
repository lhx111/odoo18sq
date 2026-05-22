import { Component } from "@odoo/owl";
import { Typing } from "@mail/discuss/typing/common/typing";
import { attClassObjectToString } from "@mail/utils/common/format";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";

export const imStatusDataRegistry = registry.category("mail.im_status_data");

imStatusDataRegistry.add(
    "mail",
    {
        condition: () => true,
        icon: {
            online: "fa fa-circle",
            away: "fa fa-adjust",
            busy: "fa fa-minus-circle",
            offline: "fa fa-circle-o",
            bot: "fa fa-heart o-xsmaller o-pt-0_5",
            default: "fa fa-question-circle",
        },
        title: {
            online: _t("User is online"),
            away: _t("User is idle"),
            busy: _t("User is busy"),
            offline: _t("User is offline"),
            bot: _t("User is a bot"),
            default: _t("No IM status available"),
        },
    },
    { sequence: 100 }
);

export class ImStatus extends Component {
    static props = ["persona?", "className?", "style?", "member?", "slots?", "size?", "typing?"];
    static template = "mail.ImStatus";
    static defaultProps = { className: "", style: "", size: "lg", typing: true };
    static components = { Typing };

    setup() {
        super.setup();
        this.attClassObjectToString = attClassObjectToString;
    }

    get persona() {
        return this.props.persona ?? this.props.member?.persona;
    }

    get showTypingIndicator() {
<<<<<<< dfd5070ffb01410b8399129ca46bd017d59551da
        return this.props.typing && this.props.member?.isTyping;
    }

    get class() {
        return attClassObjectToString({
            [`o-mail-ImStatus d-flex ${this.colorClass} ${this.props.className}`]: true,
            "o-fs-small": this.persona?.im_status !== "bot",
            [`rounded-circle bg-transparent ${this.icon}`]: !this.showTypingIndicator,
            "rounded-pill": this.showTypingIndicator,
        });
    }

    get activeImStatusData() {
        return imStatusDataRegistry
            .getAll()
            .find((r) => r.condition({ persona: this.persona, member: this.props.member }));
    }

    get icon() {
        const data = this.activeImStatusData;
        return data.icon[this.persona.im_status] || data.icon.default || data.icon;
    }

    get title() {
        const data = this.activeImStatusData;
        return data.title[this.persona.im_status] || data.title.default || data.title;
    }

    get colorClass() {
        switch (this.persona.im_status) {
            case "bot":
            case "online":
                return "text-success";
            case "away":
                return "o-yellow";
            case "busy":
                return "text-danger";
            case "offline":
                return "text-700 opacity-75";
            default:
                return "opacity-75";
        }
||||||| b87af114ce86aa3db89cb0a91843d1680728d384
        return this.props.withIsTyping && this.props.member?.isTyping;
=======
        return this.props.withIsTyping && this.props.member?.isTypingUi;
>>>>>>> f3c44a05a49172a52c64d21651377dfa00a020f9
    }
}
