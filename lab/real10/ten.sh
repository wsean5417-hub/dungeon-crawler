cd $(dirname $0); W=${W:-640}; H=$((W*9/16)); P=${P:-12}; O=${O:-tlow}; mkdir -p $O
go() { n=$1; g=$2; shift 2; nice -n 5 env/bin/python ten.py $g $O/$n.png --w $W --h $H --spp $P --threads 4 "$@" > $O/$n.log 2>&1; python3 glow.py $O/$n.png $O/$n.jpg .55 && echo done $n; }
for n in ${N:-beasts fight station castle}; do case $n in
beasts) go beasts brute --cam 1.0,.72,6.7,2.95,.80,3.1,31 --fstop 2.8 --lamp 1.5 --fill 1 --strip 0 --top .5 --expo .75 --haze .018 --shaft 900 --beasts brute,crawler --gone trooper --turn "brute,3.4,2.75,-2.35;crawler,1.75,3.9,-1.35" --rim "1,.5,.22,900,6.5,2.6,1.0,3.3,.8,3.0,.9" --key ".85,.92,1,420,-.6,3.0,7.2,2.7,.7,3.1,.5";;
fight) go fight close --cam 3.2,1.7,8.2,5.7,.65,4.2,30 --fstop 3.5 --lamp 1.7 --fill 1.2 --strip 0 --top .5 --expo .75 --haze .016 --shaft 700 --rim "1,.45,.18,600,9.6,2.6,1.2,6.6,.7,4.5,.9" --key ".8,.9,1,360,1.5,3.2,8.4,6,.6,4.5,.6" --wash .1;;
station) go station station --lamp 2 --fill 1.6 --strip 0 --top 1.8 --expo 1 --haze .006 --shaft 1400 --beasts brute,crawler --turn "brute,10.35,2.75,-2.85;crawler,8.3,4.5,-2.95" --rim "1,.5,.22,500,10.8,3.2,.6,8.6,.5,4,1.1" --nowall --wet10 .12;;
castle) go castle castle --cam 4.6,2.3,9.4,8.0,.55,3.2,34 --fstop 4 --set castle --stone --floor .15,.135,.115,.72,0 --lamp 1.5 --wash 0 --fill .7 --top .8 --topcol .5,.65,1 --expo 1.25 --haze .02 --wet10 .7 --rim ".45,.62,1,1500,2.0,5.2,1.5,7.6,.4,4.4,.42" --key "1,.62,.30,420,3.0,2.6,9.6,7.6,.7,3.8,.6";;
face) go face brute --cam 1.55,1.02,5.0,3.12,1.16,3.1,25 --fstop 1.8 --lamp 1.5 --fill 1 --strip 0 --top .5 --expo .8 --haze .014 --beasts brute,crawler --gone trooper --turn "brute,3.4,2.75,-1.72" --rim "1,.5,.22,900,6.0,2.8,1.2,3.2,1.1,3.0,.9" --key ".85,.92,1,300,.2,2.6,6.4,3.0,1.1,3.1,.5";;
esac; done; echo ALLDONE
