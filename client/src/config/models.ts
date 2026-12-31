export type Layer = 'landscape' | 'foundation' | 'infrastructure' | 'structure' | 'facade';
export const LAYERS: Layer[] = ['landscape', 'foundation', 'infrastructure', 'structure', 'facade'];

/**
 * The architectural model used by every scene.
 * To use a Blender or 3ds Max model, export GLB (metres, Y up, front facing +Z, centred on the origin, ground at y = 0),
 * put it in public/models and switch to:
 *
 *   { source: 'gltf', url: '/models/residence.glb', layers: { foundation: ['Foundation'], structure: ['Structure'], ... } }
 *
 * `layers` lists the names (or name prefixes) of the top-level objects that belong to each layer.
 */
export type ModelConfig = { source: 'procedural' } | { source: 'gltf'; url: string; layers: Record<Layer, string[]> };
export const residenceModel: ModelConfig = { source: 'procedural' } as ModelConfig;
