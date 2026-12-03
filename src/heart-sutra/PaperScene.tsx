import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { ShaderMaterial, Vector2 } from 'three';
import { paperFragmentShader, paperVertexShader } from './paper-shader';

interface Props { spread: boolean; focus: boolean; presence: boolean; pointer: [number, number]; onFailure: () => void }

function Paper({ spread, focus, presence, pointer }: Props) {
  const { gl, size, invalidate } = useThree();
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uPointer: { value: new Vector2(.27, .5) }, uResolution: { value: new Vector2(1, 1) },
    uSpread: { value: 0 }, uFocus: { value: 0 }, uPresence: { value: 0 },
  }), []);
  useFrame(() => {
    if (!material.current) return;
    const live = material.current.uniforms;
    gl.getDrawingBufferSize(live.uResolution.value);
    live.uPointer.value.set(pointer[0], pointer[1]);
    live.uSpread.value = Number(spread);
    live.uFocus.value = Number(focus);
    live.uPresence.value = Number(presence);
  });
  useEffect(() => invalidate(), [size, spread, focus, presence, pointer, invalidate]);
  return <mesh frustumCulled={false}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={paperVertexShader} fragmentShader={paperFragmentShader}
      depthTest={false} depthWrite={false} toneMapped={false} />
  </mesh>;
}

export default function PaperScene(props: Props) {
  return <Canvas frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: false, powerPreference: 'low-power' }}
    fallback={null} onCreated={({ gl }) => {
      gl.domElement.addEventListener('webglcontextlost', props.onFailure, { once: true });
    }}><Paper {...props} /></Canvas>;
}
