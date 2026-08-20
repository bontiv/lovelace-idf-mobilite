import {
    LitElement,
    html,
    css,
} from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";

import { parseBusFromSiri } from "./parser/parser-bus.js";
import { parseRerFromSiri } from "./parser/parser-rer.js";
import { parseMultiLineNavitia } from "./parser/parser-messages.js";
import { renderBUS } from "./render/render-bus.js";
import { renderRER } from "./render/render-rer.js";
import { renderMessages } from "./render/render-message.js";
import { IDFMobiliteStyles } from "./render/render-style.js";
import { images } from "./images/index.js";
import { migrateLegacyConfig } from "./config-migration.js";
import { heartbeatManager, createHeartbeatInstanceId } from "./heartbeat-manager.js";

class IDFMobiliteCard extends LitElement {
    static get properties() {
        console.log("%c Lovelace - IDF Mobilité  %c __VERSION__", "color: #FFFFFF; background: #5D0878; font-weight: 700;", "color: #fdd835; background: #212121; font-weight: 700;")
        return {
            hass: {},
            config: {},
        };
    }

    constructor() {
        super();
        // Handlers/état internes du carrousel de messages (non réactifs)
        this._carouselClickHandler = null;
        this._messageTabsInterval = null;
        // Heartbeat "carte affichée" -> backend (voir heartbeat-manager.js)
        this._heartbeatInstanceId = createHeartbeatInstanceId();
        this._heartbeatObserver = null;
    }

    connectedCallback() {
        super.connectedCallback();
        heartbeatManager.register(this._heartbeatInstanceId, this.hass);

        // IntersectionObserver plutôt que le seul connectedCallback : certaines
        // stratégies de dashboard Lovelace gardent les vues non actives montées
        // dans le DOM (display: none), ce qui ne déclenche pas disconnectedCallback.
        this._heartbeatObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries.some((entry) => entry.isIntersecting);
                heartbeatManager.setVisible(this._heartbeatInstanceId, visible);
            },
            { threshold: 0 }
        );
        this._heartbeatObserver.observe(this);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        if (this._messageTabsInterval) {
            clearInterval(this._messageTabsInterval);
            this._messageTabsInterval = null;
        }
        if (this._heartbeatObserver) {
            this._heartbeatObserver.disconnect();
            this._heartbeatObserver = null;
        }
        heartbeatManager.unregister(this._heartbeatInstanceId);
    }

    /********************************************************
    **                                                     **
    **                      MAIN RENDER                    **
    **                                                     **
    *********************************************************/
    render() {
        if (!this.config || !this.hass) {
            return html``;
        }
        return html`
        <ha-card>
            <div class="${this.getBorderClass()}">
                <div class="${this.getScreenClass()}">
                    <div class="${this.getContentClass()}">
                    <!-- Arrêts (entities) -->
                    ${this.getEntitiesConfig().map((entityConfig, index) =>
            this.config.lineType === "RER"
                ? this.createRERContent(
                    this.hass.states[entityConfig.entity],
                    entityConfig,
                    index,
                    this.getEntitiesConfig().length
                )
                : this.createBUSContent(
                    this.hass.states[entityConfig.entity],
                    entityConfig,
                    index,
                    this.getEntitiesConfig().length
                )
        )}
                    <!-- Messages -->
                    ${this.createMessageDisplay()}
                    </div>
                    <!-- Logo RATP en mode screen -->
                    ${this.config.show_screen
                ? html`
                        <div class="ratp-img">
            <img src="${images['ratp.png']}" class="ratp-image">
                            <div class="blink-point"></div>
                        </div>
                        `
                : ""}
                </div>
            </div>
        </ha-card>
        `;
    }

    getBorderClass() {
        if (this.config.show_screen) return "border-screen";
        if (this.config.wall_panel) return "border";
        return "border-screen";
    }

    getScreenClass() {
        return this.config.show_screen ? "idf-with-screen" : "idf-screen";
    }

    getContentClass() {
        if (this.config.show_screen) return "card-content-with-screen";
        if (this.config.wall_panel) return "card-content-nobg";
        return "card-content";
    }

    static get styles() {
        return IDFMobiliteStyles;
    }

    /********************************************************
    **                                                     **
    **                       RER CONTENT                   **
    **                                                     **
    *********************************************************/
    createRERContent(lineDatas, entityConfig, index, total) {
        const model = parseRerFromSiri(
            lineDatas,
            entityConfig.exclude_lines,
            entityConfig.exclude_lines_ref,
            entityConfig.nb_departure,
            entityConfig.group_destination,
            entityConfig.group_destination_name,
            entityConfig.max_delay,
            this.config.show_replacement_bus
        )
        if (!model)
            return
        return html`
            ${renderRER(model, this.config, entityConfig, images, index, total)}
        `;
    }
    /********************************************************
    **                                                     **
    **                       BUS CONTENT                   **
    **                                                     **
    *********************************************************/
    createBUSContent(lineDatas, entityConfig, index, total) {
        const model = parseBusFromSiri(
            lineDatas,
            entityConfig.exclude_lines,
            entityConfig.exclude_lines_ref,
            entityConfig.included_destination,
            entityConfig.show_only_included
        )
        if (!model)
            return
        return html`
            ${renderBUS(model, this.config, entityConfig, images, index, total)}
        `;
    }

    /********************************************************
    **                                                     **
    **                   MESSAGE CONTENT                   **
    **                                                     **
    *********************************************************/
    createMessageDisplay() {
        const messagesList = Array.isArray(this.config.messages)
            ? this.config.messages
            : this.config.messages
                ? [this.config.messages]
                : [];
        const model = parseMultiLineNavitia(
            messagesList.map(id => this.hass.states[id]).filter(Boolean)
        );

        const noScroll = this.config.no_messages_scroll === true || this.config.enable_message_carousel === true;
        const htmlString = renderMessages(model, this.config, images, noScroll);

        if (!htmlString) {
            return html``;
        }

        // Calcul de la vitesse (optionnel si tu veux le garder)
        const textLength = htmlString.replace(/<[^>]*>/g, "").length;
        const textSpeed = Math.max(Math.floor(textLength / 10), 5);

        return html`
        <div class="message-div${noScroll ? "-fix" : ""}
                    ${this.config.show_screen ? "with-screen" : this.config.wall_panel ? "footer-nobg" : ""}">

            ${noScroll
                ? html`
                <div class="message-div-text-fix">
                    ${unsafeHTML(htmlString)}
                </div>
                `
                : html`
                <div class="message-div-text"
                    style="animation: ScrollMessage ${textSpeed}s linear infinite;">
                    ${unsafeHTML(htmlString)}
                </div>
                `}
        </div>
        `;
    }

    updated() {
        super.updated();

        // Garde la référence hass la plus récente pour le heartbeat, même si
        // l'instance n'est pas (ou plus) visible au moment de l'appel.
        heartbeatManager.updateHass(this._heartbeatInstanceId, this.hass);

        // ------------------------------------------------------------
        // Carrousel de messages (onglets + sidebar rotatifs)
        // ------------------------------------------------------------
        if (this.config?.enable_message_carousel) {
            this._attachCarouselClickHandler();

            // Recalcule le scroll vertical après le rendu réel
            requestAnimationFrame(() => {
                this._updateVerticalScroll();
            });

            if (!this._messageTabsInterval) {
                this._messageTabsInterval = setInterval(() => {
                    const root = this.shadowRoot;
                    if (!root) return;

                    const sidebarContainer = root.querySelector(".idf-message-sidebar");
                    const tabs = Array.from(root.querySelectorAll(".idf-message-tab"));
                    const sidebar = Array.from(root.querySelectorAll(".idf-message-sidebar-item"));

                    if (tabs.length <= 1) return;

                    // 1. Animer uniquement la sidebar
                    sidebarContainer.classList.add("idf-sidebar-slide");

                    // 2. Attendre la fin de l'animation
                    setTimeout(() => {

                        // 3. Déplacer le premier onglet à la fin
                        sidebarContainer.appendChild(sidebar[0]);
                        tabs[0].parentElement.appendChild(tabs[0]);

                        // 3bis. Mettre à jour l'icône de mode du header
                        const newTabs = Array.from(root.querySelectorAll(".idf-message-tab"));
                        const activeTab = newTabs[0];
                        const mode = activeTab.getAttribute("data-line-mode");

                        const modeImg = root.querySelector(".current-mode-icon");
                        if (modeImg && mode && images[`${mode}.png`]) {
                            modeImg.src = images[`${mode}.png`];
                        }

                        // 4. Retirer l'animation
                        sidebarContainer.classList.remove("idf-sidebar-slide");

                        // 5. Re-sélectionner les éléments
                        const newSidebar = Array.from(root.querySelectorAll(".idf-message-sidebar-item"));

                        // 6. Désactiver tous
                        newTabs.forEach(t => t.classList.remove("active"));
                        newSidebar.forEach(s => s.classList.remove("active"));

                        // 7. Activer le premier (le bon)
                        newTabs[0].classList.add("active");
                        newSidebar[0].classList.add("active");

                        this._updateVerticalScroll();

                    }, 350); // durée de l'animation

                }, 20000);
            }
        } else if (this._messageTabsInterval) {
            clearInterval(this._messageTabsInterval);
            this._messageTabsInterval = null;
        }

        // Scroll désactivé → on supprime tout
        if (!this.config || this.config.destination_scroll !== true) {
            this.shadowRoot.querySelectorAll(".destination-scroll, .rer-title-scroll")
                .forEach(el => el.style.animation = "none");
            return;
        }

        // Fonction interne pour appliquer le scroll
        const applyScroll = (selector) => {
            this.shadowRoot.querySelectorAll(selector).forEach(scrollEl => {
                const container = scrollEl.parentElement;
                if (!container) return;

                const containerWidth = container.offsetWidth;
                const textWidth = scrollEl.scrollWidth;

                if (textWidth <= containerWidth) {
                    scrollEl.style.animation = "none";
                    return;
                }

                const extra = 20;
                const distance = (textWidth + extra) - containerWidth;

                const speed = 5;
                const duration = distance / speed;

                scrollEl.style.setProperty("--scroll-distance", `-${distance}px`);
                scrollEl.style.setProperty("--scroll-duration", `${duration}s`);
                scrollEl.style.animation =
                    `destination-scroll-pingpong var(--scroll-duration) ease-in-out infinite`;
            });
        };

        // Scroll des destinations
        applyScroll(".destination-scroll");

        // Scroll des titres RER
        applyScroll(".rer-title-scroll");
    }

    /********************************************************
    **                                                     **
    **        CARROUSEL DE MESSAGES — SCROLL VERTICAL      **
    **                                                     **
    *********************************************************/
    _updateVerticalScroll() {
        const root = this.shadowRoot;
        if (!root) return;

        const textBlocks = Array.from(root.querySelectorAll(".idf-message-text"));
        const container = root.querySelector(".idf-message-container");
        if (!container) return;

        textBlocks.forEach(block => {
            const visibleHeight = container.clientHeight;
            const fullHeight = block.scrollHeight;
            const extra = 30;

            if (fullHeight > visibleHeight) {
                // Marge pour éviter la coupure
                const distance = (fullHeight - visibleHeight) + extra;

                // Scroll lent : 20 px/s
                const speed = 20;

                // Temps de descente
                const scrollTime = distance / speed;

                // Pause haut (3s) + pause bas (2s)
                const pauseTime = 3 + 2;

                // Durée totale
                const duration = scrollTime + pauseTime;

                block.style.setProperty("--scroll-distance", `-${distance}px`);
                block.style.setProperty("--scroll-duration", `${duration}s`);

                block.classList.add("scroll-vertical");
            } else {
                block.classList.remove("scroll-vertical");
            }
        });
    }

    /********************************************************
    **                                                     **
    **       CARROUSEL DE MESSAGES — CLIC SUR UN ONGLET     **
    **                                                     **
    *********************************************************/
    _attachCarouselClickHandler() {
        const root = this.shadowRoot;
        if (!root) return;

        const container = root.querySelector(".idf-message-container");
        if (!container) return;

        const modeImg = root.querySelector(".current-mode-icon");

        // Si un ancien listener existe, on le retire
        if (this._carouselClickHandler) {
            container.removeEventListener("click", this._carouselClickHandler);
        }

        // Nouveau listener
        this._carouselClickHandler = (ev) => {
            const tab = ev.target.closest(".idf-message-tab");
            const sidebarItem = ev.target.closest(".idf-message-sidebar-item");

            if (!tab && !sidebarItem) return;

            const tabs = Array.from(root.querySelectorAll(".idf-message-tab"));
            const sidebar = Array.from(root.querySelectorAll(".idf-message-sidebar-item"));

            // Index réel dans le DOM
            const index = tab
                ? tabs.indexOf(tab)
                : sidebar.indexOf(sidebarItem);

            if (index < 0) return;

            const sidebarContainer = root.querySelector(".idf-message-sidebar");
            const contentContainer = root.querySelector(".idf-message-content");

            // Repositionner le DOM
            for (let i = 0; i < index; i++) {
                sidebarContainer.appendChild(sidebar[i]);
                contentContainer.appendChild(tabs[i]);
            }

            // Re-sélectionner les éléments
            const newTabs = Array.from(root.querySelectorAll(".idf-message-tab"));
            const newSidebar = Array.from(root.querySelectorAll(".idf-message-sidebar-item"));

            // Activer le premier
            newTabs.forEach(t => t.classList.remove("active"));
            newSidebar.forEach(s => s.classList.remove("active"));

            newTabs[0].classList.add("active");
            newSidebar[0].classList.add("active");

            // Mettre à jour le header
            const mode = newTabs[0].getAttribute("data-line-mode");
            if (mode && modeImg && images[`${mode}.png`]) modeImg.src = images[`${mode}.png`];

            this._updateVerticalScroll();
        };

        // Attacher le nouveau listener
        container.addEventListener("click", this._carouselClickHandler);
    }

    /********************************************************
    **                                                     **
    **              GLOBAL CARD CONFIGURATION              **
    **                                                     **
    *********************************************************/
    setConfig(config) {
        const migrated = migrateLegacyConfig(config);
        const entities = Array.isArray(migrated.entities) ? migrated.entities : [];

        if (!entities.length || !entities[0]?.entity) {
            throw new Error("You need to define an entity");
        }

        this.config = {
            ...migrated,
            entities,
            max_tabs: Number(migrated.max_tabs) > 0 ? Number(migrated.max_tabs) : 3,
        };
    }

    getEntitiesConfig() {
        return Array.isArray(this.config?.entities) ? this.config.entities : [];
    }

    // The height of your card. Home Assistant uses this to automatically
    // distribute all cards over the available columns.
    getCardSize() {
        return this.getEntitiesConfig().length * 3 + 1;
    }

    static async getConfigElement() {
        await import("./idf-mobilite-card-editor.js");
        return document.createElement("idf-mobilite-card-editor");
    }
}
customElements.define("idf-mobilite-card", IDFMobiliteCard);

window.customCards = window.customCards || [];
window.customCards.push({
    type: 'idf-mobilite-card',
    name: 'Ile de France Mobilité',
    preview: false,
    description: 'Lovelace Card to show all types of upcoming vehicles on the Ile de France Mobilite network',
});