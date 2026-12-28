#!/bin/bash
cd "$(dirname "$0")"; PY=${PY:-python3}; k=$1
if [ "$k" = v10 ] || [ "$k" = fe ]; then $PY -c "
import sys,numpy as np; sys.argv=['f1.py']; import f1; G,c=f1.monta(0,'$k',True); np.save('/tmp/t_$k.npy',np.array([G],dtype=object),allow_pickle=True)"; else $PY turismo.py $k p; fi > /tmp/p_$k 2>&1
$PY ver.py /tmp/t_$k.npy /tmp/t_$k.png $3 ${4:-.24} ${5:-8} .2 "ruedas=$2" > /tmp/v_$k 2>&1
