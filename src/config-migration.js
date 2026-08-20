// config-migration.js
//
// Converts the legacy flat configuration (config.entity / config.second_entity
// with *_first_line / *_second_line suffixed options) into the new
// config.entities[] array format, used by both the card and its editor.
//
// This keeps full backward compatibility: any YAML written before the
// "entities list" feature keeps working and is transparently upgraded
// in memory to the new format.

/* ----------------------------------------------------
   Legacy key → new per-entity key mapping
---------------------------------------------------- */
const FIRST_LINE_KEY_MAP = {
    exclude_lines: "exclude_lines",
    exclude_lines_ref: "exclude_lines_ref",
    included_destination: "included_destination",
    show_only_included: "show_only_included",
    nb_departure_first_line: "nb_departure",
    max_delay_first_line: "max_delay",
    show_hour_departure_first_line: "show_hour_departure",
    show_hour_departure_index_first_line: "show_hour_departure_index",
    show_departure_platform_first_line: "show_departure_platform",
    group_destination_first_line: "group_destination",
    group_destination_name_first_line: "group_destination_name",
};

const SECOND_LINE_KEY_MAP = {
    exclude_second_lines: "exclude_lines",
    exclude_second_lines_ref: "exclude_lines_ref",
    included_second_lines_destination: "included_destination",
    show_only_included_second_lines: "show_only_included",
    nb_departure_second_line: "nb_departure",
    max_delay_second_line: "max_delay",
    show_hour_departure_second_line: "show_hour_departure",
    show_hour_departure_index_second_line: "show_hour_departure_index",
    show_departure_platform_second_line: "show_departure_platform",
    group_destination_second_line: "group_destination",
    group_destination_name_second_line: "group_destination_name",
};

/* ----------------------------------------------------
   Default values for a brand-new entity row (used by
   the editor when adding an entity)
---------------------------------------------------- */
export function createEmptyEntityConfig() {
    return {
        entity: "",
        exclude_lines: "",
        exclude_lines_ref: [],
        included_destination: "",
        show_only_included: false,
        nb_departure: "",
        max_delay: "",
        show_hour_departure: false,
        show_hour_departure_index: "",
        show_departure_platform: false,
        group_destination: false,
        group_destination_name: "",
    };
}

/* ----------------------------------------------------
   Detect a legacy (pre-entities[]) configuration
---------------------------------------------------- */
export function isLegacyConfig(config) {
    return !!config && !Array.isArray(config.entities) && (!!config.entity || !!config.second_entity);
}

function buildEntityFromLegacy(config, entityId, keyMap) {
    const entityConfig = createEmptyEntityConfig();
    entityConfig.entity = entityId;
    Object.entries(keyMap).forEach(([legacyKey, newKey]) => {
        if (config[legacyKey] !== undefined) {
            entityConfig[newKey] = config[legacyKey];
        }
    });
    return entityConfig;
}

/* ----------------------------------------------------
   Main migration entry point
---------------------------------------------------- */
export function migrateLegacyConfig(config) {
    if (!isLegacyConfig(config)) {
        return config;
    }

    const entities = [];

    if (config.entity) {
        entities.push(buildEntityFromLegacy(config, config.entity, FIRST_LINE_KEY_MAP));
    }
    if (config.second_entity) {
        entities.push(buildEntityFromLegacy(config, config.second_entity, SECOND_LINE_KEY_MAP));
    }

    const legacyKeys = [
        "entity",
        "second_entity",
        ...Object.keys(FIRST_LINE_KEY_MAP),
        ...Object.keys(SECOND_LINE_KEY_MAP),
    ];

    const migrated = { ...config };
    legacyKeys.forEach((key) => delete migrated[key]);
    migrated.entities = entities;

    return migrated;
}

/* ----------------------------------------------------
   Ensure a config always exposes a usable entities[]
   array (used defensively by the card/editor renderers)
---------------------------------------------------- */
export function normalizeConfig(config) {
    const migrated = migrateLegacyConfig(config || {});
    return {
        ...migrated,
        entities: Array.isArray(migrated.entities) ? migrated.entities : [],
    };
}
