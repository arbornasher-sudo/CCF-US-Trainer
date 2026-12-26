import json
h='/* The FAST lesson: labels for the right flank, the left flank and the pelvis, with surfaces for the skin, pleura and diaphragm, and a map of where free fluid collects.\n   Made from BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Changes: muscles widened, liver and spleen brought up to the diaphragm, inside of the kidneys modelled, bladder filled, nearby bowel moved aside. */\n'
open('../app/anat4.js','w').write(h+''.join(f"ANAT.{k}={open(f'fast_{k}.json').read()};\n" for k in('ruq','luq','pelvis')))
