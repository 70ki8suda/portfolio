import { LoadingManager, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

// Count each external file once. A GLB can spawn a variable number of internal
// requests, so keep those on the loader's private manager until decoding ends.
export const assets = new LoadingManager()
export const textures = new TextureLoader(assets)
const models = new GLTFLoader(new LoadingManager()).setMeshoptDecoder(MeshoptDecoder)

export async function loadModel(url) {
  assets.itemStart(url.href)
  try {
    return await models.loadAsync(url.href)
  } finally {
    assets.itemEnd(url.href)
  }
}
