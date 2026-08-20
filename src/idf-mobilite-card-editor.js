import {
  LitElement,
  html,
  css,
} from "lit";
import { migrateLegacyConfig, createEmptyEntityConfig } from "./config-migration.js";

const fireEvent = (node, type, detail, options) => {
  options = options || {};
  detail = detail ?? {};
  const event = new Event(type, {
    bubbles: options.bubbles ?? true,
    cancelable: Boolean(options.cancelable),
    composed: options.composed ?? true,
  });
  event.detail = detail;
  node.dispatchEvent(event);
  return event;
};

class IDFMobiliteCardEditor extends LitElement {
  constructor() {
    super();
    this.currentPage = "entities";
    // Index of the entity currently being edited in detail (sub-editor),
    // or null when the ordered list is shown.
    this._editingIndex = null;
  }

  static get properties() {
    return { hass: {}, _config: {} };
  }

  setConfig(config) {
    const migrated = migrateLegacyConfig(config);
    this._config = {
      ...migrated,
      entities: Array.isArray(migrated.entities) ? migrated.entities : [],
    };
  }

  showPage(pageName) {
    this.currentPage = pageName;
    this._editingIndex = null;
    this.requestUpdate();
  }

  /* -------------------------
     GETTERS — GLOBAL OPTIONS
  ------------------------- */

  get _entities() {
    return Array.isArray(this._config.entities) ? this._config.entities : [];
  }

  get _messages() {
    return Array.isArray(this._config.messages)
      ? this._config.messages
      : [];
  }
  get _filter_messages() { return this._config.filter_messages || ""; }
  get _lineType() { return this._config.lineType || "RER"; }

  get _show_screen() { return this._config.show_screen || false; }
  get _wall_panel() { return this._config.wall_panel || false; }
  get _show_station_name() { return this._config.show_station_name ?? true; }

  get _display_info_message() { return this._config.display_info_message || false; }
  get _display_delays_message() { return this._config.display_delays_message || false; }
  get _display_no_service_message() { return this._config.display_no_service_message || false; }
  get _no_messages_scroll() { return this._config.no_messages_scroll || false; }
  get _enable_message_carousel() { return this._config.enable_message_carousel || false; }
  get _max_tabs() { return this._config.max_tabs ?? 3; }

  get _show_train_ref() { return this._config.show_train_ref || false; }

  get _show_bus_stop_label() { return this._config.show_bus_stop_label ?? false; }
  get _display_third_stop() { return this._config.display_third_stop ?? false; }
  get _show_replacement_bus() { return this._config.show_replacement_bus ?? false; }

  get _destination_scroll() { return this._config.destination_scroll || false; }

  /* ----------------------------------------------------
     RENDER PRINCIPAL
  ---------------------------------------------------- */
  render() {
    if (!this.hass || !this._config) return html``;

    if (this._editingIndex !== null && this._entities[this._editingIndex]) {
      return this._renderEntityEditor(this._editingIndex);
    }

    return html`
      <div class="card-config">
        <div class="side-by-side">

          <h3>Type d'Arrêt</h3>
          ${this._renderLineTypeSelector()}

          ${this._lineType === "RER"
        ? this._renderReplacementBusOption()
        : ""}

          <br/>
          ${this._renderTabs()}
          <div class="page-container ${this.currentPage === 'entities' ? 'active' : ''}">
            ${this._renderEntitiesPage()}
          </div>
          <div class="page-container ${this.currentPage === 'message' ? 'active' : ''}">
            ${this._renderMessagePage()}
          </div>
          <hr/>
          ${this._renderGeneralOptions()}
          <hr/>
          ${this._renderHelpOptions()}

        </div>
      </div>
    `;
  }

  /* ----------------------------------------------------
     SOUS-FONCTIONS PRINCIPALES
  ---------------------------------------------------- */

  _renderLineTypeSelector() {
    return html`
      <div class="form-row">
        <select
          class="ha-like-select"
          .value=${this._lineType}
          @change=${this._onLineTypeChanged}
        >
          <option value="RER">RER/SNCF</option>
          <option value="BUS">Bus/Tram/Métro</option>
        </select>
      </div>
    `;
  }

  _renderReplacementBusOption() {
    return html`
      <ha-formfield label="Afficher les bus de remplacement">
        <ha-switch
          .checked=${this._show_replacement_bus}
          .configValue=${"show_replacement_bus"}
          @change=${this._valueChanged}
        ></ha-switch>
      </ha-formfield>
    `;
  }

  _renderTabs() {
    return html`
      <div class="tab-group">
        <div
          class="tab ${this.currentPage === "entities" ? "active-tab" : ""}"
          @click=${() => this.showPage("entities")}
        >
          Arrêts
        </div>

        <div
          class="tab ${this.currentPage === "message" ? "active-tab" : ""}"
          @click=${() => this.showPage("message")}
        >
          Messages (option)
        </div>
      </div>
    `;
  }

  getRestSiriSensors() {
    return Object.keys(this.hass.states).filter(id => {
      const entity = this.hass.states[id];
      return (
        id.startsWith("sensor.") &&
        entity.attributes?.Siri !== undefined
      );
    });
  }

  getRestMessageSensors() {
    return Object.keys(this.hass.states).filter(id => {
      const entity = this.hass.states[id];
      return (
        id.startsWith("sensor.") &&
        entity.attributes?.disruptions !== undefined
      );
    });
  }

  /* ----------------------------------------------------
     PAGE — LISTE DES ARRÊTS (entities)
  ---------------------------------------------------- */
  _renderEntitiesPage() {
    const entities = this._entities;

    return html`
      <div class="entities-list">
        ${entities.length === 0
        ? html`<div class="entities-empty">Aucun arrêt configuré. Ajoutez-en un ci-dessous.</div>`
        : entities.map((entityConfig, index) => this._renderEntityRow(entityConfig, index))}
      </div>

      <div class="entity-add-row">
        <ha-entity-picker
          .includeEntities=${this.getRestSiriSensors()}
          .hass=${this.hass}
          .label=${"Ajouter un arrêt"}
          @value-changed=${this._addEntityFromPicker}
        ></ha-entity-picker>
      </div>
    `;
  }

  _renderEntityRow(entityConfig, index) {
    const entities = this._entities;
    const stateObj = this.hass.states[entityConfig.entity];
    const name = stateObj?.attributes?.friendly_name || entityConfig.entity || `Arrêt ${index + 1}`;
    const isFirst = index === 0;
    const isLast = index === entities.length - 1;

    return html`
      <div class="entity-row">
        <div class="entity-row-index">${index + 1}</div>
        <div class="entity-row-info">
          <div class="entity-row-name">${name}</div>
          ${entityConfig.entity
        ? html`<div class="entity-row-id">${entityConfig.entity}</div>`
        : html`<div class="entity-row-id entity-row-id-missing">Entité non définie</div>`}
        </div>
        <div class="entity-row-actions">
          <button
            class="icon-btn"
            title="Monter"
            ?disabled=${isFirst}
            @click=${() => this._moveEntity(index, -1)}
          >▲</button>
          <button
            class="icon-btn"
            title="Descendre"
            ?disabled=${isLast}
            @click=${() => this._moveEntity(index, 1)}
          >▼</button>
          <button
            class="icon-btn"
            title="Configurer"
            @click=${() => this._editEntity(index)}
          >✎</button>
          <button
            class="icon-btn icon-btn-danger"
            title="Supprimer"
            @click=${() => this._removeEntity(index)}
          >✕</button>
        </div>
      </div>
    `;
  }

  /* ----------------------------------------------------
     SOUS-ÉDITEUR — DÉTAIL D'UN ARRÊT
  ---------------------------------------------------- */
  _renderEntityEditor(index) {
    const entityConfig = this._entities[index] || createEmptyEntityConfig();
    const stateObj = this.hass.states[entityConfig.entity];
    const name = stateObj?.attributes?.friendly_name || entityConfig.entity || `Arrêt ${index + 1}`;

    return html`
      <div class="card-config">
        <div class="sub-editor-header">
          <button class="icon-btn" title="Retour" @click=${this._backToList}>‹</button>
          <span class="sub-editor-title">${name}</span>
        </div>

        <ha-entity-picker
          .includeEntities=${this.getRestSiriSensors()}
          .hass=${this.hass}
          .value=${entityConfig.entity || ""}
          .label=${"Entité"}
          @value-changed=${(ev) => this._entityPickerChanged(ev, index)}
        ></ha-entity-picker>

        <h4>Filtrage des données :</h4>
        ${this._lineType === "BUS" ? this._renderBusExclusionSwitch(entityConfig, index) : ""}
        <ha-input
          label="Lignes (ex: bus-210;metro-11)"
          .value=${entityConfig.exclude_lines || ""}
          .configValue=${"exclude_lines"}
          @input=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-input>

        <ha-selector
          .hass=${this.hass}
          .selector=${{ text: { multiple: true } }}
          .label=${"Références de lignes"}
          .value=${Array.isArray(entityConfig.exclude_lines_ref) ? entityConfig.exclude_lines_ref : []}
          @value-changed=${(ev) => this._entityLinesRefChanged(ev, index)}
        ></ha-selector>

        ${this._lineType === "BUS"
        ? html`
              <ha-input
                label="Destinations (séparées par ;)"
                .value=${entityConfig.included_destination || ""}
                .configValue=${"included_destination"}
                @input=${(ev) => this._entityFieldChanged(ev, index)}
              ></ha-input>
            `
        : this._renderRerOptions(entityConfig, index)}
      </div>
    `;
  }

  _renderBusExclusionSwitch(entityConfig, index) {
    return html`
      <div>
        <span style="vertical-align: super;padding-right:5px;">Exclure ces destinations</span>
        <ha-switch
          .checked=${entityConfig.show_only_included || false}
          .configValue=${"show_only_included"}
          @change=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-switch>
        <span style="vertical-align: super;padding-right:5px;">&nbsp;&nbsp;Inclure ces destinations</span>
      </div>
    `;
  }

  /* ----------------------------------------------------
     SOUS-FONCTIONS RER — OPTIONS PAR ARRÊT
  ---------------------------------------------------- */
  _renderRerOptions(entityConfig, index) {
    return html`
      <h4>Options d'affichage :</h4>

      <ha-input
        label="Nombre de départs à afficher (si vide = tous)"
        .value=${entityConfig.nb_departure || ""}
        .configValue=${"nb_departure"}
        @input=${(ev) => this._entityFieldChanged(ev, index)}
      ></ha-input>

      <ha-input
        label="Délai maximum (ex: 90 — défaut 60)"
        .value=${entityConfig.max_delay || ""}
        .configValue=${"max_delay"}
        @input=${(ev) => this._entityFieldChanged(ev, index)}
      ></ha-input>

      <ha-formfield label="Afficher l'heure de départ au lieu du délai">
        <ha-switch
          .checked=${entityConfig.show_hour_departure || false}
          .configValue=${"show_hour_departure"}
          @change=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-switch>
      </ha-formfield>
      <br/>
      ${entityConfig.show_hour_departure ? html`
        <ha-input
          label="Nombre de lignes où conserver le délai"
          .value=${entityConfig.show_hour_departure_index || ""}
          .configValue=${"show_hour_departure_index"}
          @input=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-input>
      ` : ""}

      <ha-formfield label="Afficher le quai de départ">
        <ha-switch
          .checked=${entityConfig.show_departure_platform || false}
          .configValue=${"show_departure_platform"}
          @change=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-switch>
      </ha-formfield>
      <br/>
      <ha-formfield label="Grouper les destinations">
        <ha-switch
          .checked=${entityConfig.group_destination || false}
          .configValue=${"group_destination"}
          @change=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-switch>
      </ha-formfield>
      <br/>
      ${entityConfig.group_destination ? html`
        <ha-input
          label="Libellé de la destination (si vide = toutes)"
          .value=${entityConfig.group_destination_name || ""}
          .configValue=${"group_destination_name"}
          @input=${(ev) => this._entityFieldChanged(ev, index)}
        ></ha-input>
      ` : ""}
    `;
  }

  /* ----------------------------------------------------
     PAGE — MESSAGES
  ---------------------------------------------------- */
  _renderMessagePage() {
    return html`
        <ha-form
          .hass=${this.hass}
          .data=${{
        messages: this._messages,
        filter_messages: this._filter_messages,
        display_info_message: this._display_info_message,
        no_messages_scroll: this._no_messages_scroll
      }}
          .schema=${this._schemaMessages()}
          @value-changed=${this._valueChangedForm}
        ></ha-form>
        <br/>
        <ha-input
          label="Filtrer les messages"
          .value=${this._filter_messages}
          .configValue=${"filter_messages"}
          @input=${this._valueChanged}
        ></ha-input>
        <ha-formfield label="Afficher les perturbations">
          <ha-switch
            .checked=${this._display_delays_message}
            .configValue=${"display_delays_message"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
        <br/>
        <ha-formfield label="Afficher les alertes">
          <ha-switch
            .checked=${this._display_no_service_message}
            .configValue=${"display_no_service_message"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
        <br/>
        <ha-formfield label="Afficher les messages d'information">
          <ha-switch
            .checked=${this._display_info_message}
            .configValue=${"display_info_message"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
        <br/>
        ${!this._enable_message_carousel ? html`
        <ha-formfield label="Ne pas faire défiler les messages">
          <ha-switch
            .checked=${this._no_messages_scroll}
            .configValue=${"no_messages_scroll"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
        <br/>` : ""}
        <ha-formfield label="Activer le carrousel de messages">
          <ha-switch
            .checked=${this._enable_message_carousel}
            .configValue=${"enable_message_carousel"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
        <br/>
        ${this._enable_message_carousel ? html`
        <ha-input
          label="Nombre maximum d'onglets visibles"
          type="number"
          min="1"
          .value=${this._max_tabs}
          .configValue=${"max_tabs"}
          @input=${this._valueChanged}
        ></ha-input>
        ` : ""}
    `;
  }
  _schemaMessages() {
    return [
      {
        name: "messages",
        label: "Messages (RESTFul sensors)",
        selector: {
          entity: {
            multiple: true,
            include_entities: this.getRestMessageSensors()
          }
        }
      },
    ];
  }
  _valueChangedForm(ev) {
    ev.stopPropagation();
    const newConfig = { ...this._config, ...ev.detail.value };
    this._config = newConfig;

    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config: this._config } })
    );
  }

  /* ----------------------------------------------------
     OPTIONS GÉNÉRALES
  ---------------------------------------------------- */
  _renderGeneralOptions() {
    return html`
      <h3>Options générales d'affichage</h3>
      <ha-formfield label="Mode écran">
        <ha-switch
          .checked=${this._show_screen}
          .configValue=${"show_screen"}
          @change=${this._valueChanged}
        ></ha-switch>
      </ha-formfield>
      <br/>
        <ha-formfield label="Nom de la station">
        <ha-switch
          .checked=${this._show_station_name}
          .configValue=${"show_station_name"}
          @change=${this._valueChanged}
        ></ha-switch>
      </ha-formfield>
      <br/>
      <ha-formfield label="Mode sans bordure">
        <ha-switch
          .checked=${this._wall_panel}
          .configValue=${"wall_panel"}
          @change=${this._valueChanged}
        ></ha-switch>
      </ha-formfield>
      <br/>
        <ha-formfield label="Activer le scroll des destinations">
          <ha-switch
            .checked=${this._destination_scroll}
            .configValue=${"destination_scroll"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
      <br/>
      ${this._lineType === "BUS" ? html`
        <ha-formfield label="Afficher 'à l'approche/à l'arrêt'">
          <ha-switch
            .checked=${this._show_bus_stop_label}
            .configValue=${"show_bus_stop_label"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
        <br/>
        <ha-formfield label="Afficher 3 départs au lie de 2">
          <ha-switch
            .checked=${this._display_third_stop}
            .configValue=${"display_third_stop"}
            @change=${this._valueChanged}
          ></ha-switch>
        </ha-formfield>
      ` : ""}
    `;
  }

  /* ----------------------------------------------------
     AIDE À LA CONFIGURATION
  ---------------------------------------------------- */
  _renderHelpOptions() {
    return html`
      <h3>Aide à la configuration</h3>
      <ha-formfield label="Afficher les références des lignes">
        <ha-switch
          .checked=${this._show_train_ref}
          .configValue=${"show_train_ref"}
          @change=${this._valueChanged}
        ></ha-switch>
      </ha-formfield>
    `;
  }

  /* ----------------------------------------------------
     CSS COMPLET
  ---------------------------------------------------- */
  static get styles() {
    return css`
      :host {
        --ha-select-border: var(--divider-color, #d0d0d0);
        --ha-select-background: var(--input-fill-color, #f7f7f7);
        --ha-select-text: var(--primary-text-color, #2b2b2b);
        --ha-select-arrow: #8a8a8a;
      }

      /* ------------------------------
         SELECT STYLE (ha-like-select)
      ------------------------------ */
      .ha-like-select {
        box-sizing: border-box;
        width: 100%;
        height: 40px;
        padding: 0 12px;
        border-radius: 4px;
        border: 1px solid var(--ha-select-border);
        background-color: var(--ha-select-background);
        color: var(--ha-select-text);
        font: inherit;
        outline: none;

        appearance: none;
        -moz-appearance: none;
        -webkit-appearance: none;

        background-image:
          linear-gradient(45deg, transparent 50%, var(--ha-select-arrow) 50%),
          linear-gradient(135deg, var(--ha-select-arrow) 50%, transparent 50%);
        background-position:
          calc(100% - 18px) 16px,
          calc(100% - 12px) 16px;
        background-size: 6px 6px, 6px 6px;
        background-repeat: no-repeat;
      }

      .ha-like-select:focus {
        border-color: var(--primary-color, #03a9f4);
        box-shadow: 0 0 0 1px rgba(3, 169, 244, 0.3);
      }

      /* ------------------------------
         FORM LABELS
      ------------------------------ */
      .form-label {
        color: var(--secondary-text-color, #6c6c75);
        font-size: 0.9rem;
      }

      .form-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-bottom: 12px;
      }

      /* ------------------------------
         PAGE CONTAINERS
      ------------------------------ */
      .page-container {
        display: none;
      }

      .page-container.active {
        display: block;
      }

      /* ------------------------------
         HA COMPONENT SPACING
      ------------------------------ */
      ha-entity-picker,
      ha-select,
      ha-input {
        display: block;
        margin-bottom: 16px;
      }

      ha-switch {
        margin-top: 10px;
        margin-bottom: 10px;
      }

      /* ------------------------------
         TABS (natif)
      ------------------------------ */
      .tab-group {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 0;
        border-bottom: 1px solid var(--divider-color);
        margin-bottom: 12px;
        padding: 0;
      }

      .tab {
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        padding: 0 16px;
        height: 48px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        color: var(--primary-text-color);
        text-transform: none;
        border-bottom: 2px solid transparent;
        user-select: none;
      }

      .tab:hover {
        background: rgba(0, 0, 0, 0.05);
      }

      @media (prefers-color-scheme: dark) {
        .tab:hover {
          background: rgba(255, 255, 255, 0.05);
        }
      }

      .tab.active-tab {
        color: var(--primary-color) !important;
        border-bottom: 2px solid var(--primary-color) !important;
      }

      /* ----------------------------------------------------
        SECTIONS REPLIABLES (style Home Assistant)
      ---------------------------------------------------- */

      .ha-section {
        border: 1px solid var(--divider-color);
        border-radius: 6px;
        margin-bottom: 16px;
        background: var(--card-background-color);
      }

      .ha-section summary {
        cursor: pointer;
        padding: 12px 14px;
        font-weight: 600;
        color: var(--primary-text-color);
        list-style: none;
        outline: none;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .ha-section summary::-webkit-details-marker {
        display: none;
      }

      .ha-section summary::after {
        content: "▸";
        font-size: 14px;
        transition: transform 0.2s ease;
        opacity: 0.7;
      }

      .ha-section[open] summary::after {
        transform: rotate(90deg);
      }

      .section-content {
        padding: 12px 14px 16px 14px;
        border-top: 1px solid var(--divider-color);
      }

      /* ------------------------------
         ENTITIES LIST (ordered rows)
      ------------------------------ */
      .entities-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 12px;
      }

      .entities-empty {
        padding: 12px 0;
        color: var(--secondary-text-color, #6c6c75);
        font-style: italic;
      }

      .entity-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--divider-color);
        border-radius: 6px;
        background: var(--card-background-color);
      }

      .entity-row-index {
        flex: 0 0 auto;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
        font-size: 12px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .entity-row-info {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .entity-row-name {
        font-weight: 500;
        color: var(--primary-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .entity-row-id {
        font-size: 0.8rem;
        color: var(--secondary-text-color, #6c6c75);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .entity-row-id-missing {
        color: var(--error-color, #db4437);
      }

      .entity-row-actions {
        flex: 0 0 auto;
        display: flex;
        gap: 4px;
      }

      .entity-add-row {
        margin-top: 4px;
        margin-bottom: 16px;
      }

      /* ------------------------------
         ICON BUTTONS
      ------------------------------ */
      .icon-btn {
        box-sizing: border-box;
        min-width: 30px;
        height: 30px;
        padding: 0 6px;
        border-radius: 4px;
        border: 1px solid var(--divider-color);
        background: var(--card-background-color);
        color: var(--primary-text-color);
        cursor: pointer;
        font-size: 14px;
        line-height: 1;
      }

      .icon-btn:hover:not(:disabled) {
        background: rgba(0, 0, 0, 0.05);
      }

      @media (prefers-color-scheme: dark) {
        .icon-btn:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.05);
        }
      }

      .icon-btn:disabled {
        opacity: 0.35;
        cursor: default;
      }

      .icon-btn-danger {
        color: var(--error-color, #db4437);
        border-color: var(--error-color, #db4437);
      }

      /* ------------------------------
         SUB-EDITOR (entity detail)
      ------------------------------ */
      .sub-editor-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
      }

      .sub-editor-title {
        font-size: 1.1rem;
        font-weight: 600;
        color: var(--primary-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `;
  }

  /* ----------------------------------------------------
     HANDLERS — OPTIONS GLOBALES
  ---------------------------------------------------- */

  _onLineTypeChanged(ev) {
    const value = ev.target.value;

    this._config = {
      ...this._config,
      lineType: value,
    };

    fireEvent(this, "config-changed", { config: this._config });
    this.requestUpdate();
  }

  _valueChanged(ev) {
    if (!this._config || !this.hass) return;

    const target = ev.target;
    const key = target.configValue;

    if (!key) return;

    const newValue =
      target.checked !== undefined ? target.checked : target.value;

    if (this[`_${key}`] === newValue) return;

    this._config = {
      ...this._config,
      [key]: newValue,
    };

    fireEvent(this, "config-changed", { config: this._config });
    this.requestUpdate();
  }

  /* ----------------------------------------------------
     HANDLERS — LISTE DES ARRÊTS
  ---------------------------------------------------- */

  _commitEntities(newEntities) {
    this._config = {
      ...this._config,
      entities: newEntities,
    };

    fireEvent(this, "config-changed", { config: this._config });
    this.requestUpdate();
  }

  _addEntityFromPicker(ev) {
    ev.stopPropagation();
    const entityId = ev.detail?.value;
    if (!entityId) return;

    const newEntity = { ...createEmptyEntityConfig(), entity: entityId };
    this._commitEntities([...this._entities, newEntity]);

    // Reset the picker so another entity can be added right away
    const picker = ev.target;
    if (picker) picker.value = "";
  }

  _moveEntity(index, direction) {
    const entities = [...this._entities];
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= entities.length) return;

    [entities[index], entities[targetIndex]] = [entities[targetIndex], entities[index]];
    this._commitEntities(entities);
  }

  _removeEntity(index) {
    const entities = [...this._entities];
    entities.splice(index, 1);

    if (this._editingIndex === index) {
      this._editingIndex = null;
    } else if (this._editingIndex !== null && this._editingIndex > index) {
      this._editingIndex -= 1;
    }

    this._commitEntities(entities);
  }

  _editEntity(index) {
    this._editingIndex = index;
    this.requestUpdate();
  }

  _backToList() {
    this._editingIndex = null;
    this.requestUpdate();
  }

  /* ----------------------------------------------------
     HANDLERS — DÉTAIL D'UN ARRÊT
  ---------------------------------------------------- */

  _updateEntityField(index, key, value) {
    const entities = [...this._entities];
    const current = entities[index] || createEmptyEntityConfig();

    if (current[key] === value) return;

    entities[index] = { ...current, [key]: value };
    this._commitEntities(entities);
  }

  _entityFieldChanged(ev, index) {
    const target = ev.target;
    const key = target.configValue;

    if (!key) return;

    const newValue =
      target.checked !== undefined ? target.checked : target.value;

    this._updateEntityField(index, key, newValue);
  }

  _entityPickerChanged(ev, index) {
    ev.stopPropagation();
    this._updateEntityField(index, "entity", ev.detail.value);
  }

  _entityLinesRefChanged(ev, index) {
    ev.stopPropagation();
    this._updateEntityField(index, "exclude_lines_ref", ev.detail.value);
  }
}

/* ----------------------------------------------------
   ENREGISTREMENT DU CUSTOM ELEMENT
---------------------------------------------------- */
customElements.define("idf-mobilite-card-editor", IDFMobiliteCardEditor);
