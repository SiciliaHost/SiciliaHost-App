"""Rende le pose del Cactus dal modello 3D, su fondo trasparente.

Uso: blender -b --factory-startup -P tools/cactus/render.py -- <modello.glb> <cartella> <posa,...> [lato] [busto]
Pose: neutral, guide, story, arrived, lost. L'inquadratura è una sola, calcolata sull'unione delle
quattro pose: così la dissolvenza fra un'immagine e l'altra non fa saltare il personaggio.
Le pose spostano e ruotano i nodi (pale, frutti, occhi, bocca): nessuna mesh viene toccata.
"""
import sys
from math import radians, tan

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]
MODEL, OUT, POSES = args[0], args[1], args[2].split(',')
SIZE = int(args[3]) if len(args) > 3 else 768
BUST = 'busto' in args[4:]
FRAMED = ('guide', 'story', 'arrived', 'lost')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=MODEL)
scene = bpy.context.scene
objs = bpy.data.objects


def parent_of(mesh):
    return objs[mesh].parent


GROUP = objs['FicoDIndia_Group']
RIGHT = objs['Pala_Destra_VerdeChiaro']
LEFT = objs['Pala_Sinistra_Gialla']
FRUITS = [objs[f'Frutto_Rosso_{i}'] for i in (1, 2, 3)]
EYE_L, EYE_R, MOUTH = parent_of('Mesh_5'), parent_of('Mesh_6'), parent_of('Mesh_7')
TEETH = [objs[f'Mesh_{i}'] for i in (7, 8, 9, 10, 11)]  # le barrette della bocca, da sinistra
MOVABLE = [GROUP, RIGHT, LEFT, *FRUITS, EYE_L, EYE_R, MOUTH, *TEETH]
REST = {o: o.matrix_basis.copy() for o in MOVABLE}

# Perni (coordinate del mondo; x a destra di chi guarda, z in alto, il volto guarda -y).
BASE = Vector((-0.06, 0.0, -2.3))
JOINT_R = Vector((0.6, 0.1, 0.9))
JOINT_L = Vector((-0.75, 0.1, 0.8))
RIGHT_CENTRE = Vector((1.2, 0.1, 1.84))


def update():
    bpy.context.view_layer.update()


def apply(obj, delta):
    """Applica una trasformazione del mondo a un nodo (e quindi ai suoi figli)."""
    update()
    obj.matrix_world = delta @ obj.matrix_world
    update()


def about(pivot, rotation):
    return Matrix.Translation(pivot) @ rotation @ Matrix.Translation(-pivot)


def roll(deg):  # positivo = in senso orario per chi guarda
    return Matrix.Rotation(radians(deg), 4, 'Y')


def yaw(deg):  # positivo = verso destra di chi guarda
    return Matrix.Rotation(radians(deg), 4, 'Z')


def right_paddle(deg, spread=0.0):
    """La pala destra porta i suoi tre frutti; `spread` li fa saltare un poco verso l'esterno."""
    delta = about(JOINT_R, roll(deg))
    apply(RIGHT, delta)
    for i, fruit in enumerate(FRUITS):
        apply(fruit, delta)
        if spread:
            out = fruit.matrix_world.translation - delta @ RIGHT_CENTRE
            out.y = 0
            apply(fruit, Matrix.Translation(out.normalized() * spread * (1.0, 1.25, 1.0)[i]))


def surface():
    """Superficie del volto (corpo e visiera) a riposo, per far scivolare occhi e bocca senza affondarli."""
    update()
    verts, faces = [], []
    for name in ('Mesh_0', 'Mesh_3', 'Mesh_4'):
        o, base = objs[name], len(verts)
        verts += [o.matrix_world @ v.co for v in o.data.vertices]
        faces += [[base + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(verts, faces)


FACE = surface()


def depth(x, z):
    return FACE.ray_cast(Vector((x, -10, z)), Vector((0, 1, 0)))[0].y


def gaze(dx, dz=0.0):
    """Sposta lo sguardo (occhi e bocca) sulla superficie del volto."""
    for node in (EYE_L, EYE_R, MOUTH):
        update()
        at = node.matrix_world.translation.copy()
        dy = depth(at.x + dx, at.z + dz) - depth(at.x, at.z)
        apply(node, Matrix.Translation((dx, dy, dz)))


def resize(node, factor):
    """Ingrandisce in modo uniforme un occhio attorno al proprio centro."""
    update()
    apply(node, about(node.matrix_world.translation.copy(), Matrix.Scale(factor, 4)))


def mouth(offsets, tilt=0.0):
    update()
    for tooth, dz in zip(TEETH, offsets):
        update()
        at = tooth.matrix_world @ (sum((Vector(c) for c in tooth.bound_box), Vector()) / 8)
        apply(tooth, Matrix.Translation((0, depth(at.x, at.z + dz) - depth(at.x, at.z), dz)))
    if tilt:
        apply(MOUTH, about(MOUTH.matrix_world.translation.copy(), roll(tilt)))


def pose(name):
    for obj, matrix in REST.items():
        obj.matrix_basis = matrix
    update()
    # Prima il volto e le pale, poi l'intero personaggio (che li porta con sé).
    if name == 'guide':
        gaze(0.23)
        right_paddle(34)
        apply(LEFT, about(JOINT_L, roll(16)))
        apply(GROUP, about(BASE, roll(7) @ yaw(10)))
    elif name == 'story':
        gaze(-0.08, 0.1)
        resize(EYE_L, 1.28)
        resize(EYE_R, 1.28)
        mouth((0.05, 0.0, -0.03, 0.0, 0.05))
        right_paddle(12)
        apply(LEFT, about(JOINT_L, roll(-8)))
        apply(GROUP, about(BASE, roll(-15) @ yaw(-8)))
    elif name == 'arrived':
        resize(EYE_L, 1.18)
        resize(EYE_R, 1.18)
        mouth((0.12, -0.02, -0.17, -0.06, 0.12))
        gaze(0.0, 0.05)
        right_paddle(-19, spread=0.08)
        apply(LEFT, about(JOINT_L, roll(20)))
        apply(LEFT, Matrix.Translation((0.06, 0, -0.02)))
    elif name == 'lost':
        gaze(-0.12, 0.1)
        resize(EYE_L, 1.35)
        resize(EYE_R, 0.68)
        apply(EYE_R, Matrix.Translation((0, 0, -0.06)))
        mouth((-0.08, 0.04, -0.06, 0.06, -0.04), tilt=-13)
        right_paddle(20)
        apply(LEFT, about(JOINT_L, roll(-24)))
        apply(GROUP, about(BASE, roll(13)))
    update()


def points():
    """Vertici di tutto il personaggio nella posa corrente."""
    for o in scene.objects:
        if o.type == 'MESH':
            for v in o.data.vertices:
                yield o.matrix_world @ v.co


# --- inquadratura: teleobiettivo frontale, unica per tutte le pose ---
LENS, SENSOR = 110.0, 36.0
HALF = tan(SENSOR / 2 / LENS)
cloud = []
for name in ('guide',) if BUST else FRAMED:
    pose(name)
    cloud.extend(points())
if BUST:  # volto e pale: si taglia il fondo del corpo
    cloud = [p for p in cloud if p.z > -1.55]
xs, zs = [p.x for p in cloud], [p.z for p in cloud]
cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
margin = 1.02 if BUST else 1.04
# distanza minima perché ogni vertice stia dentro il quadro (tiene conto della prospettiva)
dist = max(max(abs(p.x - cx), abs(p.z - cz)) * margin / HALF - p.y for p in cloud)

camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
camera.data.lens, camera.data.sensor_width = LENS, SENSOR
camera.location = (cx, -dist, cz)
camera.rotation_euler = (radians(90), 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera


def sun(name, energy, color, rx, ry, angle=40):
    light = bpy.data.lights.new(name, 'SUN')
    light.energy, light.color, light.angle = energy, color, radians(angle)
    obj = bpy.data.objects.new(name, light)
    obj.rotation_euler = (radians(rx), radians(ry), 0)
    scene.collection.objects.link(obj)


sun('chiave', 2.0, (1.0, 0.95, 0.86), 48, -32, angle=25)
sun('riempimento', 0.6, (0.86, 0.92, 1.0), 68, 48)
sun('controluce', 0.5, (1.0, 0.9, 0.75), -55, 25)
# La visiera resta nera e lucida: riflette meno il cielo chiaro, che la farebbe grigia.
visor = bpy.data.materials['Material_2'].node_tree.nodes['Principled BSDF']
visor.inputs['Specular IOR Level'].default_value = 0.15
visor.inputs['Coat Weight'].default_value = 0.25
world = bpy.data.worlds.new('cielo')
scene.world = world
world.use_nodes = True
background = world.node_tree.nodes['Background']
background.inputs['Color'].default_value = (0.78, 0.76, 0.72, 1)
background.inputs['Strength'].default_value = 0.5

engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
scene.render.engine = next((e for e in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT') if e in engines), 'BLENDER_EEVEE')
if hasattr(scene.eevee, 'taa_render_samples'):
    scene.eevee.taa_render_samples = 48
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

for name in POSES:
    pose(name)
    scene.render.filepath = f'{OUT}/{"busto-" if BUST else ""}{name}.png'
    bpy.ops.render.render(write_still=True)
    print('RESO', scene.render.filepath)
