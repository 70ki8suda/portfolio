import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Vector2 } from 'three';
import { paperFragmentShader, paperVertexShader } from './paper-shader';

interface Props { spread: boolean; focus: boolean; presence: boolean; pointer: [number, number]; onFailure: () => void }

function Paper({ spread, focus, presence, pointer }: Props) {
  const { gl, size, invalidate } = useThree();
  const uniforms = useMemo(() => ({
    uPointer: { value: new Vector2(.27, .5) }, uResolution: { value: new Vector2(1, 1) },
    uSpread: { value: 0 }, uFocus: { value: 0 }, uPresence: { value: 0 },
  }), []);
  useEffect(() => {
    gl.getDrawingBufferSize(uniforms.uResolution.value);
    uniforms.uPointer.value.set(pointer[0], pointer[1]);
    uniforms.uSpread.value = Number(spread);
    uniforms.uFocus.value = Number(focus);
    uniforms.uPresence.value = Number(presence);
    invalidate();
  }, [gl, size, uniforms, spread, focus, presence, pointer, invalidate]);
  return <mesh frustumCulled={false}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial uniforms={uniforms} vertexShader={paperVertexShader} fragmentShader={paperFragmentShader}
      depthTest={false} depthWrite={false} toneMapped={false} />
  </mesh>;
}

export default function PaperScene(props: Props) {
  return <Canvas frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: false, powerPreference: 'low-power' }}
    fallback={null} onCreated={({ gl }) => {
      gl.domElement.addEventListener('webglcontextlost', props.onFailure, { once: true });
    }}><Paper {...props} /></Canvas>;
}
