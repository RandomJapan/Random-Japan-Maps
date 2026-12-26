# Dans Blender : chaque peau est soudée, lissée, allégée (le visage et les mains gardent plus de finesse), puis vérifiée ; une image sous quatre angles ; le .blend gardé, modifiable à la main.
# appelé par fabriquer.py, dans Blender
import bpy, bmesh, sys, pickle, numpy as np
from mathutils import Vector
D = sys.argv[sys.argv.index('--') + 1]; RENDU = 'rendu' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; Q = pickle.load(open(D + '/brut.pkl', 'rb')); B, LOIN = Q['formes'], Q['loin']; SORTIE = {}
lin = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)] + [1]
def bl(p): return (p[0], -p[2], p[1])  # (le jeu : y en haut ; Blender : z)
for nom, g in B.items():
    me = bpy.data.meshes.new(nom); me.from_pydata([bl(p) for p in g['v'].tolist()], [], g['t'].tolist()); ob = bpy.data.objects.new(nom, me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.location.x = g['decale']
    if g['n']:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        if g['miettes']:
            vus = set(); jeter = []
            for v0 in list(bm.verts):
                if v0 in vus: continue
                p, b = [v0], []; vus.add(v0)
                while p:
                    w = p.pop(); b.append(w)
                    for e in w.link_edges:
                        u = e.other_vert(w)
                        if u not in vus: vus.add(u); p.append(u)
                if len(b) < g['miettes']: jeter += b
            bmesh.ops.delete(bm, geom=jeter, context='VERTS')
        me.clear_geometry(); bm.to_mesh(me); bm.free()
        s = ob.modifiers.new('lisse', 'SMOOTH'); s.factor = .5; s.iterations = g['lisser']
        d = ob.modifiers.new('allege', 'DECIMATE'); d.ratio = min(1, g['n'] / max(1, len(me.polygons))); d.use_collapse_triangulate = True
        if g['finesse'] is not None:  # (moins d'allègement là où l'on regarde)
            vg = ob.vertex_groups.new(name='fin'); F = {}; exec(g['finesse'], F); F = F['finesse']
            for v in me.vertices: vg.add([v.index], F(v.co[0], v.co[2], -v.co[1]), 'REPLACE')
            d.vertex_group = 'fin'; d.vertex_group_factor = 1.0
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m2 = bpy.data.meshes.new_from_object(ev); ob.modifiers.clear(); ob.data = m2
    bm = bmesh.new(); bm.from_mesh(m2); vus = set(); n = 0
    for v in bm.verts:
        if v in vus: continue
        n += 1; p = [v]
        while p:
            w = p.pop()
            if w not in vus: vus.add(w); p += [e.other_vert(w) for e in w.link_edges]
    bords = sum(e.is_boundary for e in bm.edges); bm.free(); m2.calc_loop_triangles()
    P = np.array([(v.co[0], v.co[2], -v.co[1]) for v in m2.vertices], np.float32); T = np.array([t.vertices[:] for t in m2.loop_triangles]); SORTIE[nom] = (P, T)
    if nom in LOIN:  # (de loin : la même forme, plus légère)
        d = ob.modifiers.new('loin', 'DECIMATE'); d.ratio = min(1, LOIN[nom] / len(T)); d.use_collapse_triangulate = True; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m3 = ev.to_mesh(); m3.calc_loop_triangles()
        SORTIE['loin_' + nom] = (np.array([(v.co[0], v.co[2], -v.co[1]) for v in m3.vertices], np.float32), np.array([t.vertices[:] for t in m3.loop_triangles])); ev.to_mesh_clear(); ob.modifiers.clear()
    pass; print('FORME', nom, 'triangles', len(T), 'morceaux', n, 'bords ouverts', bords)
    mt = bpy.data.materials.new(nom); mt.diffuse_color = lin(g['couleur']); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = mt.diffuse_color; b.inputs['Roughness'].default_value = .55; m2.materials.append(mt); m2.polygons.foreach_set('use_smooth', [True] * len(m2.polygons))
print('TOTAL', sum(len(t) for k, (_, t) in SORTIE.items() if k[:5] != 'loin_'), 'de loin', sum(len(t) for k, (_, t) in SORTIE.items() if k[:5] == 'loin_')); pickle.dump(SORTIE, open(D + '/leger.pkl', 'wb')); bpy.ops.wm.save_as_mainfile(filepath=D + '/modele.blend')
if RENDU:
    sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.cavity_type = 'BOTH'; sc.display.render_aa = '8'
    sc.world = bpy.data.worlds.new('w'); sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = 620; sc.render.resolution_y = 760
    for nom, de, vers, l in Q['vues']:
        c = bpy.data.objects.new('c' + nom, bpy.data.cameras.new('c')); sc.collection.objects.link(c); c.data.lens = l; a, b = Vector(bl(de)), Vector(bl(vers)); c.location = a; c.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); sc.camera = c; sc.render.filepath = f'{D}/r_{nom}.png'; bpy.ops.render.render(write_still=True)
