import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import {
    OrbitControls,
    Environment,
    useGLTF,
    Center,
    Html,
} from "@react-three/drei";
const modelScales = {
    ferrari: 1,
    porsche: 1,
    bmw: 1,
    mercedes: 60,
    audi: 60,
    nissan: 60,
};

function CarModel({ model }) {
    const { scene } = useGLTF(
        `${import.meta.env.BASE_URL}models/${model}.glb`
    );

    return (
        <Center>
            <primitive
                object={scene}
                scale={modelScales[model] || 1}
            />
        </Center>
    );
}

export default function Car3D({ model = "ferrari" }) {
    return (
        <div className="car-3d-view">
            <Canvas camera={{ position: [4, 2, 5], fov: 40 }}>
                <ambientLight intensity={1.5} />
                <directionalLight position={[5, 5, 5]} intensity={2} />

                <Suspense
                    fallback={
                        <Html center>
                            <span>Loading 3D model...</span>
                        </Html>
                    }
                >
                    <CarModel model={model} />
                    <Environment preset="studio" />
                </Suspense>

                <OrbitControls
                    enablePan={false}
                    enableZoom
                    minDistance={2}
                    maxDistance={9}
                    autoRotate
                    autoRotateSpeed={1}
                />
            </Canvas>

            <span className="car-3d-hint">
                DRAG TO ROTATE · SCROLL TO ZOOM
            </span>
        </div>
    );
}