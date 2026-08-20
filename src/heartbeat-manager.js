/**
 * Shared "heartbeat" mechanism telling the IDF Mobilité Assistant backend
 * integration that at least one `idf-mobilite-card` is currently displayed,
 * so it can poll the PRIM API only while someone is actually watching.
 *
 * The backend is expected to expose a `idf_mobilite_assistant.refresh`
 * service, and to debounce heartbeats received less than a minute apart
 * (several devices/dashboards showing the card will each send their own) —
 * with a 5% tolerance, i.e. a signal received 58s after the previous one is
 * not ignored.
 *
 * This module is a plain singleton (not tied to any card instance) so that
 * no matter how many `idf-mobilite-card` elements are mounted on the same
 * panel, only a single `setInterval` and a single heartbeat per tick are
 * ever produced.
 */

const HEARTBEAT_INTERVAL_MS = 60 * 1000;
const HEARTBEAT_DOMAIN = "idf_mobilite_assistant";
const HEARTBEAT_SERVICE = "refresh";

class HeartbeatManager {
    constructor() {
        // instanceId -> { hass, visible }
        this._instances = new Map();
        this._intervalId = null;
    }

    /** Registers a card instance. Called from connectedCallback(). */
    register(instanceId, hass) {
        this._instances.set(instanceId, { hass, visible: false });
    }

    /** Forgets a card instance. Called from disconnectedCallback(). */
    unregister(instanceId) {
        this._instances.delete(instanceId);
        this._syncInterval();
    }

    /** Keeps the latest `hass` reference up to date. Called from updated(). */
    updateHass(instanceId, hass) {
        const entry = this._instances.get(instanceId);
        if (entry) {
            entry.hass = hass;
        }
    }

    /**
     * Reports whether a card instance is actually visible on screen
     * (as opposed to merely present in the DOM - see IntersectionObserver
     * usage in idf-mobilite.js for hidden Lovelace views/tabs).
     */
    setVisible(instanceId, visible) {
        const entry = this._instances.get(instanceId);
        if (!entry) {
            return;
        }
        const wasVisible = entry.visible;
        entry.visible = visible;

        if (visible && !wasVisible) {
            // Send an immediate heartbeat as soon as a card becomes visible
            // instead of waiting for the next tick of the shared interval.
            this._sendHeartbeat(entry.hass);
        }
        this._syncInterval();
    }

    _hasVisibleInstance() {
        for (const entry of this._instances.values()) {
            if (entry.visible) {
                return true;
            }
        }
        return false;
    }

    _mostRecentHass() {
        let latest = null;
        for (const entry of this._instances.values()) {
            if (entry.visible && entry.hass) {
                latest = entry.hass;
            }
        }
        return latest;
    }

    _syncInterval() {
        const shouldRun = this._hasVisibleInstance();
        if (shouldRun && !this._intervalId) {
            this._intervalId = setInterval(() => {
                this._sendHeartbeat(this._mostRecentHass());
            }, HEARTBEAT_INTERVAL_MS);
        } else if (!shouldRun && this._intervalId) {
            clearInterval(this._intervalId);
            this._intervalId = null;
        }
    }

    _sendHeartbeat(hass) {
        if (!hass) {
            return;
        }
        // Feature-detect the backend service so cards keep working without
        // errors against older/companion-less installs that don't support
        // the heartbeat mechanism yet.
        const hasService = hass.services?.[HEARTBEAT_DOMAIN]?.[HEARTBEAT_SERVICE];
        if (!hasService) {
            return;
        }
        Promise.resolve(hass.callService(HEARTBEAT_DOMAIN, HEARTBEAT_SERVICE, {})).catch((err) => {
            console.warn("[idf-mobilite-card] heartbeat call failed", err);
        });
    }
}

// Module-level singleton, shared by every idf-mobilite-card instance loaded
// on the current page/panel.
export const heartbeatManager = new HeartbeatManager();

let instanceCounter = 0;
export function createHeartbeatInstanceId() {
    instanceCounter += 1;
    return `idf-mobilite-card-${instanceCounter}`;
}
