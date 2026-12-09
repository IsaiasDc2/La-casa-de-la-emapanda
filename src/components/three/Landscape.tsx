/**
 * Sin flora ni piedras en 3D: el paisaje completo lo aporta la foto de fondo.
 * Acá queda únicamente el suelo invisible que recibe la sombra de la empanada.
 */
export function Landscape() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, -6]} receiveShadow>
        <circleGeometry args={[60, 40]} />
        <shadowMaterial opacity={0.32} />
      </mesh>
    </group>
  )
}
