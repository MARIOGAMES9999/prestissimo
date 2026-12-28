"""vista previa rápida con Cycles: ver.py <npy> <salida.png> <az> <el> <dist> [z] [ancho]"""
import sys, math; from nucleo import *; import addon_utils; addon_utils.enable('cycles')
G = np.load(sys.argv[1], allow_pickle=True)[0]; sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
COL = {'P': (.75, .02, .03, .25, 0), 'K': (.018, .018, .02, .4, 0), 'N': (.012, .012, .013, .7, 0), 'M': (.5, .5, .52, .25, 1), 'H': (.03, .03, .035, .35, .3), 'C': (.8, .7, .02, .4, 0), 'T': (.7, .7, .7, .8, 0), 'S': (.1, .2, .6, .7, 0), 'E': (.8, .8, .8, .02, 1), 'luz': (1, .02, .02, .3, 0), 'V': (.02, .03, .04, .03, 0), 'I': (.03, .03, .033, .7, 0), 'L': (.9, .9, .95, .1, 0), 'R': (.6, .01, .01, .2, 0), 'O': (.45, .45, .47, .2, 1)}
for k, g in G.items():
    if k.startswith('_'): continue
    v, t = g[0], g[-1] if len(g) == 2 else g[2]; o = aBlender(v + (np.array([0, .87, -2.09], F) if k == 'flap' else 0), t, k); 
    for p in o.data.polygons: p.use_smooth = True
    m = o.modifiers.new('n', 'NODES') if False else None; bpy.context.view_layer.objects.active = o; o.select_set(True)
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    except Exception: pass
    o.select_set(False); c = COL.get({'aleta': 'P', 'flap': 'P', 'alaP': 'P', 'alaK': 'K'}.get(k, k), COL['K']); mt = bpy.data.materials.new(k); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Roughness'].default_value = c[3]; b.inputs['Metallic'].default_value = c[4]; 
    if k in ('P', 'aleta', 'flap', 'alaP'): b.inputs['Coat Weight'].default_value = 1
    if k == 'V': b.inputs['Alpha'].default_value = .45
    o.data.materials.append(mt)
ru = [q for q in sys.argv if q.startswith('ruedas=')]
for w in (ru[0][7:].split(';') if ru else []): x, z, r, an = map(float, w.split(',')); [(lambda o: o.data.materials.append(bpy.data.materials.get('N') or bpy.data.materials.new('N')))(aBlender(*mueve(torno([(-an / 2, r * .66), (-an / 2, r * .94), (-an / 2 + .02, r), (an / 2 - .02, r), (an / 2, r * .94), (an / 2, r * .66), (an / 2 - .03, r * .1), (an / 2 - .03, .001)] if s > 0 else [(an / 2, r * .66), (an / 2, r * .94), (an / 2 - .02, r), (-an / 2 + .02, r), (-an / 2, r * .94), (-an / 2, r * .66), (-an / 2 + .03, r * .1), (-an / 2 + .03, .001)], 40), (s * x, r, z)))) for s in (1, -1)]
s = aBlender([(-30, 0, -30), (30, 0, -30), (30, 0, 30), (-30, 0, 30)], [(0, 1, 2), (0, 2, 3)]); mt = bpy.data.materials.new('s'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.45, .46, .48, 1); s.data.materials.append(mt)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .85, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
for p, e, sz in (((-3, 6, 2), 500, 5), ((4, 5, 4), 260, 3), ((0, 5, -6), 200, 4)): l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = sz; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, .3, 0)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
az, el, di = float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]); z0 = float(sys.argv[6]) if len(sys.argv) > 6 and '=' not in sys.argv[6] else .35; cam = bpy.data.cameras.new('c'); cam.lens = 60; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); P = Vector((math.sin(az) * math.cos(el) * di, .4 + math.sin(el) * di, z0 + math.cos(az) * math.cos(el) * di)); o.location = P; f = (Vector((0, .42, z0)) - P).normalized(); r = f.cross(Vector((0, 1, 0))).normalized(); u = r.cross(f); import mathutils; o.rotation_euler = mathutils.Matrix((r, u, -f)).transposed().to_euler(); sc.camera = o
sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True; sc.render.resolution_x = 1100; sc.render.resolution_y = 560; sc.render.filepath = sys.argv[2]; sc.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
