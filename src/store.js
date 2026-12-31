/**
 * A trip's files in the app's own OneDrive folder. Plans are only read. A trip's
 * state lives on the device first and reaches OneDrive when 'sync' runs, so a
 * change made offline shows at once and waits. Two devices writing together never
 * overwrite each other: the later write is refused, then merged on its next sync.
 *
 * Test: node --test
 */

import { mergeStates, setEntry } from "./model.js";

const APP_FOLDER = "https://graph.microsoft.com/v1.0/me/drive/special/approot";
const PLAN_SUFFIX = ".plan.json";
// -- 412: the file changed since it was read; 409: another device created it first
const REFUSED = [409, 412];

function requireOk(response, action) {
  if (!response.ok) throw new Error(`${action} answered ${response.status}`);
  return response;
}

// -- 'merged' holds every key of the state it is compared with, so its own keys are enough
const differs = (merged, state) =>
  Object.entries(merged.entries).some(([key, entry]) => JSON.stringify(entry) !== JSON.stringify(state.entries[key]));

// -- 'fetchWithToken' takes what 'fetch' takes; 'storage' is a Web Storage; 'now' returns what 'Date' accepts
export function createStore({ fetchWithToken, storage, device, now }) {
  // -- resolves to undefined when the folder has no such file
  async function readFile(name) {
    const response = await fetchWithToken(`${APP_FOLDER}:/${name}`);
    if (response.status === 404) return undefined;
    const item = await requireOk(response, `Finding ${name}`).json();
    // -- the download address carries its own permission and takes no token; a cached
    // copy would pair old content with a new eTag and let a write erase changes
    const download = await fetch(item["@microsoft.graph.downloadUrl"], { cache: "no-store" });
    return { content: await requireOk(download, `Reading ${name}`).json(), eTag: item.eTag };
  }

  async function listTrips() {
    const names = [];
    let url = `${APP_FOLDER}/children`;
    while (url) {
      const page = await requireOk(await fetchWithToken(url), "Listing trips").json();
      names.push(...page.value.map(({ name }) => name));
      url = page["@odata.nextLink"];
    }
    return names.filter((name) => name.endsWith(PLAN_SUFFIX)).map((name) => name.slice(0, -PLAN_SUFFIX.length));
  }

  async function loadPlan(id) {
    const file = await readFile(`${id}${PLAN_SUFFIX}`);
    if (!file) throw new Error(`No plan named ${id}`);
    return file.content;
  }

  function openState(id) {
    const fileName = `${id}.state.json`;
    const storageKey = `atlas.state.${id}`;
    const listeners = new Set();
    let { state, pending } = JSON.parse(storage.getItem(storageKey)) ?? {
      state: { format: 1, tripId: id, entries: {} },
      pending: false,
    };

    const save = () => storage.setItem(storageKey, JSON.stringify({ state, pending }));

    function settle(sent) {
      // -- a change made while the write was in flight is still unsent
      pending = state !== sent;
      save();
    }

    function change(next) {
      state = next;
      save();
      for (const listener of listeners) listener(state);
    }

    // -- the fields one gesture changes are saved and announced together
    function setAll(changes) {
      pending = true;
      const at = new Date(now()).toISOString();
      change(Object.entries(changes).reduce((next, [key, value]) => setEntry(next, key, value, device, at), state));
    }

    const set = (key, value) => setAll({ [key]: value });

    // -- resolves on a refused write, leaving 'pending' true; rejects when OneDrive cannot be reached
    async function sync() {
      const remote = await readFile(fileName);
      if (remote) {
        const merged = mergeStates(state, remote.content);
        if (differs(merged, state)) change(merged);
      }
      const sent = state;
      if (!differs(sent, remote?.content ?? { entries: {} })) return settle(sent);

      const conflict = remote ? "" : "?@microsoft.graph.conflictBehavior=fail";
      const response = await fetchWithToken(`${APP_FOLDER}:/${fileName}:/content${conflict}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(remote && { "If-Match": remote.eTag }) },
        body: JSON.stringify(sent),
      });
      if (REFUSED.includes(response.status)) return;
      requireOk(response, `Writing ${fileName}`);
      settle(sent);
    }

    function onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }

    return { get: () => state, set, setAll, sync, onChange, pending: () => pending };
  }

  return { listTrips, loadPlan, openState };
}
