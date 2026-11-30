import React, { useMemo, useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, OrbitControls, ContactShadows, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { drawCover, palette, fontsReady } from './cover.js'

function useCoverTexture(book) {
  const [tex, setTex] = useState(null)
  useEffect(() => {
    let ok = true
    const gen = () => fontsReady().then(() => {
      if (!ok) return
      const c = document.createElement('canvas'); c.width = 512; c.height = 768
      drawCover(c.getContext('2d'), 512, 768, book)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; setTex(t)
    })
    if (book.cover_image && /^https?:/.test(book.cover_image)) {
      const img = new Image(); img.crossOrigin = 'anonymous'
      img.onload = () => { if (!ok) return; const c = document.createElement('canvas'); c.width = 512; c.height = 768; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 512, 768); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; setTex(t) }
      img.onerror = gen
      img.src = book.cover_image.replace('-M.jpg', '-L.jpg')
    } else gen()
    return () => { ok = false }
  }, [book.id, book.title, book.cover_image])
  return tex
}
export function Book3D({ book, scale = 1, ...props }) {
  const tex = useCoverTexture(book); const pal = palette(book)
  const mats = useMemo(() => {
    const page = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.9 })
    const spine = new THREE.MeshStandardMaterial({ color: pal[0], roughness: 0.55 })
    return [page, spine, page, page, null, new THREE.MeshStandardMaterial({ color: pal[0], roughness: 0.6 })]
  }, [book.id])
  const front = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.45, metalness: 0.05, emissive: '#ffffff', emissiveIntensity: 0.4 }), [])
  useEffect(() => { front.map = tex; front.emissiveMap = tex; front.needsUpdate = true }, [tex])
  const m = [...mats]; m[4] = front
  return (
    <group scale={scale} {...props}>
      <mesh castShadow material={m}><boxGeometry args={[1.4, 2.1, 0.36]} /></mesh>
      <mesh position={[0.02, 0, 0]} material={mats[0]}><boxGeometry args={[1.36, 2.02, 0.3]} /></mesh>
    </group>
  )
}
function Parallax({ children }) {
  const g = useRef()
  useFrame((st) => { if (!g.current) return; g.current.rotation.y += (st.pointer.x * 0.35 - g.current.rotation.y) * 0.06; g.current.rotation.x += (-st.pointer.y * 0.12 - g.current.rotation.x) * 0.06 })
  return <group ref={g}>{children}</group>
}
const DEFAULT = { id: 0, title: 'Shelfy', author: 'Bookstore' }
function Fit({ children }) { const { size } = useThree(); const k = Math.max(0.5, Math.min(1, size.width / size.height / 1.6)); return <group scale={k}>{children}</group> }
export function HeroScene({ books }) {
  const list = (books && books.length ? books : [DEFAULT, DEFAULT, DEFAULT]).slice(0, 5)
  const pos = [[-2.3, -0.15, -0.6, 0.5], [-1.15, 0.15, 0.3, 0.3], [0.1, 0.0, 0.9, 0.02], [1.35, 0.2, 0.2, -0.3], [2.5, -0.2, -0.7, -0.5]]
  return (
    <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0.4, 7], fov: 38 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.8} /><directionalLight position={[4, 6, 5]} intensity={2.2} /><pointLight position={[-4, 2, 3]} intensity={18} color="#ffbd66" />
      <hemisphereLight args={['#fff4e0','#1b2a44',0.9]} />
      <Fit><Parallax><Sparkles count={40} scale={[9, 4, 3]} size={3} speed={0.35} color="#f2bf4d" opacity={0.7} />
        {list.map((b, i) => (
          <Float key={b.id + '-' + i} speed={1.2 + i * 0.2} rotationIntensity={0.35} floatIntensity={0.9}>
            <Book3D book={b} position={[pos[i][0], pos[i][1], pos[i][2]]} rotation={[0.05, pos[i][3], 0.03 * (i - 2)]} />
          </Float>
        ))}
      </Parallax></Fit>
      <ContactShadows position={[0, -1.7, 0]} opacity={0.35} scale={12} blur={2.6} far={3} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.7} minPolarAngle={1.2} maxPolarAngle={1.8} minAzimuthAngle={-0.7} maxAzimuthAngle={0.7} />
    </Canvas>
  )
}
export function BookViewer({ book }) {
  return (
    <Canvas dpr={[1, 1.8]} camera={{ position: [0, 0.2, 4.6], fov: 36 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.9} /><directionalLight position={[3, 5, 4]} intensity={2.3} /><pointLight position={[-3, 1, 3]} intensity={12} color="#ffcf8a" />
      <hemisphereLight args={['#fff4e0','#1b2a44',0.9]} />
      <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.5}><Book3D book={book} rotation={[0.05, -0.5, 0]} /></Float>
      <ContactShadows position={[0, -1.4, 0]} opacity={0.4} scale={8} blur={2.4} far={3} />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.2} />
    </Canvas>
  )
}
