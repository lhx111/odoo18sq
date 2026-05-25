import { Image } from "@html_builder/core/img";
import { ImgGroup } from "@html_builder/core/img_group";
import { defineMailModels } from "@mail/../tests/mail_test_helpers";
import { expect, test, describe } from "@odoo/hoot";
import { animationFrame } from "@odoo/hoot-dom";
import { Component, xml, useState } from "@odoo/owl";
import { mountWithCleanup, patchWithCleanup } from "@web/../tests/web_test_helpers";

describe.current.tags("desktop");

defineMailModels();

function patchLoadImage(factory) {
    patchWithCleanup(Image.prototype, { loadImage: factory });
}

function makeImageContainer(extraProps = "") {
    class Container extends Component {
        static components = { Image };
        static template = xml`<Image src="'/test.png'" ${extraProps}/>`;
        static props = {};
    }
    return Container;
}

function mockIntersectionObserver() {
    let callback = null;
    let disconnectCalled = false;

    patchWithCleanup(window, {
        IntersectionObserver: class {
            constructor(cb) {
                callback = cb;
            }
            observe() {}
            disconnect() {
                disconnectCalled = true;
            }
        },
    });

    return {
        fire(isIntersecting = true) {
            callback?.([{ isIntersecting }]);
        },
        get disconnected() {
            return disconnectCalled;
        },
        get hasCallback() {
            return callback !== null;
        },
    };
}

test("ImgGroup inner Image components stay blocked until all resolve", async () => {
    const defs = {
        img1: Promise.withResolvers(),
        img2: Promise.withResolvers(),
        img3: Promise.withResolvers(),
    };

    patchWithCleanup(Image.prototype, {
        loadImage() {
            const { promise: def } = defs[this.props.class];
            return Promise.all([super.loadImage(), def]);
        },
    });

    class Container extends Component {
        static components = { ImgGroup, Image };
        static template = xml`
            <ImgGroup>
                <t t-foreach="Object.keys(defs)" t-as="key" t-key="key">
                    <Image src="''" class="key"/>
                </t>
            </ImgGroup>`;
        static props = {};

        setup() {
            this.defs = defs;
        }
    }

    await mountWithCleanup(Container);

    expect("img").toHaveCount(0);

    // ImgGroup waits for all image promises before rendering.
    for (let i = 0; i < 2; i++) {
        const key = `img${i + 1}`;
        defs[key].resolve();
        await animationFrame();

        expect("img").toHaveCount(0);
    }

    defs["img3"].resolve();
    await animationFrame();

    expect("img").toHaveCount(3);
});

describe("Image eager loading (lazyLoad=false)", () => {
    test("renders img immediately without IntersectionObserver", async () => {
        let observerCreated = false;
        let loadCalled = false;

        patchWithCleanup(window, {
            IntersectionObserver: class {
                constructor() {
                    observerCreated = true;
                }
                observe() {}
                disconnect() {}
            },
        });

        patchLoadImage(function () {
            loadCalled = true;
            return Promise.resolve({ status: "loaded" });
        });

        await mountWithCleanup(makeImageContainer());
        await animationFrame();

        // Removing the `if (!this.props.lazyLoad)` guard in onWillStart
        // would skip the eager load → loadCalled stays false → img never
        // renders.
        expect(loadCalled).toBe(true);
        expect("img").toHaveCount(1);
        expect("span.d-inline-block").toHaveCount(0);
        expect(observerCreated).toBe(false);
    });
});

describe("Image lazy loading (lazyLoad=true)", () => {
    test("shows placeholder until intersection then disconnects observer", async () => {
        const io = mockIntersectionObserver();

        patchLoadImage(() => Promise.resolve({ status: "loaded" }));

        await mountWithCleanup(makeImageContainer('lazyLoad="true"'));
        await animationFrame();

        expect("span.d-inline-block").toHaveCount(1);
        expect("img").toHaveCount(0);
        expect(io.hasCallback).toBe(true);

        // Non-intersecting event must not trigger a load.
        io.fire(false);
        await animationFrame();
        expect("img").toHaveCount(0);
        expect("span.d-inline-block").toHaveCount(1);

        // Simulate viewport entry.
        io.fire(true);
        await animationFrame();

        expect("img").toHaveCount(1);
        expect("span.d-inline-block").toHaveCount(0);
        expect(io.disconnected).toBe(true);
    });

    test("disconnects IntersectionObserver on unmount before intersection", async () => {
        const io = mockIntersectionObserver();

        patchLoadImage(() => new Promise(() => {}));

        const comp = await mountWithCleanup(makeImageContainer('lazyLoad="true"'));

        await animationFrame();

        expect("img").toHaveCount(0);
        expect(io.hasCallback).toBe(true);

        // Unmount before the image becomes visible.
        comp.__owl__.app.destroy();
        await animationFrame();

        expect(io.disconnected).toBe(true);
        expect("img").toHaveCount(0);
    });
});

describe("Image src prop change", () => {
    function makeStatefulContainer() {
        const defs = {
            "src-a.png": Promise.withResolvers(),
            "src-b.png": Promise.withResolvers(),
        };

        patchLoadImage(function (src) {
            return defs[src].promise;
        });

        class Container extends Component {
            static components = { Image };
            static template = xml`<Image src="state.src"/>`;
            static props = {};

            setup() {
                this.state = useState({ src: "src-a.png" });
            }
        }

        return { Container, defs };
    }

    test("ignores stale load completion after src changes", async () => {
        const { Container, defs } = makeStatefulContainer();
        const comp = await mountWithCleanup(Container);

        expect("img").toHaveCount(0);

        comp.state.src = "src-b.png";
        await animationFrame();

        expect("img").toHaveCount(0);

        // Old request resolves after src already changed.
        defs["src-a.png"].resolve({ status: "loaded" });
        await animationFrame();

        expect("img").toHaveCount(0);

        // Only the latest src resolution should render.
        defs["src-b.png"].resolve({ status: "loaded" });
        await animationFrame();

        expect("img").toHaveCount(1);
    });
});

test("prevents state updates after component unmount", async () => {
    const def = Promise.withResolvers();

    patchLoadImage(() => def.promise);

    class Container extends Component {
        static components = { Image };
        static template = xml`
            <div>
                <Image t-if="state.show" src="'/test.png'"/>
            </div>`;
        static props = {};

        setup() {
            this.state = useState({ show: true });
        }
    }

    const comp = await mountWithCleanup(Container);
    await animationFrame();

    expect("img").toHaveCount(0);

    // Grab the Image instance before it is destroyed.
    const imageNode = Object.values(comp.__owl__.children)[0];
    const imageInstance = imageNode.component;

    comp.state.show = false;
    await animationFrame();

    // Component is now destroyed. Record state before the promise resolves.
    expect(imageInstance.state.loaded).toBe(false);

    // Pending async load resolves after component destruction.
    // Without the !this.isDestroyed guard, this would mutate
    // state.loaded = true on the dead instance (OWL reactive state is still
    // writable after destroy).
    def.resolve({ status: "loaded" });
    await animationFrame();

    // The guard must prevent the mutation — state.loaded stays false.
    expect(imageInstance.state.loaded).toBe(false);
});
