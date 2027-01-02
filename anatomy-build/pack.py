import numpy as np,json,gzip,base64
o={}
for k in ['ij','subclav','femoral','radial','axillary','piv','knee']:
    v=np.load(f'vol_{k}.npz')['vol'];J=json.load(open(f'vol_{k}.json'))
    J['b']=base64.b64encode(gzip.compress(v.tobytes(),9)).decode();o[k]=J
s='''/* Labelled anatomy around each needle site, one structure number per small cube, gzip packed.
   Made from BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Changes: cut out per site, laid flat under the probe,
   shifted so its main vessels meet the simulator's own, small gaps and the lung filled in, side words removed from names.
   names: [structure, kind, fibre direction]. Kinds: 0 connective 1 muscle 2 tendon 3 cartilage 4 bone 5 airway 6 gullet 7 artery 8 vein 9 lung 10 bowel 11 disc 12 bladder */
const ANAT='''+json.dumps(o,separators=(',',':'))+';\n'
open('../app/anat.js','w').write(s);print(len(s))
