import sys, json, pathlib, time; from nucleo import *; import f1
R = pathlib.Path(__file__).parent.parent / 'recursos'; est = sys.argv[1]; t0 = time.time(); D = {}
for lod, n in ((0, 'hi'), (1, 'lo')): G, c = f1.monta(lod, est); D[n] = empaqueta(f1.acaba(G, c, 36 if not lod else 28)); print(est, n, {e['n']: (e['nv'], e['ni'] // 3) for e in D[n]['meta']}, len(D[n]['d']) // 1024, 'KB', round(time.time() - t0), 's', flush=True)
(R / f'mod_{est}.json').write_text(json.dumps(D))
