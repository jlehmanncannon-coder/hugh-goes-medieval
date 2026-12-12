// Central registry. Every content module registers into R on import.
// See CONTRACTS.md for the shape of each table.
export const R = {
  ages: [],        // ordered age definitions (index = age number)
  regions: {},     // id -> region def with build(scene, rng)
  enemies: {},     // id -> factory(scene, x, y, opts) => Entity
  bosses: {},      // id -> factory(scene, x, y, opts) => Entity
  weapons: {},     // id -> weapon def
  npcs: {},        // id -> npc def
  props: {},       // id -> factory(scene, x, y, opts) => Entity
  missions: {},    // id -> mission def
  crimes: {},      // id -> crime def
  tech: {},        // id -> tech node
  resources: {},   // id -> {id,name,icon,age}
  buildings: {},   // id -> lair building def
  crew: {},        // id -> crew member def
  dialogue: {},    // id -> dialogue tree
  items: {},       // id -> consumable/key item def
  art: {},         // sprite key -> (ctx, entity, t, scene) => void, drawn at entity origin
  tiles: {},       // biome -> { draw(ctx, type, tx, ty, size, rng), ground:'#hex' }
  fx: {},          // effect key -> (scene, x, y, opts) => void
  sfx: {},         // sound key -> () => void (filled by audio)
  screens: {},     // overlay screen id -> { open(arg), close() }
  hud: null,       // { draw(ctx, scene, w, h) }
  stateInit: [],   // fns(state) adding default fields to a new save
  migrations: [],  // fns(state) upgrading old saves in place
  scenes: {},      // scene id -> class/factory
  systems: [],     // { id, update?(dt, scene), drawGround?(ctx,scene), drawWorld?(ctx,scene), drawScreen?(ctx,scene) } run in every WorldScene
  player: null,    // { create(scene, x, y) => Entity } (combat module)
  weaponsApi: null,// { grant(id), ... } (combat module)
  music: { play() {}, stop() {} }, // audio module replaces
  enemyApi: null,  // { spawnCamp(scene, x, y, age, difficulty) } (enemies module)
  spawnTables: {}, // age index -> [{ id, weight, group:[min,max] }] (enemies module)
  crewApi: null,   // { recruit(id), has(id) } (econ module)
  objective: null, // { x, y, region, label } current quest target (story module); HUD/minimap read it
  minimap: null,   // { draw(ctx, scene, x, y, w, h) } (world module)
  bark: null,      // (text, opts) => void : Hugh says a quip as a subtitle (story module)
};
export function register(table, id, def) {
  if (R[table] == null) throw new Error(`unknown registry table ${table}`);
  if (Array.isArray(R[table])) { R[table][id] = def; return def; }
  if (R[table][id] && !def.override) console.warn(`[registry] ${table}.${id} redefined`);
  R[table][id] = def; if (def && typeof def === 'object' && !def.id) def.id = id;
  return def;
}
